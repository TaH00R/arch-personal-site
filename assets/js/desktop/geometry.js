import { surface, storage } from "./environment.js";

function clampPos(el, x, y) {
  const w = el.offsetWidth || 360;
  const h = el.offsetHeight || 60;
  return [
    Math.max(0, Math.min(x, Math.max(0, surface.clientWidth - w))),
    Math.max(0, Math.min(y, Math.max(0, surface.clientHeight - h))),
  ];
}
function placeOnSurface(el, saved, defFn) {
  const p = saved || defFn();
  if (p.w) el.style.width = Math.min(p.w, surface.clientWidth) + "px";
  if (p.h) el.style.height = Math.min(p.h, surface.clientHeight) + "px";
  const [x, y] = clampPos(el, p.x, p.y);
  el.style.left = x + "px";
  el.style.top = y + "px";
}
function saveGeom(w) {
  if (!w.geomKey) return;
  const g = {
    x: parseFloat(w.el.style.left) || 0,
    y: parseFloat(w.el.style.top) || 0,
  };
  if (w.el.style.width) g.w = parseFloat(w.el.style.width);
  if (w.el.style.height) g.h = parseFloat(w.el.style.height);
  storage.set(w.geomKey, g);
}
function enableWindowDrag(w, focusWin) {
  const handle = w.el.querySelector(".term-titlebar, .win-bar");
  if (!handle) return;
  handle.style.touchAction = "none";
  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".term-dots, .win-dots")) return;
    if (w.max) return;
    e.preventDefault();
    focusWin(w);
    const sr = surface.getBoundingClientRect();
    const r = w.el.getBoundingClientRect();
    const offX = e.clientX - r.left,
      offY = e.clientY - r.top;
    handle.setPointerCapture(e.pointerId);
    w.el.classList.add("is-dragging");
    const move = (ev) => {
      const [x, y] = clampPos(w.el, ev.clientX - sr.left - offX, ev.clientY - sr.top - offY);
      w.el.style.left = x + "px";
      w.el.style.top = y + "px";
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      w.el.classList.remove("is-dragging");
      saveGeom(w);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  });
}
const RZ_DIRS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
const MIN_W = 280,
  MIN_H = 160;
function enableWindowResize(w, focusWin) {
  RZ_DIRS.forEach((dir) => {
    const h = document.createElement("div");
    h.className = "rz rz-" + dir;
    h.style.touchAction = "none";
    w.el.appendChild(h);
    h.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || w.max) return;
      e.preventDefault();
      e.stopPropagation();
      focusWin(w);
      const r = w.el.getBoundingClientRect();
      const sr = surface.getBoundingClientRect();
      const start = {
        px: e.clientX,
        py: e.clientY,
        x: r.left - sr.left,
        y: r.top - sr.top,
        w: r.width,
        h: r.height,
      };
      h.setPointerCapture(e.pointerId);
      w.el.classList.add("is-resizing");
      const move = (ev) => {
        const dx = ev.clientX - start.px,
          dy = ev.clientY - start.py;
        let x = start.x,
          y = start.y,
          wd = start.w,
          ht = start.h;
        if (dir.includes("e")) wd = start.w + dx;
        if (dir.includes("s")) ht = start.h + dy;
        if (dir.includes("w")) {
          wd = start.w - dx;
          x = start.x + dx;
        }
        if (dir.includes("n")) {
          ht = start.h - dy;
          y = start.y + dy;
        }
        if (wd < MIN_W) {
          if (dir.includes("w")) x -= MIN_W - wd;
          wd = MIN_W;
        }
        if (ht < MIN_H) {
          if (dir.includes("n")) y -= MIN_H - ht;
          ht = MIN_H;
        }
        if (x < 0) {
          wd += x;
          x = 0;
        }
        if (y < 0) {
          ht += y;
          y = 0;
        }
        wd = Math.min(wd, surface.clientWidth - x);
        ht = Math.min(ht, surface.clientHeight - y);
        w.el.style.left = x + "px";
        w.el.style.top = y + "px";
        w.el.style.width = wd + "px";
        w.el.style.height = ht + "px";
      };
      const up = () => {
        h.removeEventListener("pointermove", move);
        h.removeEventListener("pointerup", up);
        w.el.classList.remove("is-resizing");
        saveGeom(w);
      };
      h.addEventListener("pointermove", move);
      h.addEventListener("pointerup", up);
    });
  });
}
function enableIconDrag(el, onEnd) {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const sr = surface.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const offX = e.clientX - r.left,
      offY = e.clientY - r.top;
    let moved = false;
    el.setPointerCapture(e.pointerId);
    const move = (ev) => {
      moved = true;
      el.classList.add("is-dragging");
      const [x, y] = clampPos(el, ev.clientX - sr.left - offX, ev.clientY - sr.top - offY);
      el.style.left = x + "px";
      el.style.top = y + "px";
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.classList.remove("is-dragging");
      if (moved) onEnd(parseFloat(el.style.left) || 0, parseFloat(el.style.top) || 0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  });
}

export { enableWindowResize, enableWindowDrag, placeOnSurface, enableIconDrag };
