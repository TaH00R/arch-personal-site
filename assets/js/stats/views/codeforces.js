import {
  $,
  setServiceStatus,
  placeholder,
  escapeHtml,
  safeUrl,
  formatNumber,
  profileFooter,
} from "./shared.js";
import { buildRatingChart } from "./charts.js";

const codeforcesCard = $("#codeforcesCard");
const codeforcesContent = $("#codeforcesContent");
const codeforcesUser = $("#codeforcesUser");
const codeforcesStatus = $("#codeforcesStatus");
function renderCodeforces(data) {
  codeforcesUser.textContent = data.handle || "unknown";

  setServiceStatus(codeforcesStatus, !!data.ok);

  if (!data.ok) {
    codeforcesCard.classList.add("is-error");

    codeforcesContent.innerHTML = placeholder(
      "Codeforces unavailable",
      data.error || "Unable to fetch Codeforces data.",
    );

    return;
  }

  codeforcesCard.classList.remove("is-error");

  const history = Array.isArray(data.ratingHistory) ? data.ratingHistory : [];

  const latest = data.latestContest || null;

  codeforcesContent.innerHTML = `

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
                    CF
                  </div>
                `
            }


            <div class="stats-profile-copy">

              <div
                class="stats-profile-name"
              >
                ${escapeHtml(data.name || data.handle)}
              </div>


              <a
                class="stats-profile-link"
                href="${escapeHtml(safeUrl(data.profile))}"
                target="_blank"
                rel="noopener noreferrer"
              >
                codeforces.com/profile/${escapeHtml(data.handle)}
              </a>

            </div>

          </div>


          <div
            class="rating-block"
          >

            <div class="rating-main">

              <span
                class="rating-label"
              >
                current rating
              </span>


              <span
                class="rating-value"
              >
                ${data.rating ? formatNumber(data.rating) : "—"}
              </span>

            </div>


            <div
              class="rating-rank"
            >

              ${escapeHtml(data.rank || "unrated")}


              <span>

                max:
                ${data.maxRating ? formatNumber(data.maxRating) : "—"}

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
                max rank
              </span>


              <span
                class="stats-metric-value"
              >
                ${escapeHtml(data.maxRank || "unrated")}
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
                ${formatNumber(data.contests)}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                recent solved
              </span>


              <span
                class="stats-metric-value"
              >
                ${formatNumber(data.solvedFromRecentSubmissions)}
              </span>

            </div>


            <div class="stats-metric">

              <span
                class="stats-metric-label"
              >
                best rating
              </span>


              <span
                class="stats-metric-value"
              >
                ${data.bestRating ? formatNumber(data.bestRating) : "—"}
              </span>

            </div>

          </div>


          ${
            latest
              ? `

                <div
                  class="stats-subsection"
                >

                  <div
                    class="stats-subsection-title"
                  >
                    latest contest
                  </div>


                  <div
                    class="contest-line"
                  >

                    <span
                      class="contest-name"
                      title="${escapeHtml(latest.contestName)}"
                    >
                      ${escapeHtml(latest.contestName)}
                    </span>


                    <span
                      class="contest-value ${
                        latest.ratingChange > 0
                          ? "positive"
                          : latest.ratingChange < 0
                            ? "negative"
                            : ""
                      }"
                    >

                      ${latest.ratingChange > 0 ? "+" : ""}

                      ${formatNumber(latest.ratingChange)}

                    </span>

                  </div>

                </div>

              `
              : ""
          }


          <div
            class="cf-rating-chart"
          >

            <div
              class="activity-header"
            >

              <span>
                rating history
              </span>


              <span>
                ${data.maxRating ? `${formatNumber(data.maxRating)} peak` : ""}
              </span>

            </div>


            ${buildRatingChart(history)}

          </div>


          ${profileFooter(data.updatedAt, data.profile)}

        `;
}

export { renderCodeforces };
