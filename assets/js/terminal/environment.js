const body = document.body;
const ROOT = body.dataset.root || "";
const ROUTE = {
  "~": "",
  "~/about": "about/",
  "~/blog": "blogs/",
  "~/poetry": "poetry/",
};
function openMusic() {
  window.dispatchEvent(new CustomEvent("tahoor-open-music"));
}
const DATA = window.TAHOOR_DATA || {};
const SITE = DATA.site || {};
const BLOGS = DATA.blogs || {};
const HOMEP = SITE.home || "/home/tahoor";
const USER = SITE.name || "TaHooR";
const USERNAME = SITE.username || USER.toLowerCase();
const HOST = SITE.hostname || "arch";
const SHELL = SITE.shell || "zsh";
const DESKTOP = SITE.desktop || "Hyprland";
const COMPOSITOR = SITE.compositor || "Wayland";
const TERMINAL = SITE.terminal || "Alacritty";
const EDITOR = SITE.editor || "nvim";
const CPU = SITE.cpu || "13th Gen Intel(R) Core(TM) i5";
const ARCHITECTURE = SITE.architecture || "x86_64";
const KERNEL = SITE.kernel || "Linux 6.x-arch1-1";
Object.keys(BLOGS).forEach((s) => (ROUTE["~/blog/" + s] = BLOGS[s]));
function navTo(url) {
  window.location.href = url;
}
function goRoute(vpath) {
  navTo(ROOT + (ROUTE[vpath] || ""));
}
function promptLocation() {
  return USER + "@" + HOST;
}

export {
  HOMEP,
  body,
  DATA,
  promptLocation,
  goRoute,
  USER,
  openMusic,
  BLOGS,
  KERNEL,
  HOST,
  ARCHITECTURE,
  USERNAME,
  SHELL,
  DESKTOP,
  TERMINAL,
  CPU,
  EDITOR,
  SITE,
  COMPOSITOR,
};
