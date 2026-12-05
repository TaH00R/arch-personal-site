const $ = (selector) => document.querySelector(selector);
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return new Intl.NumberFormat("en-IN").format(number);
}
function formatDate(value) {
  if (!value) {
    return "unknown";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }

  return date.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function safeUrl(value) {
  const url = String(value ?? "").trim();

  if (!url || !/^https?:\/\//i.test(url)) {
    return "#";
  }

  return url;
}
function setServiceStatus(element, ok) {
  if (!element) {
    return;
  }

  element.className = ok ? "stats-online" : "stats-online stats-offline";

  element.textContent = ok ? "live" : "offline";
}
function placeholder(title, message) {
  return `
          <div class="stats-placeholder-inner">

            <strong>
              ${escapeHtml(title)}
            </strong>

            <span>
              ${escapeHtml(message)}
            </span>

          </div>
        `;
}
function profileFooter(updatedAt, profile) {
  return `

          <div class="stats-card-footer">

            <span class="stats-updated">
              updated ${escapeHtml(formatDate(updatedAt))}
            </span>


            ${
              profile
                ? `
                  <a
                    class="stats-open"
                    href="${escapeHtml(safeUrl(profile))}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    open profile ↗
                  </a>
                `
                : ""
            }

          </div>

        `;
}

export {
  $,
  setServiceStatus,
  placeholder,
  escapeHtml,
  safeUrl,
  formatNumber,
  profileFooter,
  formatDate,
};
