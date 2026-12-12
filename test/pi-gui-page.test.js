const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { parse } = require("parse5");
const { webpSize } = require("../scripts/webp-size.js");
const { cssImports } = require("../scripts/css-imports.js");

const root = path.resolve(__dirname, "..");
const siteDir = path.join(root, "_site");
const piGui = JSON.parse(fs.readFileSync(path.join(root, "src/_data/piGui.json"), "utf8"));

const SECTIONS = ["content", "layout", "images", "home"];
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

const ORIGIN = "https://kirsteins.me";
function stylesheetPaths(html, pageUrl, readLocal) {
  const found = new Set();
  const queue = [];
  const add = (href, base) => {
    let url;
    try {
      url = new URL(href, base);
    } catch {
      return;
    }
    let p;
    try {
      p = decodeURIComponent(url.pathname);
    } catch {
      p = url.pathname;
    }
    found.add(p);
    if (url.origin === ORIGIN) queue.push({ key: `${url.origin}${p}`, path: p, url: url.href });
  };
  const docs = [parse(html), parse(html, { scriptingEnabled: false })];
  for (const el of docs.flatMap((doc) => allElements(doc))) {
    if (el.tagName === "link") {
      const rel = (attrOf(el, "rel") || "").toLowerCase().split(/\s+/);
      const href = attrOf(el, "href");
      if (rel.includes("stylesheet") && href !== null) add(href, pageUrl);
    } else if (el.tagName === "style") {
      const css = el.childNodes.map((c) => c.value || "").join("");
      for (const href of cssImports(css)) add(href, pageUrl);
    }
  }
  const visited = new Set();
  for (let i = 0; i < queue.length; i++) {
    const { key, path: p, url } = queue[i];
    if (visited.has(key)) continue;
    visited.add(key);
    const css = readLocal(p);
    if (css === null || css === undefined) continue;
    for (const href of cssImports(css)) add(href, url);
  }
  return found;
}

const pageUrlOf = (file) => `${ORIGIN}/${path.posix.dirname(file)}/`;

const readLocalSite = (p) => {
  const file = path.join(siteDir, p);
  return fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file, "utf8") : null;
};

const sheetPath = (href, base) => {
  try {
    return decodeURIComponent(new URL(href, base).pathname);
  } catch {
    return null;
  }
};

function imageName(src) {
  let url;
  try {
    url = new URL(src, "https://kirsteins.me/en/pi-gui/");
  } catch {
    return null;
  }
  if (url.origin !== ORIGIN) return null;
  let p;
  try {
    p = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (!p.startsWith("/img/pi-gui/")) return null;
  const rest = p.slice("/img/pi-gui/".length);
  if (rest === "" || rest.includes("/") || rest.includes("\\")) return null;
  return rest;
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

  const page = "https://kirsteins.me/en/pi-gui/";
  const none = () => null;
  const sheets = [
    ['<link rel="stylesheet" href="&#47;css/style.css">', none],
    [
      '<link rel="StyleSheet alternate" href="https://kirsteins.me/css/../css/style.css?v=2">',
      none,
    ],
    ['<link rel="stylesheet" href="../../css/style.css">', none],
    ['<style>/* x */ @import url( "/css/style.css" );</style>', none],
    ['<template><link rel="stylesheet" href="/css/style.css"></template>', none],
    ['<link rel="stylesheet" href="/css/%73tyle.css">', none],
    [
      '<link rel="stylesheet" href="/css/a.css">',
      (p) => (p === "/css/a.css" ? '@import "style.css";' : null),
    ],
  ];
  for (const [html, readLocal] of sheets) {
    if (!stylesheetPaths(html, page, readLocal).has("/css/style.css"))
      fail(`stylesheet not found in ${html}`);
  }
  const styleFixtures = [
    '@import"/css/style.css";',
    "@import'/css/style.css';",
    "@import url(/css/style.css);",
    "@IMPORT url(/css/style.css)",
    '@\\69mport "/css/style.css";',
    '@import/* x */"/css/style.css";',
    '@import "/css/st\\79le.css";',
    '@import u\\72l("/css/style.css");',
    '@import\n\t"/css/style.css";',
  ];
  const more = [
    [
      '<!doctype html><html><head><noscript><link rel="stylesheet" href="/css/style.css"></noscript></head><body></body></html>',
      none,
    ],
    [
      '<!doctype html><html><body><noscript><p><link rel=stylesheet href="/css/style.css"></p></noscript></body></html>',
      none,
    ],
    ...styleFixtures.map((css) => [`<style>${css}</style>`, none]),
    [
      '<link rel="stylesheet" href="/css/a.css">',
      (p) => (p === "/css/a.css" ? '@import"style.css";' : null),
    ],
  ];
  for (const [html, readLocal] of more) {
    if (!stylesheetPaths(html, page, readLocal).has("/css/style.css"))
      fail(`stylesheet not found in ${JSON.stringify(html)}`);
  }
  const decoy =
    '<style>/* @import "/css/style.css"; */ a::after { content: "@import \'/css/style.css\'"; } @importer "/css/style.css";</style>';
  if (stylesheetPaths(decoy, page, none).has("/css/style.css")) fail("decoy @import was counted");
  const imageCases = [
    ["/img/pi-gui/hero.webp", "hero.webp"],
    ["/img/pi-gui/hero.webp?v=2", "hero.webp"],
    ["../../img/pi-gui/hero.webp", "hero.webp"],
    ["/img/pi-gui/../hero.webp", null],
    ["/img/pi-gui/%2e%2e/hero.webp", null],
    ["/img/pi-gui/sub/hero.webp", null],
    ["/img/pi-gui/hero%2Fx.webp", null],
    ["https://example.com/img/pi-gui/hero.webp", null],
    ["//example.com/img/pi-gui/hero.webp", null],
  ];
  for (const [src, want] of imageCases) {
    if (imageName(src) !== want) fail(`imageName(${src}) gave ${imageName(src)}, expected ${want}`);
  }
  const only = [
    ...stylesheetPaths('<link rel="stylesheet" href="/css/pi-gui.css">', page, () => ""),
  ];
  if (JSON.stringify(only) !== JSON.stringify(["/css/pi-gui.css"])) fail("plain pi-gui.css link");

  const layoutDoc = parse('<div><template><p data-layout="x"></p></template></div>');
  if (!allElements(layoutDoc).some((el) => attrOf(el, "data-layout") !== null))
    fail("data-layout in template");

  if (!allValues(parse('<p title="&#8212;">x</p>')).some((v) => v.includes("\u2014")))
    fail("encoded em dash");
}

selfCheck();

const pages = { content, layout, images, home };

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
  const css = readRaw("css/pi-gui.css");
  check(css !== null && css.trim().length > 0, "_site/css/pi-gui.css exists and is not empty");
  const flatCss = (css || "").toLowerCase().replace(/\s+/g, "");
  check(
    !flatCss.includes("display:none") && !flatCss.includes("visibility:hidden"),
    "pi-gui.css has no display:none or visibility:hidden",
  );
  const hasRenderedSheet = (els, file, wanted) =>
    byTag(els, "link").some(
      (l) =>
        (attrOf(l, "rel") || "").toLowerCase().split(/\s+/).includes("stylesheet") &&
        attrOf(l, "href") !== null &&
        sheetPath(attrOf(l, "href"), pageUrlOf(file)) === wanted,
    );
  const sheetsOf = (file) => stylesheetPaths(readRaw(file), pageUrlOf(file), readLocalSite);

  const pageFile = "en/pi-gui/index.html";
  const page = readDom(pageFile);
  check(page !== null, "_site/en/pi-gui/index.html exists");
  if (page !== null) {
    check(
      byTag(page, "body").some((b) => attrOf(b, "data-layout") === "pi-gui"),
      'pi-gui page body has data-layout="pi-gui"',
    );
    check(hasRenderedSheet(page, pageFile, "/css/pi-gui.css"), "pi-gui page links /css/pi-gui.css");
    const sheets = sheetsOf(pageFile);
    check(
      !sheets.has("/css/style.css"),
      `pi-gui page references no /css/style.css (found: ${[...sheets].join(", ")})`,
    );
  }
  for (const lang of ["en", "lv", "fr"]) {
    const file = `${lang}/index.html`;
    const els = readDom(file);
    check(els !== null, `_site/${file} exists`);
    if (els === null) continue;
    check(hasRenderedSheet(els, file, "/css/style.css"), `${lang} home links /css/style.css`);
    check(!sheetsOf(file).has("/css/pi-gui.css"), `${lang} home references no /css/pi-gui.css`);
    check(
      !allElements(parse(readRaw(file))).some((el) => attrOf(el, "data-layout") !== null),
      `${lang} home has no data-layout attribute anywhere`,
    );
  }
}

function images() {
  console.log("images:");
  const els = readDom("en/pi-gui/index.html");
  check(els !== null, "_site/en/pi-gui/index.html exists");
  if (els === null) return;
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

function home() {
  console.log("home:");
  for (const lang of ["en", "lv", "fr"]) {
    const els = readDom(`${lang}/index.html`);
    check(els !== null, `_site/${lang}/index.html exists`);
    if (els === null) continue;
    const strings = JSON.parse(
      fs.readFileSync(path.join(root, `src/_data/i18n/${lang}.json`), "utf8"),
    );
    const description = strings.pigui_description;
    check(Boolean(description), `${lang}.json has pigui_description`);
    const ok = byTag(els, "li").some((li) =>
      byTag(renderedElements(li), "a").some(
        (a) =>
          attrOf(a, "href") === "/en/pi-gui/" &&
          textOf(a) === piGui.name &&
          Boolean(description) &&
          textOf(li).includes(description),
      ),
    );
    check(
      ok,
      `${lang} home lists a link to /en/pi-gui/ named "${piGui.name}" with its description`,
    );
  }
}

for (const name of arg ? [arg] : SECTIONS) pages[name]();

console.log(`\n${failed} failed`);
if (failed > 0) process.exit(1);
console.log("pi-gui page test passed.");
