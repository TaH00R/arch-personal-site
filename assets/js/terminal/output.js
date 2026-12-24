import { promptLocation } from "./environment.js";
import { shortenPath, workingDirectory } from "./paths.js";

function createOutput(output, scroller) {
  function scrollBottom() {
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }

  function print(text, cls) {
    const line = document.createElement("div");
    line.className = "line" + (cls ? " " + cls : "");
    if (text instanceof Node) line.appendChild(text);
    else line.textContent = text;
    output.appendChild(line);
    return line;
  }

  function printRichLine(text, cls) {
    const line = document.createElement("div");
    line.className = "line" + (cls ? " " + cls : "");
    const value = String(text ?? "");
    const urlRe = /https?:\/\/[^\s<]+/g;
    let last = 0;
    let match;

    while ((match = urlRe.exec(value))) {
      if (match.index > last) {
        line.appendChild(document.createTextNode(value.slice(last, match.index)));
      }

      const rawUrl = match[0];
      const cleanUrl = rawUrl.replace(/[),.;!?]+$/, "");
      const a = document.createElement("a");
      a.href = cleanUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = cleanUrl;
      line.appendChild(a);

      if (rawUrl.length > cleanUrl.length) {
        line.appendChild(document.createTextNode(rawUrl.slice(cleanUrl.length)));
      }
      last = match.index + rawUrl.length;
    }

    if (last < value.length) {
      line.appendChild(document.createTextNode(value.slice(last)));
    }

    output.appendChild(line);
    return line;
  }

  function printRows(rows) {
    rows.forEach((item) => {
      const title = item.name ?? item[0];
      const sub = item.description ?? item[1];
      const url = item.url ?? item[2];

      if (url) {
        const frag = document.createDocumentFragment();

        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = title;

        frag.appendChild(a);
        if (item.note) frag.append("  (" + item.note + ")");
        print(frag, "rtitle");
      } else {
        print(title + (item.note ? "  (" + item.note + ")" : ""), "rtitle");
      }

      const details = [sub, item.metrics, item.tech?.join(" · ")];
      [item.live, item.video].forEach((link) => link && details.push(link.label + ": " + link.url));
      (item.points || []).forEach((point) => {
        const links = (point.links || []).map((link) => " " + link.url).join("");
        details.push("- " + point.text + links);
      });
      printRichLine(details.filter(Boolean).join("\n"), "rsub");
    });
  }

  function printLink(label, href) {
    const frag = document.createDocumentFragment();
    frag.appendChild(document.createTextNode(label.padEnd(14, " ")));
    const a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = href;
    frag.appendChild(a);
    print(frag);
  }

  function echoCmd(raw) {
    const line = document.createElement("div");
    line.className = "line echo";
    line.innerHTML =
      '<span class="p-loc">' +
      promptLocation() +
      "</span> " +
      '<span class="p-path">' +
      shortenPath(workingDirectory) +
      "</span> " +
      '<span class="p-sym">$</span> ';
    line.appendChild(document.createTextNode(raw));
    output.appendChild(line);
  }
  return { scrollBottom, print, printRichLine, printRows, printLink, echoCmd };
}

export { createOutput };
