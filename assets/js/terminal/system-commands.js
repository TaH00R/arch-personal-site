import {
  USER,
  KERNEL,
  HOST,
  ARCHITECTURE,
  USERNAME,
  SHELL,
  DESKTOP,
  TERMINAL,
  CPU,
  HOMEP,
  EDITOR,
  SITE,
  promptLocation,
  COMPOSITOR,
  goRoute,
} from "./environment.js";
import { splitArgs, FS } from "./paths.js";
import { FORTUNES, LOGCAT } from "./content.js";

function createSystemCommands({ print, scrollBottom, commandNames }) {
  let streaming = false;

  function stream(lines, delay) {
    streaming = true;
    let i = 0;
    const t = setInterval(() => {
      if (i >= lines.length) {
        clearInterval(t);
        streaming = false;
        return;
      }
      const [cls, txt] = lines[i++];
      print(txt, cls === "error" ? "err" : cls);
      scrollBottom();
    }, delay);
  }
  return {
    whoami() {
      print(USER);
    },
    echo(arg) {
      print(arg || "");
    },
    date() {
      print(new Date().toString());
    },
    uname(arg) {
      if ((arg || "").includes("a")) {
        const [system, ...version] = KERNEL.split(" ");
        print(
          `${system} ${HOST} ${version.join(" ")} #1 SMP PREEMPT_DYNAMIC ${ARCHITECTURE} GNU/Linux`,
        );
      } else {
        print("Linux");
      }
    },
    hostname() {
      print(HOST);
    },
    uptime() {
      print(" 21:31:07 up  3:14,  1 user,  load average: 0.42, 0.37, 0.29");
    },
    id() {
      print(`uid=1000(${USERNAME}) gid=100(users) groups=100(users),1(wheel),26(video),27(audio)`);
    },
    free() {
      print("               total        used        free      shared  buff/cache   available");
      print("Mem:        16252928     9011204     2143908      612044     5113816     6715308");
      print("Swap:        8388604      262144     8126460");
    },
    df() {
      print("Filesystem      Size  Used Avail Use% Mounted on");
      print("/dev/nvme0n1p2  476G  309G  167G  65% /");
      print("/dev/nvme0n1p1  512M   96M  416M  19% /boot");
      print("/dev/sdb1       1.8T  1.2T  600G  67% /mnt/external");
      print("tmpfs           7.8G   84M  7.7G   2% /run");
    },
    ps() {
      print("  PID TTY          TIME CMD");
      print(` 1337 pts/0    00:00:00 ${SHELL}`);
      print(` 2048 pts/0    00:00:05 ${DESKTOP}`);
      print(" 2051 pts/0    00:00:02 waybar");
      print(` 4096 pts/0    00:00:00 ${TERMINAL.toLowerCase()}`);
      print(" 8080 pts/0    00:00:00 ps");
    },
    lscpu() {
      print("Architecture:            " + ARCHITECTURE);
      print("CPU(s):                  12");
      print("Model name:              " + CPU);
      print("CPU max MHz:             4500.0000");
      print("Caches:                  L1 544 KiB, L2 5 MiB, L3 12 MiB");
    },
    lsblk() {
      print("NAME        SIZE TYPE MOUNTPOINTS");
      print("sdb         1.8T disk /mnt/external");
      print("nvme0n1     477G disk");
      print("├─nvme0n1p1 512M part /boot");
      print("└─nvme0n1p2 476G part /");
    },
    ip() {
      print("1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536");
      print("    inet 127.0.0.1/8 scope host lo");
      print("2: wlan0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500");
      print("    inet 192.168.1.42/24 scope global dynamic wlan0");
      print("3: tailscale0: <POINTOPOINT,MULTICAST,NOARP,UP> mtu 1280");
      print("    inet 100.64.0.42/32 scope global tailscale0");
    },
    env() {
      print("SHELL=" + (SHELL.startsWith("/") ? SHELL : "/bin/" + SHELL));
      print("USER=" + USERNAME);
      print("HOME=" + HOMEP);
      print("EDITOR=" + EDITOR);
      print("DE=" + DESKTOP);
      print("TERM=" + TERMINAL.toLowerCase());
      print("XDG_CURRENT_DESKTOP=" + DESKTOP);
      print("WAYLAND_DISPLAY=wayland-1");
      print("PATH=/usr/local/bin:/usr/bin:" + HOMEP + "/.local/bin");
    },
    pacman(arg) {
      const parts = splitArgs(arg);
      const sub = parts[0] || "-Q";
      if (sub === "-S" || sub === "-Syu") {
        print(":: Synchronizing package databases...", "dim");
        print(":: Starting full system upgrade...", "accent");
        print("there is no package manager here, but the vibes are immaculate.", "ok");
        return;
      }
      if (sub === "-Q" || sub === "-Qs") {
        [
          "base",
          "base-devel",
          "linux",
          "linux-firmware",
          "hyprland",
          "waybar",
          "alacritty",
          "neovim",
          "git",
          "python",
          "nodejs",
          "jdk17-openjdk",
          "go",
          "docker",
        ].forEach((name) => print(name, "accent"));
        return;
      }
      if (sub === "-R" || sub === "-Rns") {
        print(":: removing packages... nice try. this filesystem is read-only.", "dim");
        return;
      }
      print("pacman: try `pacman -Syu` or `pacman -Q`", "dim");
    },
    which(arg) {
      if (!arg) return print("usage: which <command>", "dim");
      if (FS["/usr/bin/" + arg] || commandNames.includes(arg)) {
        print("/usr/bin/" + arg);
      } else {
        print("which: no " + arg + " in (/usr/local/bin:/usr/bin:" + HOMEP + "/.local/bin)", "err");
      }
    },
    cal() {
      const now = new Date();
      const y = now.getFullYear(),
        m = now.getMonth();
      const names = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];
      const first = new Date(y, m, 1).getDay();
      const days = new Date(y, m + 1, 0).getDate();
      const title = names[m] + " " + y;
      print(" ".repeat(Math.max(0, Math.floor((20 - title.length) / 2))) + title);
      print("Su Mo Tu We Th Fr Sa");
      let row = "   ".repeat(first);
      for (let d = 1; d <= days; d++) {
        row += String(d).padStart(2) + " ";
        if ((first + d) % 7 === 0) {
          print(row.replace(/\s+$/, ""));
          row = "";
        }
      }
      if (row.trim()) print(row.replace(/\s+$/, ""));
    },
    cowsay(arg) {
      const txt = arg || "moo";
      print(" " + "_".repeat(txt.length + 2));
      print("< " + txt + " >");
      print(" " + "-".repeat(txt.length + 2));
      print("        \\   ^__^");
      print("         \\  (oo)\\_______");
      print("            (__)\\       )\\/\\");
      print("                ||----w |");
      print("                ||     ||");
    },
    fortune() {
      if (FORTUNES.length) print(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]);
    },
    man(arg) {
      print("No manual entry for " + (arg || "that") + " — try 'help' instead.", "dim");
    },
    su() {
      print("Password: ", "dim");
      print("su: Authentication failure", "err");
    },
    ping(arg) {
      if (streaming) return;
      const host = arg ? arg.split(/\s+/)[0] : "archlinux.org";
      print("PING " + host + " (151.101.65.140) 56(84) bytes of data.");
      const lines = [];
      for (let i = 1; i <= 4; i++)
        lines.push([
          "",
          "64 bytes from " +
            host +
            ": icmp_seq=" +
            i +
            " ttl=55 time=" +
            (11 + Math.random() * 8).toFixed(1) +
            " ms",
        ]);
      lines.push(["dim", "--- " + host + " ping statistics ---"]);
      lines.push(["dim", "4 packets transmitted, 4 received, 0% packet loss, time 3004ms"]);
      stream(lines, 380);
    },
    adb(arg) {
      const sub = (arg || "").trim();
      if (sub === "devices") {
        print("List of devices attached");
        print("R58N12ABCDEF       device");
        return;
      }
      if (sub === "logcat" || sub.indexOf("logcat") === 0) {
        if (streaming) return;
        stream(LOGCAT, 90);
        return;
      }
      if (!sub) {
        print("Android Debug Bridge version 1.0.41");
        print("usage: adb [devices|logcat|shell|install|...]", "dim");
        return;
      }
      print("adb: unknown command '" + sub + "'", "err");
    },
    shine() {
      print("shine on, you crazy diamond", "accent");
    },
    neofetch() {
      const focus = Array.isArray(SITE.focus) ? SITE.focus.join(" · ") : "";

      print((SITE.os || "Arch Linux") + " " + ARCHITECTURE + " · " + promptLocation(), "accent");

      print(
        "shell: " +
          SHELL +
          " · wm: " +
          DESKTOP +
          " · compositor: " +
          COMPOSITOR +
          " · terminal: " +
          TERMINAL,
      );

      print("focus: " + focus);

      const frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode("the full splash lives on "));

      const a = document.createElement("a");
      a.href = "#";
      a.textContent = "~ (home)";
      a.addEventListener("click", (e) => {
        e.preventDefault();
        goRoute("~");
      });

      frag.appendChild(a);
      print(frag);
    },
  };
}

export { createSystemCommands };
