import { CONFIG, ENDPOINTS } from "./config.js";
import { fetchJson } from "./request.js";
import { safeArray, numberOrZero, now } from "./normalize.js";

// Normalize Codeforces avatar URLs.
function normalizeCodeforcesImage(url) {
  if (!url) {
    return null;
  }

  let value = String(url).trim();

  if (value.startsWith("//")) {
    value = "https:" + value;
  }

  if (value.startsWith("https://userpic.codeforces.org/")) {
    return value.replace(
      "https://userpic.codeforces.org/",
      "https://codeforces.com/userpic.codeforces.org/",
    );
  }

  return value;
}
// Fetch Codeforces data.
async function fetchCodeforces() {
  const config = CONFIG.codeforces || {};

  if (!config.enabled || !config.handle) {
    return {
      enabled: false,
      ok: false,

      error: "Codeforces handle is not configured.",
    };
  }

  const handle = config.handle;

  try {
    const [userResult, ratingResult, statusResult] = await Promise.allSettled([
      fetchJson(ENDPOINTS.codeforcesUser(handle), {
        cacheName: `cf.user.${handle}`,
      }),

      fetchJson(ENDPOINTS.codeforcesRating(handle), {
        cacheName: `cf.rating.${handle}`,
      }),

      fetchJson(ENDPOINTS.codeforcesStatus(handle), {
        cacheName: `cf.status.${handle}`,
      }),
    ]);

    if (userResult.status !== "fulfilled") {
      throw new Error(userResult.reason?.message || "Unable to fetch Codeforces profile.");
    }

    const userPayload = userResult.value.data;

    if (userPayload.status !== "OK") {
      throw new Error(userPayload.comment || "Codeforces returned an error.");
    }

    const user = userPayload.result?.[0];

    if (!user) {
      throw new Error("Codeforces user not found.");
    }

    const ratingHistory =
      ratingResult.status === "fulfilled" ? safeArray(ratingResult.value.data?.result) : [];

    const submissions =
      statusResult.status === "fulfilled" ? safeArray(statusResult.value.data?.result) : [];

    // Count unique accepted problems in the returned submission window.
    const solvedProblems = new Set();

    submissions.forEach((submission) => {
      if (submission.verdict !== "OK") {
        return;
      }

      const problem = submission.problem;

      if (!problem) {
        return;
      }

      const key = [problem.contestId ?? "gym", problem.index ?? "", problem.name ?? ""].join(":");

      solvedProblems.add(key);
    });

    const latestRating = ratingHistory.length > 0 ? ratingHistory[ratingHistory.length - 1] : null;

    const bestRating = ratingHistory.reduce(
      (best, contest) => Math.max(best, numberOrZero(contest.newRating)),
      0,
    );

    return {
      enabled: true,
      ok: true,

      handle: user.handle || handle,

      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.handle || handle,

      avatar: normalizeCodeforcesImage(user.avatar),

      rank: user.rank || "unrated",

      maxRank: user.maxRank || "unrated",

      rating: numberOrZero(user.rating),

      maxRating: numberOrZero(user.maxRating),

      contests: ratingHistory.length,

      solvedFromRecentSubmissions: solvedProblems.size,

      ratingHistory: ratingHistory.map((item) => ({
        contestId: item.contestId,

        contestName: item.contestName,

        rank: numberOrZero(item.rank),

        oldRating: numberOrZero(item.oldRating),

        newRating: numberOrZero(item.newRating),

        ratingChange: numberOrZero(item.newRating) - numberOrZero(item.oldRating),

        date: item.ratingUpdateTimeSeconds
          ? new Date(item.ratingUpdateTimeSeconds * 1000).toISOString()
          : null,
      })),

      latestContest: latestRating
        ? {
            contestId: latestRating.contestId,

            contestName: latestRating.contestName,

            rank: numberOrZero(latestRating.rank),

            ratingChange:
              numberOrZero(latestRating.newRating) - numberOrZero(latestRating.oldRating),
          }
        : null,

      bestRating,

      profile: config.profile || `https://codeforces.com/profile/${handle}`,

      updatedAt: now(),
    };
  } catch (error) {
    return {
      enabled: true,
      ok: false,

      handle,

      profile: config.profile || `https://codeforces.com/profile/${handle}`,

      error: error?.message || "Codeforces request failed.",

      updatedAt: now(),
    };
  }
}

export { fetchCodeforces };
