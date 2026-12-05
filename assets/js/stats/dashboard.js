import { $, escapeHtml } from "./views/shared.js";
import { renderGithub } from "./views/github.js";
import { renderLeetcode } from "./views/leetcode.js";
import { renderCodeforces } from "./views/codeforces.js";
import { loadWakaTime } from "./views/wakatime.js";

const globalStatus = $("#globalStatus");
const refreshButton = $("#refreshStats");
function setGlobalStatus(state, text) {
  globalStatus.className = `stats-status ${state}`;

  globalStatus.innerHTML = `
          <span
            class="stats-status-dot"
          ></span>

          ${escapeHtml(text)}
        `;
}
function renderAllStats(payload) {
  if (!payload) {
    return;
  }

  const github = payload.github || {
    ok: false,
    error: "No GitHub data.",
  };

  const leetcode = payload.leetcode || {
    ok: false,
    error: "No LeetCode data.",
  };

  const codeforces = payload.codeforces || {
    ok: false,
    error: "No Codeforces data.",
  };

  renderGithub(github);
  renderLeetcode(leetcode);
  renderCodeforces(codeforces);

  const services = [github, leetcode, codeforces];

  const working = services.filter((service) => service?.ok).length;

  const configured = services.filter((service) => service?.enabled).length;

  if (working === 3) {
    setGlobalStatus("live", "all systems live");
  } else if (working > 0) {
    setGlobalStatus("error", `${working}/${configured || 3} online`);
  } else {
    setGlobalStatus("error", "offline");
  }

  refreshButton.disabled = false;
}
window.addEventListener("tahoor:stats", (event) => {
  const payload = event.detail;

  if (payload?.status === "loading") {
    setGlobalStatus("loading", "fetching stats...");

    refreshButton.disabled = true;

    return;
  }

  if (payload?.status === "ready") {
    renderAllStats(payload);
  }
});
refreshButton.addEventListener("click", async () => {
  if (!window.TAHOOR_STATS_API || typeof window.TAHOOR_STATS_API.refresh !== "function") {
    return;
  }

  refreshButton.disabled = true;

  setGlobalStatus("loading", "refreshing...");

  try {
    await Promise.all([window.TAHOOR_STATS_API.refresh(), loadWakaTime(true)]);
  } catch (error) {
    console.error("Stats refresh failed:", error);

    setGlobalStatus("error", "refresh failed");

    refreshButton.disabled = false;
  }
});
loadWakaTime();
