import { numberOrZero, deepUnwrap, firstValue, safeArray, now } from "./normalize.js";
import { CONFIG, ENDPOINTS } from "./config.js";
import { fetchJson } from "./request.js";

// Normalize a LeetCode submission calendar.
function normalizeLeetcodeCalendar(calendar) {
  if (!calendar || typeof calendar !== "object" || Array.isArray(calendar)) {
    return [];
  }

  return Object.entries(calendar).map(([timestamp, count]) => {
    const numericCount = numberOrZero(count);

    let level = 0;

    if (numericCount === 0) {
      level = 0;
    } else if (numericCount <= 2) {
      level = 1;
    } else if (numericCount <= 5) {
      level = 2;
    } else if (numericCount <= 9) {
      level = 3;
    } else {
      level = 4;
    }

    return {
      date: new Date(Number(timestamp) * 1000).toISOString().slice(0, 10),

      count: numericCount,

      level,
    };
  });
}
// Normalize LeetCode heatmap data.
function normalizeLeetcodeHeatmap(payload) {
  const data = deepUnwrap(payload);

  if (Array.isArray(data.dailyContributions)) {
    return data.dailyContributions.map((day) => ({
      date: day.date,

      count: numberOrZero(day.count),

      level: numberOrZero(day.level),
    }));
  }

  if (Array.isArray(data.contributions)) {
    return data.contributions.map((day) => ({
      date: day.date,

      count: numberOrZero(day.count),

      level: numberOrZero(day.level),
    }));
  }

  return normalizeLeetcodeCalendar(firstValue(data.submissionCalendar, data.submission_calendar));
}
// Normalize LeetCode contest history for the rating graph.
function normalizeLeetcodeRatingHistory(history) {
  return safeArray(history)
    .map((item) => {
      const contest = item?.contest || {};

      const rating = numberOrZero(firstValue(item.rating, item.newRating, item.new_rating));

      const title = firstValue(contest.title, item.contestName, item.title) || "Contest";

      const timestamp = firstValue(contest.startTime, item.startTime, item.timestamp);

      return {
        contestName: title,

        rating,

        ranking: numberOrZero(firstValue(item.ranking, item.rank)),

        date: timestamp ? new Date(Number(timestamp) * 1000).toISOString() : null,
      };
    })
    .filter((item) => item.rating > 0);
}
// Fetch LeetCode data.
async function fetchLeetCode() {
  const config = CONFIG.leetcode || {};

  if (!config.enabled || !config.username) {
    return {
      enabled: false,
      ok: false,

      error: "LeetCode username is not configured.",
    };
  }

  const username = config.username;

  try {
    const [summaryResult, statsResult, profileResult, contestResult, heatmapResult] =
      await Promise.allSettled([
        fetchJson(ENDPOINTS.leetcodeUser(username), {
          cacheName: `leetcode.user.${username}`,
        }),

        fetchJson(ENDPOINTS.leetcodeStats(username), {
          cacheName: `leetcode.stats.${username}`,
        }),

        fetchJson(ENDPOINTS.leetcodeProfile(username), {
          cacheName: `leetcode.profile.${username}`,
        }),

        fetchJson(ENDPOINTS.leetcodeContests(username), {
          cacheName: `leetcode.contests.${username}`,
        }),

        fetchJson(ENDPOINTS.leetcodeHeatmap(username), {
          cacheName: `leetcode.heatmap.${username}`,
        }),
      ]);

    if (summaryResult.status !== "fulfilled") {
      throw new Error(summaryResult.reason?.message || "Unable to fetch LeetCode summary.");
    }

    const summary = deepUnwrap(summaryResult.value.data);

    const stats = statsResult.status === "fulfilled" ? deepUnwrap(statsResult.value.data) : {};

    const profile =
      profileResult.status === "fulfilled" ? deepUnwrap(profileResult.value.data) : {};

    const contest =
      contestResult.status === "fulfilled" ? deepUnwrap(contestResult.value.data) : {};

    const heatmap =
      heatmapResult.status === "fulfilled" ? deepUnwrap(heatmapResult.value.data) : {};

    // Extract profile fields from the nested profile object.
    const profileData =
      profile.profile && typeof profile.profile === "object" ? profile.profile : profile;

    // Extract solved counts from both summary and stats.
    const totalSolved = numberOrZero(firstValue(summary.totalSolved, stats.totalSolved));

    const easySolved = numberOrZero(
      firstValue(summary.easySolved, stats.easySolved, stats.byDifficulty?.easy),
    );

    const mediumSolved = numberOrZero(
      firstValue(summary.mediumSolved, stats.mediumSolved, stats.byDifficulty?.medium),
    );

    const hardSolved = numberOrZero(
      firstValue(summary.hardSolved, stats.hardSolved, stats.byDifficulty?.hard),
    );

    // Extract the documented contest history.
    const contestHistory = safeArray(firstValue(contest.contestHistory, contest.history));

    // Normalize contest history for future graph rendering.
    const ratingHistory = normalizeLeetcodeRatingHistory(contestHistory);

    // Extract contest rating from the canonical contest response.
    let contestRating = numberOrZero(firstValue(contest.rating, summary.currentRating));

    // Fall back to the newest attended contest rating.
    if (contestRating === 0 && ratingHistory.length > 0) {
      contestRating = ratingHistory[ratingHistory.length - 1].rating;
    }

    // Extract global contest ranking.
    const globalRanking = numberOrZero(
      firstValue(summary.ranking, profileData.ranking, contest.globalRanking),
    );

    // Extract total attended contests.
    let attendedContests = numberOrZero(
      firstValue(contest.attendedContestsCount, contest.count, summary.totalContests),
    );

    // Fall back to counting attended contest entries.
    if (attendedContests === 0 && contestHistory.length > 0) {
      attendedContests = contestHistory.filter((item) => item?.attended !== false).length;
    }

    // Extract the maximum contest rating.
    const maxContestRating = numberOrZero(firstValue(contest.maxRating, summary.maxRating));

    // Normalize LeetCode heatmap entries.
    const heatmapDays = normalizeLeetcodeHeatmap(heatmap);

    // Extract total submissions.
    const totalSubmissions = numberOrZero(
      firstValue(heatmap.totalSubmissions, summary.totalSubmissions),
    );

    // Extract active days.
    const activeDays = numberOrZero(
      firstValue(heatmap.activeDays, heatmap.totalActiveDays, summary.totalActiveDays),
    );

    // Extract current streak.
    const currentStreak = numberOrZero(firstValue(heatmap.currentStreak, summary.currentStreak));

    // Extract longest streak.
    const longestStreak = numberOrZero(firstValue(heatmap.longestStreak, summary.longestStreak));

    // Extract acceptance rate.
    const acceptanceRate = numberOrZero(firstValue(summary.acceptanceRate, stats.acceptanceRate));

    // Extract profile identity.
    const name = firstValue(profileData.realName, profileData.displayName, summary.name, username);

    // Extract profile avatar.
    const avatar = firstValue(
      profileData.userAvatar,
      profileData.avatar,
      profile.userAvatar,
      profile.avatar,
      summary.avatar,
    );

    // Keep the calendar as a fallback for other consumers.
    const submissionCalendar = firstValue(
      summary.submissionCalendar,
      summary.submission_calendar,
      profile.submissionCalendar,
      heatmap.submissionCalendar,
    );

    // Capture partial endpoint failures without killing the whole card.
    const endpointErrors = [];

    if (statsResult.status !== "fulfilled") {
      endpointErrors.push("stats");
    }

    if (profileResult.status !== "fulfilled") {
      endpointErrors.push("profile");
    }

    if (contestResult.status !== "fulfilled") {
      endpointErrors.push("contests");
    }

    if (heatmapResult.status !== "fulfilled") {
      endpointErrors.push("heatmap");
    }

    return {
      enabled: true,
      ok: true,

      username,

      name,

      avatar: avatar || null,

      totalSolved,

      easySolved,

      mediumSolved,

      hardSolved,

      totalQuestions: numberOrZero(firstValue(summary.totalQuestions, stats.totalQuestions)),

      acceptanceRate,

      ranking: globalRanking,

      contributionPoints: numberOrZero(
        firstValue(summary.contributionPoints, profileData.contributions?.points),
      ),

      reputation: numberOrZero(firstValue(summary.reputation, profileData.reputation)),

      contest: {
        rating: contestRating,

        maxRating: maxContestRating,

        globalRanking: globalRanking,

        attendedContests: attendedContests,

        history: contestHistory,
      },

      ratingHistory,

      activity: {
        days: heatmapDays,

        totalSubmissions: totalSubmissions,

        activeDays: activeDays,

        currentStreak: currentStreak,

        longestStreak: longestStreak,
      },

      submissionCalendar: submissionCalendar || null,

      partialErrors: endpointErrors,

      profile: config.profile || `https://leetcode.com/u/${username}/`,

      updatedAt: now(),
    };
  } catch (error) {
    return {
      enabled: true,
      ok: false,

      username,

      profile: config.profile || `https://leetcode.com/u/${username}/`,

      error: error?.message || "LeetCode request failed.",

      updatedAt: now(),
    };
  }
}

export { fetchLeetCode };
