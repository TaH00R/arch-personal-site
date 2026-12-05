import { storage, surface, body, getSurface } from "./environment.js";
import {
  enableWindowResize,
  enableWindowDrag,
  placeOnSurface,
  enableIconDrag,
} from "./geometry.js";

const TERM_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<rect x="4" y="7" width="40" height="34" rx="5" fill="#181825" stroke="#45475a"></rect>' +
  '<rect x="4" y="7" width="40" height="8" rx="5" fill="#313244"></rect>' +
  '<circle cx="10" cy="11" r="1.5" fill="#f38ba8"></circle><circle cx="15" cy="11" r="1.5" fill="#f9e2af"></circle><circle cx="20" cy="11" r="1.5" fill="#a6e3a1"></circle>' +
  '<path d="M11 24l6 4-6 4" fill="none" stroke="#a6e3a1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>' +
  '<line x1="21" y1="33" x2="32" y2="33" stroke="#cba6f7" stroke-width="2.5" stroke-linecap="round"></line>' +
  "</svg>";
let zTop = 10;
let activeId = null;
const windows = {};
let terminalWindow = null;
let taskbar, taskItems;
function setActive(id) {
  activeId = id;
  Object.values(windows).forEach((w) => {
    if (w.tb)
      w.tb.classList.toggle("active", w.id === id && !w.min && w.el.style.display !== "none");
  });
}
function focusWin(w) {
  w.el.style.zIndex = ++zTop;
  setActive(w.id);
}
function minimize(w) {
  w.el.style.display = "none";
  w.min = true;
  if (w.persistState) w.persistState();
  setActive(null);
  if (w.tb) w.tb.classList.add("minimized");
}
function restore(w) {
  w.el.style.display = "";
  w.min = false;
  if (w.persistState) w.persistState();
  if (w.tb) w.tb.classList.remove("minimized");
  focusWin(w);
}
function toggleMax(w) {
  w.max = !w.max;
  w.el.classList.toggle("maximized", w.max);
  if (w.persistState) w.persistState();
  focusWin(w);
}
function closeWin(w) {
  if (w.kind === "terminal") {
    w.el.style.display = "none";
    w.min = false;
    if (w.persistState) w.persistState();
    if (w.tb) w.tb.classList.add("minimized");
    setActive(null);
  } else {
    if (w.audio) w.audio.pause();
    w.el.remove();
    if (w.tb) w.tb.remove();
    delete windows[w.id];
    w.onClose?.();
    storage.set(
      "iv.open",
      Object.keys(windows).filter((k) => windows[k].kind === "image"),
    );
  }
}
function wireControls(w) {
  const bar = w.el.querySelector(".term-titlebar, .win-bar");
  const red = bar.querySelector(".dot-red");
  const yellow = bar.querySelector(".dot-yellow");
  const green = bar.querySelector(".dot-green");
  if (red)
    red.addEventListener("click", (e) => {
      e.stopPropagation();
      closeWin(w);
    });
  if (yellow)
    yellow.addEventListener("click", (e) => {
      e.stopPropagation();
      minimize(w);
    });
  if (green)
    green.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMax(w);
    });
  bar.querySelector(".term-dots, .win-dots").classList.add("win-controls");
  bar.addEventListener("dblclick", (e) => {
    if (e.target.closest(".term-dots, .win-dots")) return;
    toggleMax(w);
  });
  w.el.addEventListener("pointerdown", () => focusWin(w));
  enableWindowResize(w, focusWin);
  enableWindowDrag(w, focusWin);
}
function addTaskItem(w) {
  const b = document.createElement("button");
  b.className = "tb-item";
  b.innerHTML =
    (w.kind === "terminal"
      ? '<span class="tb-ico">' + TERM_SVG + "</span>"
      : '<span class="tb-dot"></span>') +
    '<span class="tb-title">' +
    w.title +
    "</span>";
  b.addEventListener("click", () => {
    if (w.el.style.display === "none" || w.min) restore(w);
    else if (activeId === w.id) minimize(w);
    else focusWin(w);
  });
  taskItems.appendChild(b);
  w.tb = b;
}
function registerTerminal() {
  const el = document.querySelector(".terminal");
  if (!el) return null;
  const w = {
    id: "terminal",
    el,
    kind: "terminal",
    title: el.dataset.wtitle || "alacritty ~ zsh",
    min: false,
    max: false,
  };
  w.geomKey = "win.terminal";
  w.persistState = () =>
    storage.set("term.state", { min: w.min, max: w.max, closed: w.el.style.display === "none" });
  placeOnSurface(el, storage.get("win.terminal", null), () => ({
    x: (surface.clientWidth - el.offsetWidth) / 2,
    y: 16,
  }));
  wireControls(w);
  addTaskItem(w);
  windows[w.id] = w;
  const st = storage.get("term.state", null);
  if (st) {
    if (st.max) {
      w.max = true;
      el.classList.add("maximized");
    }
    if (st.closed || st.min) {
      el.style.display = "none";
      w.min = !!st.min;
      if (w.tb) w.tb.classList.add("minimized");
    }
  }
  focusWin(w);
  return w;
}
function terminalIcon(layer) {
  const el = document.createElement("div");
  el.className = "dz-icon dz-app";
  el.innerHTML =
    '<div class="dz-appicon">' + TERM_SVG + '</div><span class="dz-label">alacritty</span>';
  layer.appendChild(el);
  placeOnSurface(el, storage.get("icon.terminal", null), () => ({
    x: 0.9 * surface.clientWidth,
    y: 0.78 * surface.clientHeight,
  }));
  enableIconDrag(el, (x, y) => storage.set("icon.terminal", { x, y }));
  el.addEventListener("dblclick", () => {
    if (terminalWindow) restore(terminalWindow);
  });
  return el;
}
function buildTaskbar() {
  taskbar = document.createElement("div");
  taskbar.className = "taskbar";
  taskbar.innerHTML = '<div class="tb-left"></div><div class="tb-items"></div>';
  body.appendChild(taskbar);
  taskItems = taskbar.querySelector(".tb-items");
  const launch = document.createElement("button");
  launch.className = "tb-launch";
  launch.title = "open terminal";
  launch.innerHTML = TERM_SVG;
  launch.addEventListener("click", () => {
    if (terminalWindow) restore(terminalWindow);
  });
  taskbar.querySelector(".tb-left").appendChild(launch);
}
function startWindowManager() {
  if (!getSurface()) return false;
  buildTaskbar();
  terminalWindow = registerTerminal();
  return true;
}

export {
  wireControls,
  addTaskItem,
  windows,
  focusWin,
  minimize,
  restore,
  startWindowManager,
  terminalIcon,
  terminalWindow,
};
