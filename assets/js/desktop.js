import { getSurface, HOME, storage, isMobile, ROOT } from "./desktop/environment.js";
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

// Phones have no windows, so apps open as sections of the home page.
function openMobileSection(id) {
  const section = document.getElementById(id);
  if (section) section.scrollIntoView({ behavior: "smooth" });
  else window.location.href = (ROOT || "./") + "#" + id;
}
function openByName(name) {
  if (!name || !getSurface()) return false;
  const n = name.replace(/\/$/, "");
  if (isMobile()) {
    const id = n.replace(/\.md$/, "");
    if (n === "music" || n === "socials" || DOCS[n]) {
      openMobileSection(id);
      return true;
    }
  }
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
window.tahoorOpen = openByName;
function initDesktop() {
  if (!startWindowManager()) return;
  if (HOME) {
    const layer = document.querySelector(".desktop-icons");
    if (layer) {
      terminalIcon(layer);
      musicFolderIcon(layer);
      socialsIcon(layer);
      docIcon(layer, "experience.md", 0.9, 0.33);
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
window.addEventListener("tahoor-open-music", () => {
  if (isMobile()) openMobileSection("music");
  else openMusicFolder();
});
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
  // The music section is added by script, after the browser has looked for the hash.
  if (isMobile() && window.location.hash === "#music") openMobileSection("music");
  restorePlayer();
});
