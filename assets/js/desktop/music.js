import { DATA, storage, isMobile, ROOT, getSurface, surface, HOMEP, HOME } from "./environment.js";
import { placeOnSurface, enableIconDrag } from "./geometry.js";
import { wireControls, addTaskItem, windows, focusWin, minimize } from "./windows.js";

const FOLDER_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M5 11h13l4 4h21a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" fill="#89b4fa" stroke="#6c7086"></path>' +
  '<path d="M3 19h42v20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V19z" fill="#74a0f0"></path>' +
  "</svg>";
const TRACKS = DATA.music || [];
let trackButtons = [];
function savePlayer(w) {
  if (!w || !w.audio) return;
  storage.set("player", {
    open: true,
    idx: w.idx,
    time: w.audio.currentTime || 0,
    paused: w.audio.paused,
    min: !!w.min,
  });
}
function formatPlaybackTime(s) {
  if (!isFinite(s)) return "0:00";
  s = Math.floor(s);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
const PLAYER_HTML =
  '<div class="win-bar">' +
  '<span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
  '<span class="term-title"><b>Elisa</b> <span class="pl-winname"></span></span><span></span></div>' +
  '<div class="pl-body">' +
  '<img class="pl-art" alt="album art" draggable="false">' +
  '<div class="pl-title"></div><div class="pl-artist"></div><div class="pl-metaline"></div>' +
  '<input class="pl-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="seek">' +
  '<div class="pl-times"><span class="pl-cur">0:00</span><span class="pl-total">0:00</span></div>' +
  '<div class="pl-controls">' +
  '<button class="pl-prev" aria-label="previous"><svg viewBox="0 0 24 24"><path d="M7 6h2v12H7z"/><path d="M20 6v12l-9-6z"/></svg></button>' +
  '<button class="pl-play" aria-label="play or pause"><svg class="i-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg><svg class="i-pause" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></button>' +
  '<button class="pl-next" aria-label="next"><svg viewBox="0 0 24 24"><path d="M15 6h2v12h-2z"/><path d="M4 6l9 6-9 6z"/></svg></button>' +
  "</div>" +
  '<audio class="pl-audio" preload="metadata"></audio></div>';
let nowPlayingLabel = null;
function initPanelNP() {
  const right = document.querySelector(".panel-right");
  if (!right || isMobile()) return;
  nowPlayingLabel = document.createElement("span");
  nowPlayingLabel.className = "panel-np";
  nowPlayingLabel.innerHTML =
    '<svg class="np-note" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg><span class="np-text"></span>';
  right.insertBefore(nowPlayingLabel, right.firstChild);
}
function setNowPlaying(t) {
  if (nowPlayingLabel)
    nowPlayingLabel.querySelector(".np-text").textContent = t.title + " — " + t.artist;
}
function showNowPlaying(on) {
  if (nowPlayingLabel) nowPlayingLabel.classList.toggle("show", on);
}
function loadTrack(w, idx, opts) {
  opts = opts || {};
  if (!TRACKS.length) return;

  w.idx = (idx + TRACKS.length) % TRACKS.length;
  const source = TRACKS[w.idx];
  const t = { ...source, src: ROOT + source.src, art: ROOT + source.art };
  const el = w.el;
  el.querySelector(".pl-art").src = t.art;
  el.querySelector(".pl-title").textContent = t.title;
  el.querySelector(".pl-artist").textContent = t.artist + (t.album ? " — " + t.album : "");
  el.querySelector(".pl-metaline").textContent = (t.genre ? t.genre + " · " : "") + t.dur;
  el.querySelector(".pl-winname").textContent = "— " + t.file;
  w.audio.src = t.src;
  w.startAt = opts.time || 0;
  if (opts.autoplay !== false) w.audio.play().catch(() => {});
  trackButtons.forEach((button, i) => button.classList.toggle("playing", i === w.idx));
  setNowPlaying(t);
  savePlayer(w);
}
function wirePlayer(w) {
  const el = w.el,
    a = w.audio;
  const seek = el.querySelector(".pl-seek");
  const cur = el.querySelector(".pl-cur");
  const tot = el.querySelector(".pl-total");
  let lastSave = 0;
  el.querySelector(".pl-play").addEventListener("click", () => {
    if (a.paused) a.play();
    else a.pause();
  });
  el.querySelector(".pl-prev").addEventListener("click", () => loadTrack(w, w.idx - 1));
  el.querySelector(".pl-next").addEventListener("click", () => loadTrack(w, w.idx + 1));
  a.addEventListener("play", () => {
    el.classList.add("playing");
    showNowPlaying(true);
    savePlayer(w);
  });
  a.addEventListener("pause", () => {
    el.classList.remove("playing");
    showNowPlaying(false);
    savePlayer(w);
  });
  a.addEventListener("ended", () => loadTrack(w, w.idx + 1));
  a.addEventListener("loadedmetadata", () => {
    tot.textContent = formatPlaybackTime(a.duration);
    if (w.startAt) {
      try {
        a.currentTime = w.startAt;
      } catch (e) {}
      w.startAt = 0;
    }
  });
  a.addEventListener("timeupdate", () => {
    if (a.duration) {
      seek.value = (a.currentTime / a.duration) * 100;
      cur.textContent = formatPlaybackTime(a.currentTime);
    }
    const now = Date.now();
    if (now - lastSave > 2000) {
      lastSave = now;
      savePlayer(w);
    }
  });
  seek.addEventListener("input", () => {
    if (a.duration) a.currentTime = (seek.value / 100) * a.duration;
  });
}
function buildPlayer() {
  getSurface();
  const el = document.createElement("section");
  el.className = "window player";
  el.innerHTML = PLAYER_HTML;
  surface.appendChild(el);
  const w = {
    id: "player",
    el,
    kind: "player",
    title: "Elisa",
    min: false,
    max: false,
    audio: el.querySelector(".pl-audio"),
    idx: 0,
  };
  w.persistState = () => savePlayer(w);
  w.onClose = () => {
    storage.set("player", { open: false });
    showNowPlaying(false);
  };
  wirePlayer(w);
  if (!isMobile()) {
    w.geomKey = "win.player";
    placeOnSurface(el, storage.get("win.player", null), () => ({
      x: surface.clientWidth / 2 - 170,
      y: 36,
    }));
    wireControls(w);
    addTaskItem(w);
  } else {
    document.body.classList.add("has-player");
    const red = el.querySelector(".dot-red");
    if (red)
      red.addEventListener("click", () => {
        w.audio.pause();
        el.remove();
        delete windows.player;
        document.body.classList.remove("has-player");
        w.onClose();
      });
  }
  windows.player = w;
  return w;
}
function openPlayer(idx) {
  let w = windows.player;
  if (!w) w = buildPlayer();
  else {
    w.el.style.display = "";
    w.min = false;
    if (w.tb) w.tb.classList.remove("minimized");
  }
  loadTrack(w, idx, { autoplay: true });
  if (!isMobile()) focusWin(w);
}
function restorePlayer() {
  const st = storage.get("player", null);
  if (!st || !st.open) return;
  if (!getSurface()) return;
  const w = buildPlayer();
  loadTrack(w, st.idx || 0, { autoplay: !st.paused, time: st.time || 0 });
  if (st.min && !isMobile()) minimize(w);
}
function buildGrid(container) {
  trackButtons = TRACKS.map((track) => {
    const button = document.createElement("button");
    button.className = "fm-file";
    button.innerHTML =
      '<span class="fm-thumb"><img src="' +
      ROOT +
      track.art +
      '" alt="" loading="lazy"></span>' +
      '<span class="fm-name">' +
      track.file +
      "</span>";
    container.appendChild(button);
    return button;
  });

  const event = isMobile() ? "click" : "dblclick";
  trackButtons.forEach((button, index) => button.addEventListener(event, () => openPlayer(index)));
}
function openMusicFolder() {
  getSurface();
  if (!surface) return;
  let w = windows.music;
  if (w) {
    w.el.style.display = "";
    w.min = false;
    if (w.tb) w.tb.classList.remove("minimized");
    focusWin(w);
    return;
  }
  const el = document.createElement("section");
  el.className = "window filemanager";
  el.innerHTML =
    '<div class="win-bar"><span class="win-dots"><i class="dot-red"></i><i class="dot-yellow"></i><i class="dot-green"></i></span>' +
    '<span class="term-title"><b>Dolphin</b> — ' +
    HOMEP +
    "/music</span><span></span></div>" +
    '<div class="term-body fm-body"><div class="fm-toolbar"><span class="fm-path">' +
    HOMEP.replace("/home/", "home / ") +
    "/music</span>" +
    '<span class="fm-count">' +
    TRACKS.length +
    ' items · double-click to play</span></div><div class="fm-grid"></div></div>';
  surface.appendChild(el);
  buildGrid(el.querySelector(".fm-grid"));
  w = { id: "music", el, kind: "folder", title: "Dolphin — ~/music", min: false, max: false };
  w.geomKey = "win.music";
  placeOnSurface(el, storage.get("win.music", null), () => ({
    x: surface.clientWidth / 2 - 300,
    y: 24,
  }));
  wireControls(w);
  addTaskItem(w);
  windows.music = w;
  focusWin(w);
}
function musicFolderIcon(layer) {
  const el = document.createElement("div");
  el.className = "dz-icon dz-app";
  el.innerHTML =
    '<div class="dz-appicon">' + FOLDER_SVG + '</div><span class="dz-label">music</span>';
  layer.appendChild(el);
  placeOnSurface(el, storage.get("icon.music", null), () => ({
    x: 0.02 * surface.clientWidth,
    y: 0.63 * surface.clientHeight,
  }));
  enableIconDrag(el, (x, y) => storage.set("icon.music", { x, y }));
  el.addEventListener("dblclick", openMusicFolder);
  return el;
}
function initMusicMobile() {
  if (!(HOME && isMobile())) return;
  const main = document.querySelector("main");
  if (!main) return;
  const sec = document.createElement("section");
  sec.className = "mobile-music";
  sec.id = "music";
  sec.innerHTML = '<h2>~/music</h2><div class="fm-grid"></div>';
  main.appendChild(sec);
  buildGrid(sec.querySelector(".fm-grid"));
}

export {
  openMusicFolder,
  TRACKS,
  openPlayer,
  musicFolderIcon,
  savePlayer,
  initPanelNP,
  initMusicMobile,
  restorePlayer,
};
