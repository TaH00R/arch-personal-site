import {
  $,
  setServiceStatus,
  placeholder,
  escapeHtml,
  safeUrl,
  formatNumber,
  profileFooter,
} from "./shared.js";
import { buildContributionHeatmap } from "./charts.js";

const githubCard = $("#githubCard");
const githubContent = $("#githubContent");
const githubUser = $("#githubUser");
const githubStatus = $("#githubStatus");
function renderGithub(data) {
  githubUser.textContent = data.username || "unknown";

  setServiceStatus(githubStatus, !!data.ok);

  if (!data.ok) {
    githubCard.classList.add("is-error");

    githubContent.innerHTML = placeholder(
      "GitHub unavailable",
      data.error || "Unable to fetch GitHub data.",
    );

    return;
  }

  githubCard.classList.remove("is-error");

  const contributions = Number(data.contributions?.total) || 0;

  const days = Array.isArray(data.contributions?.days) ? data.contributions.days : [];

  const heatmap = buildContributionHeatmap(days, {
    prefix: "github",
  });

  githubContent.innerHTML = `

          <div class="stats-profile">

            ${
              data.avatar
                ? `
                  <img
                    class="stats-avatar"
                    src="${escapeHtml(safeUrl(data.avatar))}"
                    alt=""
                    loading="lazy"
                  />
                `
                : `
                  <div
                    class="stats-avatar stats-avatar-fallback"
                    aria-hidden="true"
                  >
                    GH
                  </div>
                `
            }


            <div class="stats-profile-copy">

              <div
                class="stats-profile-name"
              >
                ${escapeHtml(data.name || data.username)}
              </div>


              <a
                class="stats-profile-link"
                href="${escapeHtml(safeUrl(data.profile))}"
                target="_blank"
                rel="noopener noreferrer"
              >
                github.com/${escapeHtml(data.username)}
              </a>

            </div>

          </div>


          <div class="stats-metrics">


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                public repos
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.publicRepos === null ? "—" : formatNumber(data.publicRepos)}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                followers
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.followers === null ? "—" : formatNumber(data.followers)}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                following
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.following === null ? "—" : formatNumber(data.following)}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                contributions
              </span>


              <span
                class="stats-metric-value"
              >
                ${formatNumber(contributions)}
              </span>

            </div>

          </div>


          <div class="github-contrib">

            <div
              class="activity-header"
            >

              <span>
                contribution activity
              </span>


              <span>
                ${formatNumber(contributions)} total
              </span>

            </div>


            <div
              class="github-heatmap-wrap"
            >

              <div
                class="github-heatmap"
              >
                ${heatmap}
              </div>

            </div>

          </div>

          <section class="github-extra" aria-label="GitHub repositories and languages">
            <div class="github-extra-heading">
              <span class="stats-subsection-title">recent repositories</span>
              <span class="github-extra-note" id="githubRepoCount">loading...</span>
            </div>
            <div class="github-repositories" id="githubRepositories">
              <div class="wakatime-empty">fetching public repositories...</div>
            </div>

            <div class="github-extra-heading github-language-heading">
              <span class="stats-subsection-title">language breakdown</span>
              <span class="github-extra-note">by repository bytes</span>
            </div>
            <div class="github-languages" id="githubLanguages">
              <div class="wakatime-empty">fetching language data...</div>
            </div>
          </section>


          ${profileFooter(data.updatedAt, data.profile)}

        `;

  if (data.extras) renderGithubExtras(data.extras);
  else loadGithubExtras(data.username);
}
/* =======================================================
         GITHUB REPOSITORIES + LANGUAGES
         Used only when /api/github is unavailable.
         ======================================================= */

const GITHUB_EXTRA_CACHE_KEY = "tahoor-github-extra-v1";
const GITHUB_EXTRA_CACHE_TTL = 5 * 60 * 1000;
function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
function renderGithubExtras(payload) {
  const repositoriesElement = document.querySelector("#githubRepositories");
  const repoCountElement = document.querySelector("#githubRepoCount");
  const languagesElement = document.querySelector("#githubLanguages");
  if (!repositoriesElement || !repoCountElement || !languagesElement) return;

  if (!payload || payload.ok !== true) {
    const message = escapeHtml(payload?.error || "Public repository data unavailable.");
    repositoriesElement.innerHTML = `<div class="wakatime-empty">${message}</div>`;
    languagesElement.innerHTML = `<div class="wakatime-empty">${message}</div>`;
    repoCountElement.textContent = "unavailable";
    return;
  }

  const repositories = Array.isArray(payload.repositories) ? payload.repositories : [];
  const languages = Array.isArray(payload.languages) ? payload.languages : [];
  repoCountElement.textContent = `${formatNumber(payload.publicRepoCount)} public repos`;

  repositoriesElement.innerHTML = repositories.length
    ? repositories
        .map(
          (repo) => `
              <a class="github-repo" href="${escapeHtml(safeUrl(repo.html_url))}" target="_blank" rel="noopener noreferrer">
                <span class="github-repo-main">
                  <strong>${escapeHtml(repo.name || "untitled")}</strong>
                  <span>${escapeHtml(repo.description || "No description provided.")}</span>
                </span>
                <span class="github-repo-meta">
                  ${repo.language ? `<span class="github-repo-language">${escapeHtml(repo.language)}</span>` : ""}
                  <span title="Stars">★ ${formatNumber(repo.stargazers_count)}</span>
                </span>
              </a>
            `,
        )
        .join("")
    : '<div class="wakatime-empty">No public repositories found.</div>';

  const totalBytes = languages.reduce((sum, item) => sum + (Number(item.bytes) || 0), 0);
  languagesElement.innerHTML =
    languages.length && totalBytes > 0
      ? `
              <div class="github-language-bar" role="img" aria-label="Language distribution">
                ${languages
                  .map((item) => {
                    const percent = ((Number(item.bytes) || 0) / totalBytes) * 100;
                    return `<span class="github-language-segment" style="width:${percent.toFixed(3)}%" title="${escapeHtml(item.name)} ${percent.toFixed(1)}%"></span>`;
                  })
                  .join("")}
              </div>
              <div class="github-language-list">
                ${languages
                  .map((item) => {
                    const percent = ((Number(item.bytes) || 0) / totalBytes) * 100;
                    return `
                    <div class="github-language-row">
                      <span class="github-language-name"><i class="github-language-dot"></i>${escapeHtml(item.name)}</span>
                      <span class="github-language-percent">${percent.toFixed(1)}%</span>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            `
      : '<div class="wakatime-empty">No language data available for the public repositories.</div>';
}
async function loadGithubExtras(username) {
  if (!username) return;
  const repositoriesElement = document.querySelector("#githubRepositories");
  const repoCountElement = document.querySelector("#githubRepoCount");
  const languagesElement = document.querySelector("#githubLanguages");
  if (!repositoriesElement || !repoCountElement || !languagesElement) return;

  try {
    const cached = sessionStorage.getItem(GITHUB_EXTRA_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.username === username && Date.now() - parsed.timestamp < GITHUB_EXTRA_CACHE_TTL) {
        renderGithubExtras(parsed.payload);
        return;
      }
    }
  } catch {
    // Ignore unavailable or invalid session cache.
  }

  try {
    const headers = { Accept: "application/vnd.github+json" };
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100&type=owner`,
      { headers, cache: "no-store" },
    );
    if (!response.ok) {
      throw new Error(
        response.status === 403
          ? "GitHub API rate limit reached. Try again in a few minutes."
          : `GitHub API returned HTTP ${response.status}.`,
      );
    }

    const allRepositories = await response.json();
    const repositories = Array.isArray(allRepositories)
      ? allRepositories
          .filter((repo) => repo.name !== "TaH00R")
          .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
          .slice(0, 4)
      : [];
    const languageResponses = await Promise.all(
      repositories.slice(0, 30).map(async (repo) => {
        try {
          const languageResponse = await fetch(repo.languages_url, { headers, cache: "no-store" });
          if (!languageResponse.ok) return {};
          return await languageResponse.json();
        } catch {
          return {};
        }
      }),
    );

    const totals = new Map();
    for (const languageMap of languageResponses) {
      for (const [language, bytes] of Object.entries(languageMap || {})) {
        totals.set(language, (totals.get(language) || 0) + (Number(bytes) || 0));
      }
    }

    const payload = {
      ok: true,
      publicRepoCount: allRepositories.length,
      repositories: repositories.slice(0, 4).map((repo) => ({
        name: repo.name,
        description: repo.description,
        html_url: repo.html_url,
        language: repo.language,
        stargazers_count: repo.stargazers_count,
      })),
      languages: [...totals.entries()]
        .map(([name, bytes]) => ({ name, bytes }))
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 6),
    };

    renderGithubExtras(payload);
    try {
      sessionStorage.setItem(
        GITHUB_EXTRA_CACHE_KEY,
        JSON.stringify({
          username,
          timestamp: Date.now(),
          payload,
        }),
      );
    } catch {
      // Ignore local cache failures.
    }
  } catch (error) {
    renderGithubExtras({
      ok: false,
      error: error?.message || "Unable to fetch public GitHub repositories.",
    });
  }
}

export { renderGithub };
