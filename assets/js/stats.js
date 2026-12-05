import { now } from "./stats/api/normalize.js";
import { fetchGitHub } from "./stats/api/github.js";
import { fetchLeetCode } from "./stats/api/leetcode.js";
import { fetchCodeforces } from "./stats/api/codeforces.js";
import { CACHE_PREFIX } from "./stats/api/request.js";

import "./stats/dashboard.js";

// Load all platform data simultaneously.
async function loadAllStats() {
  const startedAt = performance.now();

  window.TAHOOR_STATS = {
    status: "loading",

    startedAt: now(),

    github: null,

    leetcode: null,

    codeforces: null,
  };

  dispatch();

  const [github, leetcode, codeforces] = await Promise.all([
    fetchGitHub(),
    fetchLeetCode(),
    fetchCodeforces(),
  ]);

  const finishedAt = now();

  const result = {
    status: "ready",

    github,

    leetcode,

    codeforces,

    startedAt: window.TAHOOR_STATS.startedAt,

    finishedAt,

    durationMs: Math.round(performance.now() - startedAt),
  };

  window.TAHOOR_STATS = result;

  dispatch();

  return result;
}
// Dispatch the updated stats object.
function dispatch() {
  window.dispatchEvent(
    new CustomEvent("tahoor:stats", {
      detail: window.TAHOOR_STATS,
    }),
  );
}
// Clear only this dashboard's cache.
function refreshStats() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => {
        sessionStorage.removeItem(key);
      });
  } catch {
    // Ignore storage failures.
  }

  return loadAllStats();
}
// Expose the stats API to the dashboard.
window.TAHOOR_STATS_API = {
  load: loadAllStats,

  refresh: refreshStats,

  github: fetchGitHub,

  leetcode: fetchLeetCode,

  codeforces: fetchCodeforces,
};
// Start loading when the document is ready.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadAllStats, {
    once: true,
  });
} else {
  loadAllStats();
}
