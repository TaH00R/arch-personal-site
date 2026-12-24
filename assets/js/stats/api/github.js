import { CONFIG, ENDPOINTS } from "./config.js";
import { fetchJson } from "./request.js";
import { safeArray, numberOrZero, now } from "./normalize.js";

// Build a reliable GitHub avatar URL.
function normalizeGithubAvatar(profile, username) {
  if (profile?.id) {
    return `https://avatars.githubusercontent.com/u/` + `${profile.id}?v=4`;
  }

  if (profile?.avatar_url) {
    return profile.avatar_url;
  }

  return `https://github.com/` + `${encodeURIComponent(username)}.png?size=96`;
}
// Prefer this site's cached route, then ask GitHub from the browser.
async function fetchProfile(username) {
  try {
    const { data } = await fetchJson(ENDPOINTS.githubServer(), {
      cacheName: `github.server.${username}`,
    });
    if (data?.ok) return { profile: data.profile, extras: data.extras };
  } catch {
    // Fall through to the public API.
  }

  const { data } = await fetchJson(ENDPOINTS.githubUser(username), {
    cacheName: `github.user.${username}`,
  });
  return { profile: data, extras: null };
}
// Fetch GitHub data.
async function fetchGitHub() {
  const config = CONFIG.github || {};

  if (!config.enabled || !config.username) {
    return {
      enabled: false,
      ok: false,

      error: "GitHub username is not configured.",
    };
  }

  const username = config.username;

  try {
    const [profileResult, contributionsResult] = await Promise.allSettled([
      fetchProfile(username),

      fetchJson(ENDPOINTS.githubContributions(username), {
        cacheName: `github.contributions.${username}`,
      }),
    ]);

    // Contributions come from another service, so show them without the profile if needed.
    if (profileResult.status !== "fulfilled" && contributionsResult.status !== "fulfilled") {
      throw new Error(profileResult.reason?.message || "Unable to fetch GitHub profile.");
    }

    const { profile, extras } = profileResult.value || { profile: null, extras: null };

    const contributions =
      contributionsResult.status === "fulfilled" ? contributionsResult.value.data : null;

    const contributionDays = safeArray(contributions?.contributions);

    const contributionTotal =
      contributions?.total?.lastYear != null
        ? numberOrZero(contributions.total.lastYear)
        : contributionDays.reduce((sum, day) => sum + numberOrZero(day.count), 0);

    return {
      enabled: true,
      ok: true,

      username: profile?.login || username,

      name: profile?.name || profile?.login || username,

      avatar: normalizeGithubAvatar(profile, username),

      bio: profile?.bio || "",

      profile: profile?.html_url || config.profile || `https://github.com/${username}`,

      publicRepos: profile ? numberOrZero(profile.public_repos) : null,

      followers: profile ? numberOrZero(profile.followers) : null,

      following: profile ? numberOrZero(profile.following) : null,

      publicGists: profile ? numberOrZero(profile.public_gists) : null,

      extras,

      contributions: {
        total: contributionTotal,

        days: contributionDays,

        yearlyTotals: contributions?.total || {},
      },

      updatedAt: now(),
    };
  } catch (error) {
    return {
      enabled: true,
      ok: false,

      username,

      profile: config.profile || `https://github.com/${username}`,

      error: error?.message || "GitHub request failed.",

      updatedAt: now(),
    };
  }
}

export { fetchGitHub };
