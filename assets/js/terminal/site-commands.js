import { goRoute, openMusic, BLOGS, HOMEP, DATA } from "./environment.js";
import { resolvePath, node } from "./paths.js";
import { PROJECTS, SKILLS, EXPERIENCE, SOCIALS } from "./content.js";

function createSiteCommands({ print, printRows, printLink }) {
  return {
    open(arg) {
      if (!arg) return print("open: missing operand", "err");
      if (arg === "about.md" || arg === "about") return goRoute("~/about");
      if (arg === "poetry" || arg === "poetry/") {
        return goRoute("~/poetry");
      }
      if (arg === "music" || arg === "music/") {
        print("opening ~/music ...", "ok");
        return openMusic();
      }
      let p = resolvePath(arg);
      let n = node(p);
      if (!n && BLOGS[arg.replace(/\/$/, "")]) {
        p = HOMEP + "/blog/" + arg.replace(/\/$/, "");
        n = node(p);
      }
      if (n && n.go) return goRoute(n.go);
      if (n && n.music) {
        print("opening ~/music ...", "ok");
        return openMusic();
      }
      print("open: cannot open '" + arg + "': No such file", "err");
    },
    "xdg-open"(arg) {
      if (!arg) return print("usage: xdg-open <file>", "dim");
      if (window.tahoorOpen && window.tahoorOpen(arg)) {
        print("opening " + arg + " ...", "ok");
        return;
      }
      if (arg === "about.md") return goRoute("~/about");
      print("xdg-open: no application registered for '" + arg + "'", "err");
    },
    projects() {
      printRows(PROJECTS);
    },
    skills() {
      printRows(SKILLS);
    },
    experience() {
      printRows(EXPERIENCE);
    },
    socials() {
      SOCIALS.forEach((s) => printLink(s.name, s.url));
    },
    poetry() {
      const poems = DATA.poetry || [];

      if (!poems.length) {
        return print("poetry: no poems added yet. edit assets/data/poetry.js", "dim");
      }

      poems.forEach((p) => {
        const a = document.createElement("a");

        a.href = "#";
        a.textContent = (p.title || p.file || "untitled") + (p.date ? " · " + p.date : "");

        a.addEventListener("click", (e) => {
          e.preventDefault();

          const id = (p.file || "untitled.md").replace(/\.md$/i, "");

          window.location.href =
            (document.body.dataset.root || "") + "poetry/#" + encodeURIComponent(id);
        });

        print(a);
      });

      print("");

      const open = document.createElement("a");
      open.href = "#";
      open.textContent = "→ open poetry";
      open.addEventListener("click", (e) => {
        e.preventDefault();
        goRoute("~/poetry");
      });

      print(open, "accent");
    },
    stats() {
      const stats = DATA.stats || {};
      ["steam", "spotify", "github"].forEach((name) => {
        const s = stats[name];
        if (!s) return;
        print(name + ": " + (s.enabled ? "configured" : "not configured"));
      });
    },
  };
}

export { createSiteCommands };
