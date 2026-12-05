import { escapeHtml, formatNumber } from "./shared.js";

function buildContributionHeatmap(days, options = {}) {
  const prefix = options.prefix || "github";

  if (!Array.isArray(days) || days.length === 0) {
    return Array.from(
      { length: 365 },
      () => `
              <span
                class="${prefix}-day level-0"
              ></span>
            `,
    ).join("");
  }

  const sorted = [...days].sort((a, b) => new Date(a.date) - new Date(b.date));

  const firstDate = new Date(sorted[0].date);

  const offset = firstDate.getDay();

  const html = [];

  for (let i = 0; i < offset; i++) {
    html.push(`
            <span
              class="${prefix}-day spacer"
            ></span>
          `);
  }

  for (const day of sorted) {
    const count = Number(day.count) || 0;

    const level = Math.max(0, Math.min(4, Number(day.level) || 0));

    html.push(`

            <span
              class="${prefix}-day level-${level}"
              title="${escapeHtml(`${count} submissions · ${day.date}`)}"
              aria-label="${escapeHtml(`${count} submissions on ${day.date}`)}"
            ></span>

          `);
  }

  return html.join("");
}
function buildRatingChart(history) {
  if (!Array.isArray(history) || history.length < 2) {
    return `
            <div class="chart-empty">
              not enough contest history
            </div>
          `;
  }

  const width = 560;
  const height = 190;

  const paddingX = 12;
  const paddingY = 14;

  const values = history.map((item) => Number(item.newRating) || 0);

  const minRating = Math.min(...values);

  const maxRating = Math.max(...values);

  const range = Math.max(1, maxRating - minRating);

  const points = history.map((item, index) => {
    const x = paddingX + (index / Math.max(1, history.length - 1)) * (width - paddingX * 2);

    const y = height - paddingY - ((item.newRating - minRating) / range) * (height - paddingY * 2);

    return {
      x,
      y,
      rating: Number(item.newRating) || 0,
      contest: item.contestName || "",
      date: item.date || "",
    };
  });

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  const circles = points
    .map(
      (point) => `
                <circle
                  cx="${point.x}"
                  cy="${point.y}"
                  r="3"
                >

                  <title>
                    ${escapeHtml(`${point.contest} · ${point.rating}`)}
                  </title>

                </circle>
              `,
    )
    .join("");

  return `

          <div class="cf-chart">

            <svg
              viewBox="0 0 ${width} ${height}"
              preserveAspectRatio="none"
              role="img"
              aria-label="Codeforces rating history"
            >

              <line
                x1="0"
                y1="${height - paddingY}"
                x2="${width}"
                y2="${height - paddingY}"
                class="cf-chart-axis"
              />


              <line
                x1="0"
                y1="${paddingY}"
                x2="${width}"
                y2="${paddingY}"
                class="cf-chart-grid"
              />


              <polyline
                points="${line}"
                class="cf-chart-line"
              />


              ${circles}

            </svg>


            <div class="cf-chart-labels">

              <span>
                ${formatNumber(minRating)}
              </span>


              <span>
                ${formatNumber(maxRating)}
              </span>

            </div>

          </div>

        `;
}

export { buildContributionHeatmap, buildRatingChart };
