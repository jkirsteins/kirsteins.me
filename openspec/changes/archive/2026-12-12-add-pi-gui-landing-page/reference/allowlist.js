// Reference for review fix round 2 after the redesign (tasks.md group 11).
// The allowlist layout checks. Copy the constants and functions into test/pi-gui-page.test.js.
// A design-time prototype of this file passed on the built site and rejected every reviewer
// reproduction listed in tasks.md 11.1.
const { parse } = require("parse5");

const ELEMENTS = new Set(
  "html head meta title link body header nav div a main section article p h1 h2 h3 strong em span ul li img pre code footer br".split(
    " ",
  ),
);
const ATTRS = {
  html: ["lang"],
  meta: ["charset", "name", "content"],
  link: ["rel", "href"],
  body: ["data-layout"],
  a: ["href", "rel", "target"],
  img: ["src", "alt", "width", "height", "loading", "decoding"],
};
function allElements(rootNode) {
  const out = [];
  const walk = (n) => {
    for (const c of [...(n.childNodes || []), ...(n.content ? [n.content] : [])]) {
      if (c.tagName) out.push(c);
      walk(c);
    }
  };
  walk(rootNode);
  return out;
}
function pageProblems(html, sheet) {
  const problems = [];
  const els = allElements(parse(html));
  for (const el of els) {
    if (!ELEMENTS.has(el.tagName)) {
      problems.push(`element ${el.tagName}`);
      continue;
    }
    const ok = new Set(["class", "id", ...(ATTRS[el.tagName] || [])]);
    for (const a of el.attrs)
      if (!ok.has(a.name)) problems.push(`attribute ${a.name} on ${el.tagName}`);
  }
  const links = els.filter((e) => e.tagName === "link");
  const attrs = (e) => JSON.stringify(e.attrs.map((a) => [a.name, a.value]).sort());
  if (
    links.length !== 1 ||
    attrs(links[0]) !==
      JSON.stringify(
        [
          ["href", sheet],
          ["rel", "stylesheet"],
        ].sort(),
      )
  )
    problems.push(`links ${links.map(attrs).join(" ")}`);
  return problems;
}
const AT_OK = /^@media[ (]/;
function atProblems(text) {
  const p = [];
  for (let i = text.indexOf("@"); i >= 0; i = text.indexOf("@", i + 1))
    if (!AT_OK.test(text.slice(i, i + 7))) p.push(`@ at ${i}`);
  return p;
}
function cssProblems(css, kind) {
  const p = [];
  if (css.includes("\\")) p.push("backslash");
  let rest = css;
  if (kind === "site") {
    rest = css
      .split(/\r\n|\r|\n|\f/)
      .filter((line) => {
        if (!line.includes("@import")) return true;
        if (!/^@import url\("https:\/\/fonts\.googleapis\.com\/[^"]*"\);$/.test(line))
          p.push(`import line ${line}`);
        return false;
      })
      .join("\n");
  }
  p.push(...atProblems(rest));
  if (kind === "pi-gui") {
    const flat = css.toLowerCase().replace(/\s+/g, "");
    if (flat.includes("display:none") || flat.includes("visibility:hidden")) p.push("hides");
  }
  return p;
}
module.exports = { allElements, pageProblems, cssProblems };
