import { ABOUT } from "./content.js";
import { goRoute, USER, openMusic } from "./environment.js";
import {
  FS,
  splitArgs,
  resolvePath,
  node,
  shortenPath,
  children,
  pageDirectory,
  changeDirectory,
  workingDirectory,
} from "./paths.js";

function createFileCommands({ print, printRichLine, syncPrompt, siteCommands, run }) {
  function fileLines(n) {
    return (n.c || "").replace(/\n$/, "").split("\n");
  }

  function printSpecial(kind) {
    if (kind === "about") {
      ABOUT.forEach((l) => print(l));
      const frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode("more: "));
      const a = document.createElement("a");
      a.href = "#";
      a.textContent = "open about";
      a.addEventListener("click", (e) => {
        e.preventDefault();
        goRoute("~/about");
      });
      frag.appendChild(a);
      print(frag);
      return;
    }
    if (kind === "readme") {
      print(USER + "'s home directory.", "accent");
      print("try `ls`, `cd`, `projects`, `skills`, `experience`, `socials`, or `cat about.md`.");
      return;
    }
    print("welcome. this is " + USER + "'s little corner of the web.", "accent");
    print("poke around with `ls`, `cd`, `tree /etc`, `cat ~/.zshrc`.");
    print("there is no dark side to the moon, really. it's all dark.", "dim");
  }

  function catNode(p, n, name) {
    if (!n) return print("cat: " + name + ": No such file or directory", "err");
    if (n.deny) return print("cat: " + name + ": Permission denied", "err");
    if (n.d) return print("cat: " + name + ": Is a directory", "err");
    if (n.bin)
      return print(
        "cat: " + name + ": binary file (trust me, you don't want this in your terminal)",
        "dim",
      );
    if (n.ln) return print(FS[n.ln] ? fileLines(FS[n.ln]).join("\n") : "(symlink to " + n.ln + ")");
    if (n.special) return printSpecial(n.special);
    if (n.run === "socials") return siteCommands.socials();

    const lines = fileLines(n);

    const cap = 400;

    lines.slice(0, cap).forEach((line) => printRichLine(line));

    if (lines.length > cap) {
      print("... (" + (lines.length - cap) + " more lines — this file is huge)", "dim");
    }
  }
  return {
    ls(arg) {
      const parts = splitArgs(arg).filter((a) => a[0] !== "-");
      const t = parts[0] || ".";
      const plain = t.replace(/^~\//, "").replace(/\/$/, "");
      if (plain === "projects") return siteCommands.projects();
      if (plain === "skills") return siteCommands.skills();
      if (plain === "experience") return siteCommands.experience();
      if (plain === "poetry") return siteCommands.poetry();
      if (plain === "stats") return siteCommands.stats();
      if (plain === "socials") return siteCommands.socials();
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print("ls: cannot access '" + t + "': No such file or directory", "err");
      if (n.deny)
        return print(
          "ls: cannot open directory '" + shortenPath(p) + "': Permission denied",
          "err",
        );
      if (!n.d) {
        const s = document.createElement("span");
        s.textContent = shortenPath(p);
        s.style.color = n.ln ? "var(--sky)" : "var(--subtext)";
        return print(s);
      }
      const names = children(p);
      if (!names.length) return print("");
      names.forEach((name) => {
        const cp = (p === "/" ? "" : p) + "/" + name;
        const cn = FS[cp];
        const frag = document.createDocumentFragment();
        const label = name + (cn.d ? "/" : "") + (cn.ln ? " -> " + cn.ln : "");
        if (cn.go || cn.run || cn.music) {
          const a = document.createElement("a");
          a.href = "#";
          a.textContent = label;
          a.style.color = cn.d ? "var(--blue)" : "var(--lavender)";
          a.addEventListener("click", (e) => {
            e.preventDefault();
            if (cn.music) {
              print("opening ~/music ...", "ok");
              openMusic();
            } else if (cn.go) goRoute(cn.go);
            else run(cn.run);
          });
          frag.appendChild(a);
        } else {
          const span = document.createElement("span");
          span.textContent = label;
          span.style.color = cn.d
            ? "var(--blue)"
            : cn.ln
              ? "var(--sky)"
              : cn.deny
                ? "var(--red)"
                : "var(--subtext)";
          frag.appendChild(span);
        }
        print(frag);
      });
    },
    cd(arg) {
      const t = splitArgs(arg)[0] || "~";
      const plain = t.replace(/^~\//, "").replace(/\/$/, "");
      if (plain === "projects") return siteCommands.projects();
      if (plain === "skills") return siteCommands.skills();
      if (plain === "experience") return siteCommands.experience();
      if (plain === "music") {
        print("opening ~/music ...", "ok");
        return openMusic();
      }
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print("cd: no such directory: " + t, "err");
      if (n.deny) return print("cd: permission denied: " + shortenPath(p), "err");
      if (!n.d) return print("cd: not a directory: " + shortenPath(p), "err");
      if (n.music) {
        print("opening ~/music ...", "ok");
        return openMusic();
      }
      if (n.go && p !== pageDirectory) {
        print("cd " + shortenPath(p), "ok");
        return goRoute(n.go);
      }
      changeDirectory(p);
      syncPrompt();
    },
    cat(arg) {
      const parts = splitArgs(arg);
      if (!parts.length) return print("cat: missing operand", "err");
      parts.forEach((t) => {
        const p = resolvePath(t);
        catNode(p, node(p), t);
      });
    },
    head(arg) {
      const parts = splitArgs(arg);
      let count = 10;
      const ni = parts.indexOf("-n");
      if (ni >= 0) {
        count = parseInt(parts[ni + 1], 10) || 10;
        parts.splice(ni, 2);
      }
      const t = parts[0];
      if (!t) return print("head: missing operand", "err");
      const n = node(resolvePath(t));
      if (!n || n.d || !n.c) return print("head: cannot open '" + t + "'", "err");
      fileLines(n)
        .slice(0, count)
        .forEach((l) => print(l));
    },
    tail(arg) {
      const parts = splitArgs(arg);
      let count = 10;
      const ni = parts.indexOf("-n");
      if (ni >= 0) {
        count = parseInt(parts[ni + 1], 10) || 10;
        parts.splice(ni, 2);
      }
      const t = parts[0];
      if (!t) return print("tail: missing operand", "err");
      const n = node(resolvePath(t));
      if (!n || n.d || !n.c) return print("tail: cannot open '" + t + "'", "err");
      fileLines(n)
        .slice(-count)
        .forEach((l) => print(l));
    },
    wc(arg) {
      const parts = splitArgs(arg).filter((a) => a[0] !== "-");
      const t = parts[0];
      if (!t) return print("wc: missing operand", "err");
      const n = node(resolvePath(t));
      if (!n || n.d || !n.c) return print("wc: " + t + ": No such file", "err");
      const c = n.c;
      print(
        String(fileLines(n).length).padStart(5) +
          String(c.split(/\s+/).filter(Boolean).length).padStart(7) +
          String(c.length).padStart(8) +
          " " +
          t,
      );
    },
    grep(arg) {
      const parts = splitArgs(arg).filter(
        (a) => a !== "-r" && a !== "-rn" && a !== "-n" && a !== "-i",
      );
      const pat = parts[0];
      const t = parts[1] || ".";
      if (!pat) return print("usage: grep <pattern> <file|dir>", "dim");
      let re;
      try {
        re = new RegExp(pat, "i");
      } catch (e) {
        return print("grep: invalid pattern", "err");
      }
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print("grep: " + t + ": No such file or directory", "err");
      let hits = 0;
      function scanFile(fp, fn) {
        if (!fn.c) return;
        fileLines(fn).forEach((l, i) => {
          if (re.test(l) && hits < 60) {
            hits++;
            print(shortenPath(fp) + ":" + (i + 1) + ": " + l.trim());
          }
        });
      }
      if (n.d) {
        Object.keys(FS).forEach((k) => {
          if (k.indexOf(p === "/" ? "/" : p + "/") === 0 && FS[k].c) scanFile(k, FS[k]);
        });
      } else scanFile(p, n);
      if (!hits) print("(no matches)", "dim");
      else if (hits >= 60) print("... (capped at 60 matches)", "dim");
    },
    find(arg) {
      const parts = splitArgs(arg);
      let dir = ".",
        pat = null;
      const ni = parts.indexOf("-name");
      if (ni >= 0) {
        pat = parts[ni + 1];
        parts.splice(ni, 2);
      }
      if (parts[0]) dir = parts[0];
      const p = resolvePath(dir);
      const n = node(p);
      if (!n || !n.d) return print("find: '" + dir + "': No such directory", "err");
      let re = null;
      if (pat) {
        try {
          re = new RegExp(
            "^" +
              pat
                .replace(/[.+^${}()|[\]\\]/g, "\\$&")
                .replace(/\*/g, ".*")
                .replace(/\?/g, ".") +
              "$",
          );
        } catch (e) {}
      }
      let count = 0;
      print(shortenPath(p));
      Object.keys(FS)
        .sort()
        .forEach((k) => {
          if (k.indexOf(p === "/" ? "/" : p + "/") !== 0) return;
          const base = k.slice(k.lastIndexOf("/") + 1);
          if (re && !re.test(base)) return;
          if (count < 80) {
            count++;
            print(shortenPath(k) + (FS[k].d ? "/" : ""));
          }
        });
      if (count >= 80) print("... (capped at 80 results)", "dim");
    },
    tree(arg) {
      const t = splitArgs(arg)[0] || ".";
      const p = resolvePath(t);
      const n = node(p);
      if (!n || !n.d) return print("tree: " + t + ": No such directory", "err");
      if (n.deny) return print("tree: " + shortenPath(p) + ": Permission denied", "err");
      print(shortenPath(p));
      let dirs = 0,
        files = 0,
        lines = 0;
      const MAX = 120;
      function walk(dir, prefix, depth) {
        if (depth > 4 || lines > MAX) return;
        const kids = children(dir);
        kids.forEach((name, i) => {
          if (lines > MAX) return;
          lines++;
          const cp = (dir === "/" ? "" : dir) + "/" + name;
          const cn = FS[cp];
          const last = i === kids.length - 1;
          print(prefix + (last ? "└── " : "├── ") + name + (cn.d ? "/" : ""));
          if (cn.d && !cn.deny) {
            dirs++;
            walk(cp, prefix + (last ? "    " : "│   "), depth + 1);
          } else files++;
        });
      }
      walk(p, "", 1);
      if (lines > MAX) print("... (truncated)", "dim");
      print(dirs + " directories, " + files + " files", "dim");
    },
    du(arg) {
      const t = splitArgs(arg).filter((a) => a[0] !== "-")[0] || ".";
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print("du: cannot access '" + t + "'", "err");
      let total = 0;
      if (n.d)
        Object.keys(FS).forEach((k) => {
          if (k.indexOf(p === "/" ? "/" : p + "/") === 0 && FS[k].c) total += FS[k].c.length;
        });
      else total = (n.c || "").length;
      print(Math.max(1, Math.round(total / 1024)) + "K\t" + shortenPath(p));
    },
    file(arg) {
      const t = splitArgs(arg)[0];
      if (!t) return print("usage: file <path>", "dim");
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print(t + ": cannot open (No such file or directory)", "err");
      if (n.d) return print(shortenPath(p) + ": directory");
      if (n.ln) return print(shortenPath(p) + ": symbolic link to " + n.ln);
      if (n.bin)
        return print(shortenPath(p) + ": ELF 64-bit LSB pie executable, x86-64 (allegedly)");
      if (/\.nix$/.test(p)) return print(shortenPath(p) + ": Nix language source, ASCII text");
      if (/\.(md|txt|conf|lock|json)$/.test(p) || n.c)
        return print(shortenPath(p) + ": ASCII text");
      return print(shortenPath(p) + ": data");
    },
    stat(arg) {
      const t = splitArgs(arg)[0];
      if (!t) return print("usage: stat <path>", "dim");
      const p = resolvePath(t);
      const n = node(p);
      if (!n) return print("stat: cannot statx '" + t + "': No such file or directory", "err");
      print("  File: " + shortenPath(p) + (n.ln ? " -> " + n.ln : ""));
      print(
        "  Size: " +
          ((n.c || "").length || 4096) +
          "\t" +
          (n.d ? "directory" : n.ln ? "symbolic link" : "regular file"),
      );
      print(
        "Access: (" +
          (n.deny ? "0700/drwx------" : n.d ? "0755/drwxr-xr-x" : "0644/-rw-r--r--") +
          ")  Uid: (1000/TaHooR)   Gid: (100/users)",
      );
      print("Modify: 2026-06-25 13:41:00.000000000 +0530");
    },
    realpath(arg) {
      const t = splitArgs(arg)[0] || ".";
      print(resolvePath(t));
    },
    pwd() {
      print(workingDirectory);
    },
  };
}

export { createFileCommands };
