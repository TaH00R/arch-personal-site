const body = document.body;
const ROOT = body.dataset.root || "";
const DATA = window.TAHOOR_DATA || {};
const SITE = DATA.site || {};
const USER = SITE.name || "TaHooR";
const HOMEP = SITE.home || "/home/tahoor";
const HOME = body.dataset.cwd === "~";
// Blog pages are plain documents, so they never get windows either.
const READING = body.classList.contains("reading-page");
const isMobile = () => READING || window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
const storage = {
  get(k, d) {
    try {
      const v = localStorage.getItem("tahoor." + k);
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("tahoor." + k, JSON.stringify(v));
    } catch (e) {}
  },
};
let surface;
function getSurface() {
  if (!surface) surface = document.querySelector(".desktop-surface, .reading");
  return surface;
}

export { storage, surface, body, getSurface, DATA, isMobile, ROOT, HOMEP, HOME, SITE, USER };
