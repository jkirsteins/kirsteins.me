// Reference for review fix round 1 after the redesign (tasks.md group 10).
// Copy this file verbatim to scripts/css-imports.js.
// The @import URLs of a stylesheet, read with the CSS Syntax Level 3 tokenizer rules
// for comments, strings, escapes, at-keywords and url() tokens. Strings and comments
// are skipped, so text that only looks like an @import is not reported.
function cssImports(css) {
  const s = css;
  const n = s.length;
  let i = 0;
  const out = [];
  const isHex = (c) => /[0-9a-fA-F]/.test(c);
  const isWs = (c) => c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f";
  const isNameChar = (c) =>
    /[A-Za-z0-9_\-]/.test(c) || (c !== undefined && c.charCodeAt(0) >= 0x80);
  const validEscape = (j) => s[j] === "\\" && j + 1 < n && s[j + 1] !== "\n";
  function readEscape() {
    // i points after the backslash
    if (isHex(s[i])) {
      let h = "";
      while (h.length < 6 && i < n && isHex(s[i])) h += s[i++];
      if (isWs(s[i])) i++;
      const cp = parseInt(h, 16);
      return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)
        ? "\ufffd"
        : String.fromCodePoint(cp);
    }
    if (i >= n) return "\ufffd";
    return s[i++];
  }
  function readName() {
    let name = "";
    for (;;) {
      if (isNameChar(s[i])) name += s[i++];
      else if (validEscape(i)) {
        i++;
        name += readEscape();
      } else return name;
    }
  }
  function readString(q) {
    i++;
    let v = "";
    while (i < n) {
      const c = s[i];
      if (c === q) {
        i++;
        return v;
      }
      if (c === "\n") return null; // bad string
      if (c === "\\") {
        if (i + 1 >= n) {
          i++;
          continue;
        }
        if (s[i + 1] === "\n") {
          i += 2;
          continue;
        }
        i++;
        v += readEscape();
        continue;
      }
      v += c;
      i++;
    }
    return v;
  }
  function skipWsAndComments() {
    for (;;) {
      if (isWs(s[i])) {
        i++;
        continue;
      }
      if (s[i] === "/" && s[i + 1] === "*") {
        const e = s.indexOf("*/", i + 2);
        i = e < 0 ? n : e + 2;
        continue;
      }
      return;
    }
  }
  function readUrlArg() {
    // i points after "url("
    while (isWs(s[i])) i++;
    if (s[i] === '"' || s[i] === "'") return readString(s[i]);
    let v = "";
    while (i < n) {
      const c = s[i];
      if (c === ")") {
        i++;
        return v;
      }
      if (isWs(c)) {
        while (isWs(s[i])) i++;
        if (s[i] === ")") {
          i++;
          return v;
        }
        return null;
      }
      if (c === "\\") {
        if (validEscape(i)) {
          i++;
          v += readEscape();
          continue;
        }
        return null;
      }
      if (c === '"' || c === "'" || c === "(") return null;
      v += c;
      i++;
    }
    return v;
  }
  while (i < n) {
    const c = s[i];
    if (c === "/" && s[i + 1] === "*") {
      const e = s.indexOf("*/", i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      readString(c);
      continue;
    }
    if (c === "@" && (isNameChar(s[i + 1]) || validEscape(i + 1))) {
      i++;
      const name = readName();
      if (name.toLowerCase() !== "import") continue;
      skipWsAndComments();
      let href = null;
      if (s[i] === '"' || s[i] === "'") href = readString(s[i]);
      else {
        const save = i;
        const fn = readName();
        if (fn.toLowerCase() === "url" && s[i] === "(") {
          i++;
          href = readUrlArg();
        } else i = save;
      }
      if (href !== null && href !== "") out.push(href);
      continue;
    }
    i++;
  }
  return out;
}
module.exports = { cssImports };
