import {
  shortenPath,
  workingDirectory,
  resolvePath,
  node,
  children,
  FS,
} from "./terminal/paths.js";
import { createOutput } from "./terminal/output.js";
import { createSiteCommands } from "./terminal/site-commands.js";
import { createFileCommands } from "./terminal/file-commands.js";
import { createSystemCommands } from "./terminal/system-commands.js";
import { TEASE } from "./terminal/content.js";
import { startClock } from "./terminal/clock.js";

const COMMANDS = [
  "help",
  "ls",
  "cd",
  "cat",
  "less",
  "bat",
  "head",
  "tail",
  "wc",
  "grep",
  "find",
  "tree",
  "du",
  "file",
  "stat",
  "realpath",
  "open",
  "xdg-open",
  "projects",
  "skills",
  "experience",
  "poetry",
  "stats",
  "socials",
  "pwd",
  "clear",
  "whoami",
  "echo",
  "date",
  "neofetch",
  "hyfetch",
  "fastfetch",
  "uname",
  "hostname",
  "uptime",
  "id",
  "free",
  "df",
  "ps",
  "lscpu",
  "lsblk",
  "ip",
  "env",
  "which",
  "history",
  "cal",
  "cowsay",
  "fortune",
  "man",
  "ping",
  "su",
  "adb",
  "pacman",
  "gcc",
  "g++",
  "make",
  "cmake",
  "gdb",
];

function initShell() {
  const form = document.querySelector(".cmd");
  if (!form) return;
  const input = form.querySelector(".cmd-input");
  const output = form.querySelector(".cmd-output");
  const pathSpan = form.querySelector(".cmd-line .p-path");
  const scroller = form.closest(".term-body") || form.parentElement;

  function syncPrompt() {
    if (pathSpan) pathSpan.textContent = shortenPath(workingDirectory);
  }
  syncPrompt();

  const history = [];
  let hIndex = -1;

  const { scrollBottom, print, printRichLine, printRows, printLink, echoCmd } = createOutput(
    output,
    scroller,
  );
  const siteCommands = createSiteCommands({ print, printRows, printLink });

  const commands = {
    ...siteCommands,
    ...createFileCommands({ print, printRichLine, syncPrompt, siteCommands, run }),
    ...createSystemCommands({ print, scrollBottom, commandNames: COMMANDS }),
    help() {
      print("commands:", "accent");
      print("  ls · cd · cat · tree · head · tail · grep · find · wc · du · file · stat");
      print("  pwd · open <name> · xdg-open <file> · projects · skills");
      print("  experience · poetry · stats · socials");
      print("  neofetch · whoami · uptime · uname · hostname · id · free · df · ps");
      print("  lscpu · lsblk · ip · env · which · date · cal · history · ping <host>");
      print("  pacman · sudo · cowsay · fortune · adb · curl · ssh");
      print("the whole filesystem is walkable — try `cd /etc` or `tree /`.", "dim");
      print("tip: ctrl+space opens a launcher; right-click the desktop for a menu.", "dim");
    },
    clear() {
      output.innerHTML = "";
    },
    history() {
      history.forEach((h, i) => print(String(i + 1).padStart(4) + "  " + h));
    },
  };

  commands.hyfetch = commands.neofetch;
  commands.fastfetch = commands.neofetch;
  commands.ifconfig = commands.ip;
  commands.less = commands.cat;
  commands.more = commands.cat;
  commands.bat = commands.cat;
  commands.readlink = commands.realpath;

  function run(raw) {
    const trimmed = raw.trim();
    echoCmd(raw);
    if (trimmed) {
      const [cmd, ...rest] = trimmed.split(/\s+/);
      const name = cmd.toLowerCase();
      const arg = rest.join(" ");
      if (name === "sudo") {
        const sub = (rest[0] || "").toLowerCase();
        if (sub && commands[sub]) {
          print("[sudo] password for TaHooR: ", "dim");
          commands[sub](rest.slice(1).join(" "));
        } else {
          print("shine on, you crazy diamond", "accent");
          print("(nice try — there is no dark side of the moon, really)", "dim");
        }
      } else if (commands[name]) commands[name](arg);
      else if (TEASE[name]) print(TEASE[name], "dim");
      else print("command not found: " + cmd + " — type 'help'", "err");
    }
    scrollBottom();
  }

  function complete() {
    const val = input.value;
    const parts = val.split(/\s+/);
    let pool, token, prefixLen;
    if (parts.length <= 1) {
      pool = COMMANDS;
      token = parts[0] || "";
      prefixLen = 0;
    } else {
      token = parts[parts.length - 1];
      prefixLen = val.length - token.length;
      const slash = token.lastIndexOf("/");
      if (slash >= 0) {
        const dirPart = token.slice(0, slash + 1);
        const base = token.slice(slash + 1);
        const dp = resolvePath(dirPart);
        const dn = node(dp);
        if (dn && dn.d && !dn.deny) {
          pool = children(dp)
            .filter((n) => n.indexOf(base) === 0)
            .map((n) => dirPart + n + (FS[(dp === "/" ? "" : dp) + "/" + n].d ? "/" : ""));
          const matches = pool;
          if (matches.length === 1) input.value = val.slice(0, prefixLen) + matches[0];
          else if (matches.length > 1)
            print(
              matches.map((m) => m.slice(m.lastIndexOf("/", m.length - 2) + 1)).join("   "),
              "dim",
            );
          return;
        }
        pool = [];
      } else {
        pool = children(workingDirectory)
          .map(
            (n) =>
              n + (FS[(workingDirectory === "/" ? "" : workingDirectory) + "/" + n].d ? "/" : ""),
          )
          .concat(["..", "~", "/etc"]);
      }
    }
    const matches = pool.filter((c) => c.indexOf(token) === 0);
    if (matches.length === 1)
      input.value =
        val.slice(0, prefixLen) + matches[0] + (matches[0].slice(-1) === "/" ? "" : " ");
    else if (matches.length > 1) print(matches.join("   "), "dim");
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const v = input.value;
      if (v.trim()) {
        history.push(v);
        hIndex = history.length;
      }
      input.value = "";
      run(v);
    } else if (e.key === "ArrowUp") {
      if (history.length) {
        hIndex = Math.max(0, hIndex - 1);
        input.value = history[hIndex] || "";
        e.preventDefault();
      }
    } else if (e.key === "ArrowDown") {
      if (history.length) {
        hIndex = Math.min(history.length, hIndex + 1);
        input.value = history[hIndex] || "";
        e.preventDefault();
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      output.innerHTML = "";
    }
  });

  form.addEventListener("click", (e) => {
    if (e.target.tagName !== "A") input.focus();
  });
}
document.addEventListener("DOMContentLoaded", () => {
  startClock();
  initShell();
  try {
    console.log("%cshine on, you crazy diamond", "color:#cba6f7;font:700 14px monospace");
  } catch (_) {}
});
