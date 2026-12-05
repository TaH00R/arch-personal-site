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

const leetcodeCard = $("#leetcodeCard");
const leetcodeContent = $("#leetcodeContent");
const leetcodeUser = $("#leetcodeUser");
const leetcodeStatus = $("#leetcodeStatus");
function renderLeetcode(data) {
  leetcodeUser.textContent = data.username || "unknown";

  setServiceStatus(leetcodeStatus, !!data.ok);

  if (!data.ok) {
    leetcodeCard.classList.add("is-error");

    leetcodeContent.innerHTML = placeholder(
      "LeetCode unavailable",
      data.error || "Unable to fetch LeetCode data.",
    );

    return;
  }

  leetcodeCard.classList.remove("is-error");

  const activity = data.activity || {};

  const days = Array.isArray(activity.days) ? activity.days : [];

  const heatmap = buildContributionHeatmap(days, {
    prefix: "leetcode",
  });

  leetcodeContent.innerHTML = `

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
                    LC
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
                leetcode.com/${escapeHtml(data.username)}
              </a>

            </div>

          </div>


          <div
            class="stats-primary"
          >

            <span
              class="stats-metric-label"
            >
              problems solved
            </span>


            <span
              class="stats-primary-value"
            >
              ${formatNumber(data.totalSolved)}
            </span>

          </div>


          <div
            class="difficulty-row"
          >


            <div class="difficulty easy">

              <span
                class="difficulty-label"
              >
                easy
              </span>


              <span
                class="difficulty-value"
              >
                ${formatNumber(data.easySolved)}
              </span>

            </div>


            <div class="difficulty medium">

              <span
                class="difficulty-label"
              >
                medium
              </span>


              <span
                class="difficulty-value"
              >
                ${formatNumber(data.mediumSolved)}
              </span>

            </div>


            <div class="difficulty hard">

              <span
                class="difficulty-label"
              >
                hard
              </span>


              <span
                class="difficulty-value"
              >
                ${formatNumber(data.hardSolved)}
              </span>

            </div>

          </div>


          <div
            class="stats-metrics"
          >


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                contest rating
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.contest?.rating ? formatNumber(data.contest.rating) : "—"}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                ranking
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.ranking ? formatNumber(data.ranking) : "—"}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                acceptance
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.acceptanceRate ? `${data.acceptanceRate}%` : "—"}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                contests
              </span>


              <span
                class="stats-metric-value"
              >
                ${
                  data.contest?.attendedContests ? formatNumber(data.contest.attendedContests) : "—"
                }
              </span>

            </div>

          </div>


          <div class="leetcode-activity">

            <div
              class="activity-header"
            >

              <span>
                activity
              </span>


              <span>
                ${
                  activity.totalSubmissions
                    ? `${formatNumber(activity.totalSubmissions)} submissions`
                    : ""
                }
              </span>

            </div>


            <div
              class="activity-stats"
            >

              <span>
                streak:
                <b>
                  ${formatNumber(activity.currentStreak || 0)}
                </b>
              </span>


              <span>
                best:
                <b>
                  ${formatNumber(activity.longestStreak || 0)}
                </b>
              </span>


              <span>
                active:
                <b>
                  ${formatNumber(activity.activeDays || 0)}
                </b>
              </span>

            </div>


            <div
              class="leetcode-heatmap-wrap"
            >

              <div
                class="leetcode-heatmap"
              >
                ${heatmap}
              </div>

            </div>

          </div>


          ${profileFooter(data.updatedAt, data.profile)}

        `;
}

export { renderLeetcode };
