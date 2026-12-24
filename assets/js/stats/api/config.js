const DATA = window.TAHOOR_DATA || {};
const CONFIG = DATA.stats || {};
// Public API endpoints.
const ENDPOINTS = {
  // This site's cached GitHub route.
  githubServer: () => "/api/github",

  // GitHub profile, used when the route is unavailable.
  githubUser: (username) => `https://api.github.com/users/${encodeURIComponent(username)}`,

  // GitHub contribution calendar.
  githubContributions: (username) =>
    `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,

  // Codeforces profile.
  codeforcesUser: (handle) =>
    `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,

  // Codeforces rating history.
  codeforcesRating: (handle) =>
    `https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`,

  // Codeforces submissions.
  codeforcesStatus: (handle) =>
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&count=1000`,

  // LeetCode summary.
  leetcodeUser: (username) => `https://leetcode-stats.tashif.codes/${encodeURIComponent(username)}`,

  // LeetCode detailed solving statistics.
  leetcodeStats: (username) =>
    `https://leetcode-stats.tashif.codes/${encodeURIComponent(username)}/stats`,

  // LeetCode profile.
  leetcodeProfile: (username) =>
    `https://leetcode-stats.tashif.codes/${encodeURIComponent(username)}/profile`,

  // LeetCode contest history.
  leetcodeContests: (username) =>
    `https://leetcode-stats.tashif.codes/${encodeURIComponent(username)}/contests`,

  // LeetCode activity heatmap.
  leetcodeHeatmap: (username) =>
    `https://leetcode-stats.tashif.codes/${encodeURIComponent(username)}/heatmap`,
};

export { CONFIG, ENDPOINTS };
