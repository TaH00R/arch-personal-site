import { DATA } from "./environment.js";

const PROJECTS = DATA.projects || [];
const SKILLS = DATA.skills || [];
const EXPERIENCE = DATA.experience || [];
const SOCIALS = DATA.socials || [];
const ABOUT = (DATA.about && DATA.about.short) || [];
const FORTUNES = DATA.fortunes || [];
const TEASE = {
  mkdir: "mkdir: cannot create directory: Read-only file system (it's a website)",
  rmdir: "rmdir: can't do that here, sorry :(",
  rm: "rm: nice try. everything here stays put :(",
  touch: "touch: read-only filesystem, sorry :(",
  mv: "mv: can't move things around here, sorry :(",
  cp: "cp: can't do that here, sorry :(",
  chmod: "chmod: not your box to chmod, sorry :(",
  chown: "chown: it's all mine :(",
  ln: "ln: symlinks are a privilege you don't have here :(",
  dd: "dd: absolutely not.",
  mount: "mount: only root can do that, and you are not root :(",
  umount: "umount: nothing mounted here",
  vim: "vim: no editor here — try `cat` instead",
  nvim: "nvim: no editor here — try `cat` instead",
  nano: "nano: no editor here — try `cat` instead",
  emacs: "emacs: a great os, still looking for a decent website though",
  ssh: "ssh: connect to host: Connection refused (this is a browser)",
  scp: "scp: nowhere to copy to, sorry :(",
  curl: "curl: (7) couldn't connect — go touch grass instead",
  wget: "wget: nothing to fetch here but hyfetch",
  git: "git: not a git repository (but the source is on github)",
  make: "make: *** No rule to make target. this isn't your build server :(",
  gcc: "gcc: no input files (and no compiler down here)",
  apt: "apt: this is Arch Linux. we don't do that here.",
  nix: "nix: this is Arch Linux. pacman exists for a reason.",
  "apt-get": "apt-get: this is Arch Linux. we don't do that here.",
  pacman: "pacman: finally, a command that belongs here.",
  yay: "yay: AUR helper not installed here.",
  dnf: "dnf: this is Arch Linux. we don't do that here.",
  emerge: "emerge: compiling... just kidding. this is Arch.",
  reboot: "reboot: you can just refresh the page :)",
  poweroff: "poweroff: please don't",
  shutdown: "shutdown: please don't",
  halt: "halt: please don't",
  kill: "kill: (1) Operation not permitted",
  killall: "killall: no mercy, and no processes either",
  systemctl: "systemctl: Failed to connect to bus (there is no bus)",
  service: "service: no services here",
  journalctl: "journalctl: -- No entries -- (the journal is shy)",
  crontab: "crontab: no time for cron",
  passwd: "passwd: you shall not pass(wd)",
  useradd: "useradd: this is a one-man machine",
  mkfs: "mkfs: i will pretend i didn't see that",
  fdisk: "fdisk: step away from the partition table",
  yes: "yes: y y y y y ... (imagine this, forever)",
  cmatrix: "cmatrix: the matrix has you — but not today",
  htop: "htop: everything is running fine, trust me",
  top: "top: all nominal. go outside.",
  strace: "strace: nothing to trace but my thoughts",
  sl: "sl: choo choo... but not today",
  sudo: "we don't serve root here.",
};
const LOGCAT = [
  ["dim", "--------- beginning of main"],
  [
    "info",
    "01-07 01:32:07.104  1337  1337 I ActivityManager: Start proc 4821:com.TaHooR.breathe/u0a221 for activity",
  ],
  [
    "dim",
    "01-07 01:32:07.221  4821  4821 D AndroidRuntime: >>>>>> START com.android.internal.os.ZygoteInit",
  ],
  ["info", "01-07 01:32:07.336  4821  4821 I zygote64: Late-enabling -Xcheck:jni"],
  ["dim", "01-07 01:32:07.512  4821  4838 D BreatheApp: fetching AQI for grid 32.7266,74.8570"],
  [
    "info",
    "01-07 01:32:07.744  1201  1288 I ConnectivityService: NetworkAgentInfo [WIFI () - 121] validation passed",
  ],
  [
    "dim",
    "01-07 01:32:07.901  4821  4838 D OkHttp: --> GET https://api.breathe.jk/v1/aqi?lat=32.72&lon=74.85",
  ],
  ["info", "01-07 01:32:08.233  4821  4838 I OkHttp: <-- 200 OK (331ms)"],
  [
    "warn",
    "01-07 01:32:08.410  4821  4821 W BreatheApp: sensor tile stale (last update 42m ago), falling back to satellite",
  ],
  ["dim", "01-07 01:32:08.588  1337  1502 D SurfaceFlinger: duplicate frame, dropping"],
  [
    "info",
    "01-07 01:32:08.720  4821  4821 I Choreographer: Skipped 31 frames! The application may be doing too much work on its main thread.",
  ],
  ["dim", "01-07 01:32:08.900  4821  4838 D Glide: loading marker icons into RecyclerView"],
  [
    "error",
    "01-07 01:32:09.140  4821  4838 E OkHttp: <-- HTTP FAILED: java.net.SocketTimeoutException: timeout",
  ],
  ["warn", "01-07 01:32:09.155  4821  4838 W BreatheApp: retrying request (1/3)"],
  ["info", "01-07 01:32:09.602  4821  4838 I OkHttp: <-- 200 OK (447ms)"],
  ["dim", "01-07 01:32:09.780  1201  1201 D WifiService: acquireWifiLockLocked: WifiLock{...}"],
  [
    "info",
    "01-07 01:32:10.011  1337  1360 I ActivityManager: Displayed com.TaHooR.breathe/.MainActivity: +2s913ms",
  ],
  ["dim", "01-07 01:32:10.240  4821  4821 D BreatheApp: AQI = 168 (unhealthy) — updating widget"],
  [
    "warn",
    "01-07 01:32:10.455  1088  1120 W SELinux: avc: denied { read } for scontext=u:r:untrusted_app",
  ],
  ["dim", "01-07 01:32:10.700  4821  4890 D dalvikvm: GC_FOR_ALLOC freed 2048K, 14% free"],
  [
    "info",
    "01-07 01:32:11.020  4821  4821 I BreatheApp: notification posted: 'air quality is unhealthy'",
  ],
  ["dim", "01-07 01:32:11.288  1337  1337 D PowerManagerService: lightsleep -> awake"],
  [
    "error",
    "01-07 01:32:11.503  2044  2044 E AudioFlinger: not enough memory for output buffer size=61440",
  ],
  ["dim", "01-07 01:32:11.744  4821  4838 D BreatheApp: cached response for 15 min"],
  ["info", "01-07 01:32:12.100  1337  1502 I SurfaceFlinger: EventThread: 60.000 Hz"],
  ["dim", "01-07 01:32:12.360  4821  4821 D BreatheApp: idle — releasing wakelock"],
  ["dim", "^C"],
];

export { TEASE, ABOUT, PROJECTS, SKILLS, EXPERIENCE, SOCIALS, FORTUNES, LOGCAT };
