import { getSurface, HOME, storage, isMobile } from "./desktop/environment.js";
import {
  openMusicFolder,
  TRACKS,
  openPlayer,
  musicFolderIcon,
  savePlayer,
  initPanelNP,
  initMusicMobile,
  restorePlayer,
} from "./desktop/music.js";
import {
  openSocials,
  DOCS,
  openDoc,
  PHOTOS,
  openViewer,
  socialsIcon,
  docIcon,
  makeIcon,
} from "./desktop/viewers.js";
import { startWindowManager, terminalIcon, windows } from "./desktop/windows.js";
import { initReorder, initContextMenu, initLauncher } from "./desktop/workspace.js";

function sidhOpen(name) {
  if (!name || !getSurface()) return false;
  const n = name.replace(/\/$/, "");
  if (n === "music") {
    openMusicFolder();
    return true;
  }
  if (n === "socials") {
    openSocials();
    return true;
  }
  if (DOCS[n]) {
    openDoc(n);
    return true;
  }
  const ph = PHOTOS.find((p) => p.file === name);
  if (ph) {
    openViewer(ph);
    return true;
  }
  const ti = TRACKS.findIndex((t) => t.file === name);
  if (ti >= 0) {
    openPlayer(ti);
    return true;
  }
  return false;
}
window.sidhOpen = sidhOpen;
function initDesktop() {
  if (!startWindowManager()) return;
  if (HOME) {
    const layer = document.querySelector(".desktop-icons");
    if (layer) {
      terminalIcon(layer);
      musicFolderIcon(layer);
      socialsIcon(layer);
      docIcon(layer, "projects.md", 0.9, 0.48);
      docIcon(layer, "skills.md", 0.9, 0.63);
      PHOTOS.forEach((p) => makeIcon(layer, p));
    }
    storage.get("iv.open", []).forEach((id) => {
      const p = PHOTOS.find((x) => x.id === id);
      if (p) openViewer(p);
    });
  }
}
window.addEventListener("sidh-open-music", openMusicFolder);
window.addEventListener("beforeunload", () => {
  if (windows.player) savePlayer(windows.player);
});
document.addEventListener("DOMContentLoaded", () => {
  initReorder();
  if (!isMobile()) {
    initDesktop();
    initPanelNP();
    initContextMenu();
    initLauncher();
  }
  initMusicMobile();
  restorePlayer();
});
