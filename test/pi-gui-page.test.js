const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { parse } = require("parse5");
const { webpSize } = require("../scripts/webp-size.js");

const root = path.resolve(__dirname, "..");
const siteDir = path.join(root, "_site");
const piGui = JSON.parse(fs.readFileSync(path.join(root, "src/_data/piGui.json"), "utf8"));

const SECTIONS = ["content", "layout", "images", "unlisted"];
const PLAYBOOK = "https://claude.com/resources/articles/the-ai-native-sdlc-playbook";
const OUTLINE = [
  ["Code Is No Longer the Bottleneck", []],
  [
    "An AI-Native SDLC, Built In",
    [
      "Start Every Task as a Spec or a Plan",
      "Questions Arrive as Cards",
      "You Approve the Contract",
    ],
  ],
  [
    "Whole Epics, Run as Workflows",
    [
      "One Approval Starts the Epic",
      "A Board Shows Every Subtask",
      "Each Subtask Gets Its Own Lead",
    ],
  ],
  ["The Playbook, Stage by Stage", ["Plan", "Design", "Build", "Test", "Deploy", "Maintain"]],
  [
    "Also in the Fork",
    ["Each Role Runs on Its Own Model", "The Backlog Lives in the App", "MCP Servers Come Bundled"],
  ],
  ["Built on pi-gui and pi", []],
  ["Try It", []],
];
const SECTION_IDS = {
  "An AI-Native SDLC, Built In": "sdlc",
  "Whole Epics, Run as Workflows": "workflows",
};
// Each feature image and the heading it belongs under.
const PLACEMENT = [
  ["task-kind.webp", "Start Every Task as a Spec or a Plan"],
  ["question-card.webp", "Questions Arrive as Cards"],
  ["design-approval.webp", "You Approve the Contract"],
  ["workflow-plan.webp", "One Approval Starts the Epic"],
  ["workflow-board.webp", "A Board Shows Every Subtask"],
  ["workflow-leads.webp", "Each Subtask Gets Its Own Lead"],
  ["backlog.webp", "The Backlog Lives in the App"],
  ["mcp-servers.webp", "MCP Servers Come Bundled"],
];
const IMAGES = ["hero.webp", ...PLACEMENT.map(([file]) => file)];

const arg = process.argv[2];
if (arg !== undefined && !SECTIONS.includes(arg)) {
  console.error(`Unknown section "${arg}". Use one of: ${SECTIONS.join(", ")}.`);
  process.exit(1);
}

fs.rmSync(siteDir, { recursive: true, force: true });
try {
  execSync("npx @11ty/eleventy", { cwd: root, stdio: "pipe" });
} catch (err) {
  console.error("BUILD FAILED:", err.stderr?.toString() || err.message);
  process.exit(1);
}

let failed = 0;
function check(ok, label) {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
}

const readRaw = (file) => {
  const p = path.join(siteDir, file);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
};

const NOT_RENDERED = new Set(["script", "style", "template", "noscript", "textarea"]);

const attrOf = (el, name) => el.attrs.find((a) => a.name === name)?.value ?? null;

function isRendered(node) {
  if (node.nodeName === "#comment") return false;
  if (!node.tagName) return true;
  if (NOT_RENDERED.has(node.tagName)) return false;
  if (node.attrs.some((a) => a.name === "hidden")) return false;
  const style = (attrOf(node, "style") || "").toLowerCase().replace(/\s+/g, "");
  if (style.includes("display:none") || style.includes("visibility:hidden")) return false;
  return true;
}

function renderedElements(root) {
  const out = [];
  const walk = (node) => {
    for (const child of node.childNodes || []) {
      if (!isRendered(child)) continue;
      if (child.tagName) out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
}

function textOf(node) {
  const parts = [];
  const walk = (n) => {
    for (const child of n.childNodes || []) {
      if (!isRendered(child)) continue;
      if (child.nodeName === "#text") parts.push(child.value);
      else walk(child);
    }
  };
  walk(node);
  return parts.join("").trim();
}

// Every element, including template content and subtrees that do not render.
function allElements(root) {
  const out = [];
  const walk = (node) => {
    const kids = [...(node.childNodes || []), ...(node.content ? [node.content] : [])];
    for (const child of kids) {
      if (child.tagName) out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
}

// Every text value and attribute value in the whole document.
function allValues(root) {
  const out = [];
  const walk = (node) => {
    if (node.nodeName === "#text" || node.nodeName === "#comment")
      out.push(node.value || node.data || "");
    for (const a of node.attrs || []) out.push(a.value);
    for (const child of node.childNodes || []) walk(child);
    if (node.content) walk(node.content);
  };
  walk(root);
  return out;
}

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

function imageName(src) {
  const m = /^\/img\/pi-gui\/([a-z0-9-]+\.webp)$/.exec(src);
  return m ? m[1] : null;
}

function readDom(file) {
  const raw = readRaw(file);
  return raw === null ? null : renderedElements(parse(raw));
}

const byTag = (els, ...names) => els.filter((el) => names.includes(el.tagName));

function selfCheck() {
  const fail = (what) => {
    console.log(`  ✗ self-check: ${what}`);
    process.exit(1);
  };
  const fixture =
    '<!-- <h3>A</h3> --><template><template></template><h3>B</h3></template><textarea><h3>C</h3></textarea><p title="<h3>D</h3>"></p><div hidden><h3>E</h3></div><noscript><h3>F</h3></noscript><script>"<h3>G</h3>"</script><h3>Plan &amp; Build</h3><!-- <link rel="stylesheet" href="/css/pi-gui.css"> --><template><img src="/img/pi-gui/workers.webp" alt="x"></template><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul>';
  const els = renderedElements(parse(fixture));
  const heads = byTag(els, "h1", "h2", "h3").map(textOf);
  if (JSON.stringify(heads) !== JSON.stringify(["Plan & Build"])) fail("round 2 headings");
  if (byTag(els, "link").length) fail("link elements");
  if (byTag(els, "img").length) fail("img elements");
  if (byTag(els, "li").length) fail("li elements");

  const hiddenText =
    '<h3><span hidden>Maintain</span></h3><h3 style="Display : None">K</h3><h3 style="visibility:hidden">M</h3><h3>L<script>"x"</script><style>.x{}</style></h3>';
  const h3s = byTag(renderedElements(parse(hiddenText)), "h3").map(textOf);
  if (JSON.stringify(h3s) !== JSON.stringify(["", "L"]))
    fail(`hidden text in h3 (${JSON.stringify(h3s)})`);

  const validPage = (head, body, sheet = "/css/pi-gui.css") =>
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>x</title><link rel="stylesheet" href="${sheet}">${head}</head><body data-layout="pi-gui"><main><h1>x</h1><img class="shot" src="/img/pi-gui/hero.webp" alt="x" width="1" height="1" loading="lazy" decoding="async">${body}</main></body></html>`;
  const okProblems = pageProblems(validPage("", ""), "/css/pi-gui.css");
  if (okProblems.length) fail(`valid page rejected: ${okProblems.join("; ")}`);
  const injections = [
    ['<link rel="stylesheet" href="&#47;css/style.css">', ""],
    ['<link rel="StyleSheet alternate" href="https://kirsteins.me/css/../css/style.css?v=2">', ""],
    ['<link rel="stylesheet" href="../../css/style.css">', ""],
    ['<link rel="stylesheet" href="/css/%73tyle.css">', ""],
    ['<style>/* x */ @import url( "/css/style.css" );</style>', ""],
    ['<style>@import"/css/style.css";</style>', ""],
    ['<template><link rel="stylesheet" href="/css/style.css"></template>', ""],
    ['<noscript><link rel="stylesheet" href="/css/style.css"></noscript>', ""],
    ["", '<noscript><p><link rel=stylesheet href="/css/style.css"></p></noscript>'],
    ['<base href="https://example.com/">', ""],
    ['<meta http-equiv="Link" content="</css/style.css>; rel=stylesheet">', ""],
    ["<script>1</script>", ""],
    ["", '<svg><style>@import "/css/style.css";</style></svg>'],
    ["", '<p style="color:red">x</p>'],
    ["", '<img src="/img/pi-gui/hero.webp" alt="x" srcset="/x.webp 2x">'],
    ["", '<picture><source srcset="/x.webp"></picture>'],
    ["", '<iframe src="/x"></iframe>'],
    ["", "<template><template></template><h3>Maintain</h3></template>"],
    ["", '<textarea><link rel="stylesheet" href="/css/style.css"></textarea>'],
  ];
  for (const [head, body] of injections) {
    if (pageProblems(validPage(head, body), "/css/pi-gui.css").length === 0)
      fail(`page allowlist accepted ${JSON.stringify(head || body)}`);
  }
  if (pageProblems(validPage("", "", "/css/style.css"), "/css/pi-gui.css").length === 0)
    fail("page allowlist accepted /css/style.css as the stylesheet");

  const badPiGuiCss = [
    '@import"/css/style.css";',
    "@IMPORT url(/css/style.css)",
    '@\\69mport "/css/style.css";',
    '@import "/css/st\\\r\nyle.css";',
    "@",
    "@media",
    "a{}@",
    ".x { display : none }",
    '@import url("https://fonts.googleapis.com/css2?f=A");',
  ];
  for (const css of badPiGuiCss) {
    if (cssProblems(css, "pi-gui").length === 0)
      fail(`pi-gui.css allowlist accepted ${JSON.stringify(css)}`);
  }
  for (const css of ["@media (max-width: 900px) { .a { color: red } }", "@media screen { }", ""]) {
    const problems = cssProblems(css, "pi-gui");
    if (problems.length) fail(`pi-gui.css allowlist rejected ${JSON.stringify(css)}`);
  }
  const goodSite =
    '@import url("https://fonts.googleapis.com/css2?family=A:wght@0,1;1,1&display=swap");\n@media (max-width: 600px) {}';
  if (cssProblems(goodSite, "site").length) fail("style.css allowlist rejected the fonts import");
  const badSite = [
    '@import url("https://evil.example/x.css");',
    '@import"/css/pi-gui.css";',
    '  @import url("https://fonts.googleapis.com/x");',
    'a{}@import url("https://fonts.googleapis.com/x");',
    '@import url("https://fonts.googleapis.com/x");\n.a{content:"\\40"}',
  ];
  for (const css of badSite) {
    if (cssProblems(css, "site").length === 0)
      fail(`style.css allowlist accepted ${JSON.stringify(css)}`);
  }

  const imageCases = [
    ["/img/pi-gui/hero.webp", "hero.webp"],
    ["/img/pi-gui/../hero.webp", null],
    ["/img/pi-gui/%2e%2e/hero.webp", null],
    ["/img/pi-gui/sub/hero.webp", null],
    ["/img/pi-gui/hero%2Fx.webp", null],
    ["https://example.com/img/pi-gui/hero.webp", null],
    ["//example.com/img/pi-gui/hero.webp", null],
    ["../../img/pi-gui/hero.webp", null],
    ["/img/pi-gui/hero.webp?v=2", null],
    ["&#47;img/pi-gui/hero.webp", null],
  ];
  for (const [src, want] of imageCases) {
    if (imageName(src) !== want) fail(`imageName(${src}) gave ${imageName(src)}, expected ${want}`);
  }

  const layoutDoc = parse('<div><template><p data-layout="x"></p></template></div>');
  if (!allElements(layoutDoc).some((el) => attrOf(el, "data-layout") !== null))
    fail("data-layout in template");

  if (!allValues(parse('<p title="&#8212;">x</p>')).some((v) => v.includes("\u2014")))
    fail("encoded em dash");
}

selfCheck();

const pages = { content, layout, images, unlisted };

function content() {
  console.log("content:");
  const els = readDom("en/pi-gui/index.html");
  check(els !== null, "_site/en/pi-gui/index.html exists");
  if (els === null) return;
  const htmlEl = byTag(els, "html")[0];
  check(htmlEl && attrOf(htmlEl, "lang") === "en", 'has lang="en"');
  const h1s = byTag(els, "h1").map(textOf);
  check(h1s.length === 1 && h1s[0] === piGui.name, `one h1 reading "${piGui.name}"`);
  const outline = [];
  for (const el of byTag(els, "h2", "h3")) {
    if (el.tagName === "h2") outline.push([textOf(el), [], attrOf(el, "id")]);
    else if (outline.length) outline[outline.length - 1][1].push(textOf(el));
  }
  check(
    JSON.stringify(outline.map((o) => o[0])) === JSON.stringify(OUTLINE.map((o) => o[0])),
    `h2 headings in order (found: ${outline.map((o) => o[0]).join(" | ")})`,
  );
  for (const [h2, h3s] of OUTLINE) {
    const got = outline.find((o) => o[0] === h2);
    check(
      got && JSON.stringify(got[1]) === JSON.stringify(h3s),
      `h3 headings under "${h2}" (found: ${got ? got[1].join(" | ") : "no such h2"})`,
    );
    if (SECTION_IDS[h2]) {
      check(got && got[2] === SECTION_IDS[h2], `h2 "${h2}" has id="${SECTION_IDS[h2]}"`);
    }
  }
  const firstH2 = els.findIndex((el) => el.tagName === "h2");
  const beforeH2 = firstH2 < 0 ? els : els.slice(0, firstH2);
  const sdlcAt = beforeH2.findIndex((el) => el.tagName === "a" && attrOf(el, "href") === "#sdlc");
  const wfAt = beforeH2.findIndex(
    (el, i) => i > sdlcAt && el.tagName === "a" && attrOf(el, "href") === "#workflows",
  );
  check(
    sdlcAt >= 0 && wfAt > sdlcAt,
    "hero links to #sdlc and then #workflows before the first h2",
  );
  const hrefs = byTag(els, "a").map((a) => attrOf(a, "href"));
  for (const url of [
    PLAYBOOK,
    "https://github.com/minghinmatthewlam/pi-gui",
    "https://github.com/earendil-works/pi",
    piGui.repoUrl,
  ]) {
    check(hrefs.includes(url), `links to ${url}`);
  }
  const raw = readRaw("en/pi-gui/index.html");
  check(!raw.includes("\u2014"), "file contains no U+2014 character");
  check(
    !allValues(parse(raw)).some((v) => v.includes("\u2014")),
    "no decoded text or attribute value contains U+2014",
  );
}

function layout() {
  console.log("layout:");
  const piCss = readRaw("css/pi-gui.css");
  check(piCss !== null && piCss.trim().length > 0, "_site/css/pi-gui.css exists and is not empty");
  for (const pr of cssProblems(piCss || "", "pi-gui")) check(false, `pi-gui.css: ${pr}`);
  const siteCss = readRaw("css/style.css");
  check(siteCss !== null, "_site/css/style.css exists");
  for (const pr of cssProblems(siteCss || "", "site")) check(false, `style.css: ${pr}`);

  const pageFile = "en/pi-gui/index.html";
  const raw = readRaw(pageFile);
  check(raw !== null, `_site/${pageFile} exists`);
  if (raw !== null) {
    const problems = pageProblems(raw, "/css/pi-gui.css");
    for (const pr of problems) check(false, `pi-gui page: ${pr}`);
    if (!problems.length)
      check(true, "pi-gui page passes the allowlist with one /css/pi-gui.css link");
    check(
      byTag(renderedElements(parse(raw)), "body").some(
        (b) => attrOf(b, "data-layout") === "pi-gui",
      ),
      'pi-gui page body has data-layout="pi-gui"',
    );
  }
  for (const lang of ["en", "lv", "fr"]) {
    const file = `${lang}/index.html`;
    const home = readRaw(file);
    check(home !== null, `_site/${file} exists`);
    if (home === null) continue;
    const problems = pageProblems(home, "/css/style.css");
    for (const pr of problems) check(false, `${lang} home: ${pr}`);
    if (!problems.length)
      check(true, `${lang} home passes the allowlist with one /css/style.css link`);
    check(
      !allElements(parse(home)).some((el) => attrOf(el, "data-layout") !== null),
      `${lang} home has no data-layout attribute anywhere`,
    );
  }
}

function images() {
  console.log("images:");
  const els = readDom("en/pi-gui/index.html");
  check(els !== null, "_site/en/pi-gui/index.html exists");
  if (els === null) return;
  const hasBase = allElements(parse(readRaw("en/pi-gui/index.html"))).some(
    (el) => el.tagName === "base",
  );
  check(!hasBase, hasBase ? "the page has a base element" : "the page has no base element");
  const imgs = byTag(els, "img");
  const files = imgs.map((img) => imageName(attrOf(img, "src") || ""));
  check(
    imgs.length === IMAGES.length && IMAGES.every((f) => files.includes(f)),
    `page has exactly the nine images (found: ${files.join(", ") || "none"})`,
  );
  for (const img of imgs) {
    const src = attrOf(img, "src") || "";
    const name = imageName(src);
    if (name === null) {
      check(false, `${src}: does not resolve to a file in /img/pi-gui/`);
      continue;
    }
    const file = path.join(siteDir, "img/pi-gui", name);
    const exists = fs.existsSync(file) && fs.statSync(file).isFile();
    check(exists, `${name}: src points to an existing file`);
    check((attrOf(img, "alt") || "").trim().length > 0, `${name}: alt is not empty`);
    if (!exists) continue;
    const { width, height } = webpSize(fs.readFileSync(file));
    check(
      Number(attrOf(img, "width")) === width / 2 && Number(attrOf(img, "height")) === height / 2,
      `${name}: shown at ${width / 2}x${height / 2}, half of ${width}x${height}`,
    );
  }
  const firstH2 = els.findIndex((el) => el.tagName === "h2");
  const heroAt = els.findIndex(
    (el) => el.tagName === "img" && imageName(attrOf(el, "src") || "") === "hero.webp",
  );
  check(heroAt >= 0 && (firstH2 < 0 || heroAt < firstH2), "hero.webp comes before the first h2");
  for (const [file, heading] of PLACEMENT) {
    const at = els.findIndex((el) => ["h2", "h3"].includes(el.tagName) && textOf(el) === heading);
    let first = null;
    if (at >= 0) {
      for (const el of els.slice(at + 1)) {
        if (el.tagName === "h2" || el.tagName === "h3") break;
        if (el.tagName === "img") {
          first = imageName(attrOf(el, "src") || "");
          break;
        }
      }
    }
    check(first === file, `${file} is the first image after "${heading}" (found: ${first})`);
  }
  const dir = path.join(root, "src/img/pi-gui");
  const present = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
  check(
    JSON.stringify(present) === JSON.stringify([...IMAGES].sort()),
    `src/img/pi-gui holds no other file (found: ${present.join(", ") || "none"})`,
  );
}

function unlisted() {
  console.log("unlisted:");
  const PAGE = "en/pi-gui/index.html";
  const files = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else files.push(path.relative(siteDir, p).split(path.sep).join("/"));
    }
  };
  if (fs.existsSync(siteDir)) walk(siteDir);
  for (const f of files) {
    check(/\.(html|css|webp|png)$/.test(f) || f === "CNAME", `allowed file type: ${f}`);
  }
  const robotsOf = (els) =>
    els.filter((e) => e.tagName === "meta" && (attrOf(e, "name") || "").toLowerCase() === "robots");
  for (const f of files.filter((name) => name.endsWith(".html"))) {
    const raw = fs.readFileSync(path.join(siteDir, f), "utf8");
    const els = allElements(parse(raw));
    if (f === PAGE) {
      const r = robotsOf(els);
      check(
        r.length === 1 && attrOf(r[0], "content") === "noindex",
        `${f}: exactly one robots meta with content "noindex"`,
      );
      continue;
    }
    check(!raw.toLowerCase().includes("/en/pi-gui"), `${f}: no text "/en/pi-gui"`);
    const dir = path.posix.dirname(f);
    const base = `https://kirsteins.me/${dir === "." ? "" : `${dir}/`}`;
    const bad = els
      .filter((e) => e.tagName === "a" && attrOf(e, "href") !== null)
      .filter((e) => {
        try {
          return new URL(attrOf(e, "href"), base).pathname.toLowerCase().startsWith("/en/pi-gui");
        } catch {
          return false;
        }
      });
    check(bad.length === 0, `${f}: no link to /en/pi-gui/`);
    check(robotsOf(els).length === 0, `${f}: no robots meta`);
  }
  check(files.includes(PAGE), `${PAGE} exists`);
}

for (const name of arg ? [arg] : SECTIONS) pages[name]();

console.log(`\n${failed} failed`);
if (failed > 0) process.exit(1);
console.log("pi-gui page test passed.");
