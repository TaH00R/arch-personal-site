import { storage, isMobile, getSurface, surface, ROOT } from "./environment.js";
import { terminalWindow, restore } from "./windows.js";
import { openMusicFolder, TRACKS, openPlayer } from "./music.js";
import { openSocials, aboutMachine, DOCS, openDoc, PHOTOS, openViewer } from "./viewers.js";

function keyOf(li) {
  return (li.textContent || "").replace(/^\s*\d+\s*/, "").trim();
}
function renumber(list) {
  Array.from(list.children).forEach((li, i) => {
    const n = li.querySelector(".ws-num");
    if (n) n.textContent = i + 1;
  });
}
function initReorder() {
  const list = document.querySelector(".workspaces");
  if (!list) return;
  const order = storage.get("ws.order", null);
  if (order) {
    order.forEach((k) => {
      const li = Array.from(list.children).find((x) => keyOf(x) === k);
      if (li) list.appendChild(li);
    });
  }
  renumber(list);
  if (isMobile()) return;
  Array.from(list.children).forEach((li) => {
    li.setAttribute("draggable", "true");
    const a = li.querySelector("a");
    if (a) a.setAttribute("draggable", "false");
    li.addEventListener("dragstart", (e) => {
      li.classList.add("ws-dragging");
      e.dataTransfer.effectAllowed = "move";
      try {
        e.dataTransfer.setData("text/plain", keyOf(li));
      } catch (_) {}
    });
    li.addEventListener("dragend", () => {
      li.classList.remove("ws-dragging");
      storage.set("ws.order", Array.from(list.children).map(keyOf));
      renumber(list);
    });
    li.addEventListener("dragover", (e) => {
      e.preventDefault();
      const dragging = list.querySelector(".ws-dragging");
      if (!dragging || dragging === li) return;
      const r = li.getBoundingClientRect();
      list.insertBefore(dragging, e.clientX - r.left < r.width / 2 ? li : li.nextSibling);
    });
  });
}
function tidyIcons() {
  Object.keys(localStorage).forEach((k) => {
    if (k.indexOf("tahoor.icon.") === 0) localStorage.removeItem(k);
  });
  location.reload();
}
function resetLayout() {
  Object.keys(localStorage).forEach((k) => {
    if (k.indexOf("tahoor.") === 0) localStorage.removeItem(k);
  });
  location.reload();
}
function initContextMenu() {
  if (!getSurface()) return;
  let menu = null;
  function close() {
    if (menu) {
      menu.remove();
      menu = null;
    }
  }
  surface.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".window") || e.target.closest(".dz-icon")) return;
    e.preventDefault();
    close();
    menu = document.createElement("div");
    menu.className = "ctx-menu";
    const items = [
      ["open terminal", () => terminalWindow && restore(terminalWindow)],
      ["open music", () => openMusicFolder()],
      ["open socials", () => openSocials()],
      ["sep"],
      ["tidy up icons", tidyIcons],
      ["reset layout", resetLayout],
      ["sep"],
      ["about this machine", aboutMachine],
    ];
    items.forEach((it) => {
      if (it[0] === "sep") {
        const d = document.createElement("div");
        d.className = "ctx-sep";
        menu.appendChild(d);
        return;
      }
      const b = document.createElement("button");
      b.className = "ctx-item";
      b.textContent = it[0];
      b.addEventListener("click", () => {
        close();
        it[1]();
      });
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    let x = e.clientX,
      y = e.clientY;
    if (x + menu.offsetWidth > window.innerWidth) x = window.innerWidth - menu.offsetWidth - 4;
    if (y + menu.offsetHeight > window.innerHeight) y = window.innerHeight - menu.offsetHeight - 4;
    menu.style.left = x + "px";
    menu.style.top = y + "px";
  });
  document.addEventListener("click", close);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  window.addEventListener("blur", close);
}
function initLauncher() {
  const overlay = document.createElement("div");
  overlay.className = "launcher";
  overlay.innerHTML =
    '<div class="launcher-box"><input class="launcher-input" placeholder="type to open a program, photo, song, page..." aria-label="launcher" autocomplete="off" spellcheck="false"><ul class="launcher-list"></ul></div>';
  document.body.appendChild(overlay);
  const input = overlay.querySelector(".launcher-input");
  const list = overlay.querySelector(".launcher-list");
  let items = [],
    sel = 0;
  const ALL = []
    .concat([
      { label: "home", sub: "page", act: () => (location.href = ROOT || "./") },
      { label: "about", sub: "page", act: () => (location.href = ROOT + "about/") },
      { label: "blog", sub: "page", act: () => (location.href = ROOT + "blogs/") },
      { label: "terminal", sub: "app", act: () => terminalWindow && restore(terminalWindow) },
      { label: "music", sub: "folder", act: () => openMusicFolder() },
      { label: "socials", sub: "folder", act: () => openSocials() },
    ])
    .concat(Object.keys(DOCS).map((n) => ({ label: n, sub: "document", act: () => openDoc(n) })))
    .concat(PHOTOS.map((p) => ({ label: p.file, sub: "image", act: () => openViewer(p) })))
    .concat(
      TRACKS.map((t, i) => ({
        label: t.title,
        sub: "song · " + t.artist,
        act: () => openPlayer(i),
      })),
    );
  function render(q) {
    q = (q || "").toLowerCase().trim();
    items = ALL.filter((x) => (x.label + " " + x.sub).toLowerCase().includes(q)).slice(0, 12);
    sel = 0;
    list.innerHTML = "";
    items.forEach((x, i) => {
      const li = document.createElement("li");
      li.className = "launcher-item" + (i === 0 ? " sel" : "");
      li.innerHTML =
        '<span class="li-label">' + x.label + '</span><span class="li-sub">' + x.sub + "</span>";
      li.addEventListener("click", () => run(x));
      list.appendChild(li);
    });
  }
  function highlight() {
    Array.from(list.children).forEach((li, i) => li.classList.toggle("sel", i === sel));
  }
  function open() {
    overlay.classList.add("show");
    render("");
    input.value = "";
    setTimeout(() => input.focus(), 0);
  }
  function close() {
    overlay.classList.remove("show");
  }
  function run(x) {
    close();
    x.act();
  }
  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      sel = Math.min(items.length - 1, sel + 1);
      highlight();
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      sel = Math.max(0, sel - 1);
      highlight();
      e.preventDefault();
    } else if (e.key === "Enter") {
      if (items[sel]) run(items[sel]);
    } else if (e.key === "Escape") {
      close();
    }
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      overlay.classList.contains("show") ? close() : open();
    }
  });
}

export { initReorder, initContextMenu, initLauncher };
