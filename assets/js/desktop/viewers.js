import { DATA, ROOT, surface, storage, getSurface, HOMEP, SITE, USER } from "./environment.js";
import { windows, restore, wireControls, addTaskItem, focusWin } from "./windows.js";
import { placeOnSurface, enableIconDrag } from "./geometry.js";

const PHOTOS = DATA.photos || [];
const DOCS = {
  "projects.md": {
    heading: "# things i've worked on",
    items: DATA.projects || [],
  },
  "skills.md": {
    heading: "# a collection of my skills",
    items: DATA.skills || [],
  },
};
const DOC_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M11 4h18l8 8v32a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#313244" stroke="#6c7086"></path>' +
  '<path d="M29 4l8 8h-8z" fill="#585b70"></path>' +
  '<line x1="15" y1="24" x2="33" y2="24" stroke="#89b4fa" stroke-width="2"></line>' +
  '<line x1="15" y1="30" x2="33" y2="30" stroke="#6c7086" stroke-width="2"></line>' +
  '<line x1="15" y1="36" x2="27" y2="36" stroke="#6c7086" stroke-width="2"></line>' +
  "</svg>";
const SOCIALS_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M5 11h13l4 4h21a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" fill="#f9e2af" stroke="#6c7086"></path>' +
  '<path d="M3 19h42v20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V19z" fill="#f0d68a"></path>' +
  "</svg>";
const SOCIALS = DATA.socials || [];
function openViewer(p) {
  if (windows[p.id]) {
    restore(windows[p.id]);
    return;
  }
  const el = document.createElement("section");
  el.className = "window imgviewer";
  el.innerHTML =
    '<div class="win-bar">' +
    '<span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
    '<span class="term-title"><b>' +
    p.file +
    "</b> — gwenview</span><span></span></div>" +
    '<div class="iv-body"><img src="' +
    ROOT +
    p.src +
    '" alt="' +
    p.file +
    '" draggable="false"></div>';
  surface.appendChild(el);
  const w = { id: p.id, el, kind: "image", title: p.file, min: false, max: false };
  w.geomKey = "win.iv." + p.id;
  const n = Object.values(windows).filter((x) => x.kind === "image").length;
  placeOnSurface(el, storage.get("win.iv." + p.id, null), () => ({
    x: surface.clientWidth / 2 - 200 + n * 30,
    y: 40 + n * 30,
  }));
  wireControls(w);
  addTaskItem(w);
  windows[p.id] = w;
  focusWin(w);
  storage.set(
    "iv.open",
    Object.keys(windows).filter((k) => windows[k].kind === "image"),
  );
}
function makeIcon(layer, p) {
  const el = document.createElement("div");
  el.className = "dz-icon";
  el.innerHTML =
    '<div class="dz-thumb"><img src="' +
    ROOT +
    p.src +
    '" alt="' +
    p.file +
    '" draggable="false"></div>' +
    '<span class="dz-label">' +
    p.file +
    "</span>";
  layer.appendChild(el);
  placeOnSurface(el, storage.get("icon." + p.id, null), () => ({
    x: p.def.xf * surface.clientWidth,
    y: p.def.yf * surface.clientHeight,
  }));
  enableIconDrag(el, (x, y) => storage.set("icon." + p.id, { x, y }));
  el.addEventListener("dblclick", () => openViewer(p));
  return el;
}
function openDoc(name) {
  getSurface();
  if (!surface) return;
  const doc = DOCS[name];
  if (!doc) return;
  const id = "doc:" + name;
  if (windows[id]) {
    const w = windows[id];
    w.el.style.display = "";
    w.min = false;
    if (w.tb) w.tb.classList.remove("minimized");
    focusWin(w);
    return;
  }
  const rows = doc.items
    .map(
      (item) =>
        '<li class="row"><span class="dot" aria-hidden="true"></span><div>' +
        '<div class="row-title">' +
        (item.name || "") +
        "</div>" +
        '<div class="row-sub">' +
        (item.description || "") +
        "</div>" +
        "</div></li>",
    )
    .join("");
  const el = document.createElement("section");
  el.className = "window docviewer";
  el.innerHTML =
    '<div class="win-bar"><span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
    '<span class="term-title"><b>kate</b> — ' +
    name +
    "</span><span></span></div>" +
    '<div class="term-body doc-body"><div class="doc-h">' +
    doc.heading +
    '</div><ul class="rows">' +
    rows +
    "</ul></div>";
  surface.appendChild(el);
  const off = name === "skills.md" ? 40 : 0;
  const w = { id: id, el, kind: "doc", title: "kate — " + name, min: false, max: false };
  w.geomKey = "win." + id;
  placeOnSurface(el, storage.get("win." + id, null), () => ({
    x: surface.clientWidth / 2 - 250 + off,
    y: 26 + off,
  }));
  wireControls(w);
  addTaskItem(w);
  windows[id] = w;
  focusWin(w);
}
function docIcon(layer, name, xf, yf) {
  const el = document.createElement("div");
  el.className = "dz-icon dz-app";
  el.innerHTML =
    '<div class="dz-appicon">' + DOC_SVG + '</div><span class="dz-label">' + name + "</span>";
  layer.appendChild(el);
  placeOnSurface(el, storage.get("icon." + name, null), () => ({
    x: xf * surface.clientWidth,
    y: yf * surface.clientHeight,
  }));
  enableIconDrag(el, (x, y) => storage.set("icon." + name, { x, y }));
  el.addEventListener("dblclick", () => openDoc(name));
  return el;
}
function openSocials() {
  getSurface();
  if (!surface) return;
  if (windows.socials) {
    const w = windows.socials;
    w.el.style.display = "";
    w.min = false;
    if (w.tb) w.tb.classList.remove("minimized");
    focusWin(w);
    return;
  }
  const items = SOCIALS.map(
    (s) =>
      '<a class="soc-item" href="' +
      s.url +
      '" target="_blank" rel="noopener"><span class="soc-ic"><i class="fa-brands ' +
      s.icon +
      '"></i></span><span class="soc-label">' +
      s.name +
      "</span></a>",
  ).join("");
  const el = document.createElement("section");
  el.className = "window socialswin";
  el.innerHTML =
    '<div class="win-bar"><span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
    '<span class="term-title"><b>Dolphin</b> — ' +
    HOMEP +
    "/socials</span><span></span></div>" +
    '<div class="term-body soc-body">' +
    items +
    "</div>";
  surface.appendChild(el);
  const w = {
    id: "socials",
    el,
    kind: "folder",
    title: "Dolphin — ~/socials",
    min: false,
    max: false,
  };
  w.geomKey = "win.socials";
  placeOnSurface(el, storage.get("win.socials", null), () => ({
    x: surface.clientWidth / 2 - 150,
    y: 40,
  }));
  wireControls(w);
  addTaskItem(w);
  windows.socials = w;
  focusWin(w);
}
function socialsIcon(layer) {
  const el = document.createElement("div");
  el.className = "dz-icon dz-app";
  el.innerHTML =
    '<div class="dz-appicon">' + SOCIALS_SVG + '</div><span class="dz-label">socials</span>';
  layer.appendChild(el);
  placeOnSurface(el, storage.get("icon.socials", null), () => ({
    x: 0.02 * surface.clientWidth,
    y: 0.78 * surface.clientHeight,
  }));
  enableIconDrag(el, (x, y) => storage.set("icon.socials", { x, y }));
  el.addEventListener("dblclick", openSocials);
  return el;
}
function aboutMachine() {
  getSurface();
  if (!surface) return;
  if (windows.about) {
    const w = windows.about;
    w.el.style.display = "";
    w.min = false;
    if (w.tb) w.tb.classList.remove("minimized");
    focusWin(w);
    return;
  }
  const focus = Array.isArray(SITE.focus) ? SITE.focus.join(" · ") : "";
  const info = [
    ["host", USER + "@" + (SITE.hostname || "arch")],
    ["os", (SITE.os || "Arch Linux") + " " + (SITE.architecture || "x86_64")],
    ["kernel", SITE.kernel || "Linux 6.x-arch1-1"],
    ["wm", (SITE.desktop || "Hyprland") + " · " + (SITE.compositor || "Wayland")],
    ["shell", SITE.shell || "zsh"],
    ["terminal", SITE.terminal || "Alacritty"],
    ["editor", SITE.editor || "Neovim"],
    ["cpu", SITE.cpu || "13th Gen Intel Core i5"],
    ["gpu", SITE.gpu || "NVIDIA GeForce RTX 4050 Laptop GPU"],
    ["focus", focus],
  ];
  const rows = info
    .map(
      ([k, v]) =>
        '<li class="row"><span class="dot" aria-hidden="true"></span><div><div class="row-title">' +
        k +
        '</div><div class="row-sub">' +
        v +
        "</div></div></li>",
    )
    .join("");
  const el = document.createElement("section");
  el.className = "window docviewer";
  el.innerHTML =
    '<div class="win-bar"><span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
    '<span class="term-title"><b>neofetch</b> — about this machine</span><span></span></div>' +
    '<div class="term-body doc-body"><div class="doc-h"># about this machine</div><ul class="rows">' +
    rows +
    "</ul></div>";
  surface.appendChild(el);
  const w = { id: "about", el, kind: "doc", title: "about this machine", min: false, max: false };
  w.geomKey = "win.about";
  placeOnSurface(el, storage.get("win.about", null), () => ({
    x: surface.clientWidth / 2 - 230,
    y: 34,
  }));
  wireControls(w);
  addTaskItem(w);
  windows.about = w;
  focusWin(w);
}

export {
  openSocials,
  DOCS,
  openDoc,
  PHOTOS,
  openViewer,
  socialsIcon,
  docIcon,
  makeIcon,
  aboutMachine,
};
