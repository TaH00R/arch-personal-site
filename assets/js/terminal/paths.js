import { HOMEP, body } from "./environment.js";

function expand(p) {
  if (!p) return HOMEP;
  if (p === "~") return HOMEP;
  if (p.indexOf("~/") === 0) return HOMEP + p.slice(1);
  return p;
}
function shortenPath(p) {
  if (p === HOMEP) return "~";
  if (p.indexOf(HOMEP + "/") === 0) return "~" + p.slice(HOMEP.length);
  return p;
}
let workingDirectory = expand(body.dataset.cwd || "~");
const pageDirectory = expand(body.dataset.cwd || "~");
const FS = window.TAHOOR_FS || {};
function resolvePath(arg) {
  let p = expand(arg);
  if (p[0] !== "/") p = (workingDirectory === "/" ? "" : workingDirectory) + "/" + p;
  const out = [];
  p.split("/").forEach((seg) => {
    if (!seg || seg === ".") return;
    if (seg === "..") out.pop();
    else out.push(seg);
  });
  return "/" + out.join("/");
}
function node(p) {
  return FS[p === "" ? "/" : p];
}
function children(p) {
  const prefix = p === "/" ? "/" : p + "/";
  const names = [];
  Object.keys(FS).forEach((k) => {
    if (k === "/" || k.indexOf(prefix) !== 0) return;
    const rest = k.slice(prefix.length);
    if (rest && rest.indexOf("/") < 0) names.push(rest);
  });
  return names.sort((a, b) => {
    const da = FS[prefix + a].d ? 0 : 1;
    const db = FS[prefix + b].d ? 0 : 1;
    return da - db || a.localeCompare(b);
  });
}

function splitArgs(arg) {
  return (arg || "").trim().split(/\s+/).filter(Boolean);
}

function changeDirectory(path) {
  workingDirectory = path;
}

export {
  shortenPath,
  workingDirectory,
  resolvePath,
  node,
  children,
  FS,
  splitArgs,
  pageDirectory,
  changeDirectory,
};
