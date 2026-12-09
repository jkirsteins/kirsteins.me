const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { parse } = require("parse5");
const { webpSize } = require("../scripts/webp-size.js");

const root = path.resolve(__dirname, "..");
const siteDir = path.join(root, "_site");
const piGui = JSON.parse(fs.readFileSync(path.join(root, "src/_data/piGui.json"), "utf8"));

const SECTIONS = ["content", "layout", "images", "home"];
const PLAYBOOK = "https://claude.com/resources/articles/the-ai-native-sdlc-playbook";
const STAGES = ["Plan", "Design", "Build", "Test", "Deploy", "Maintain"];
const FEATURES = [
  "Start Every Task as a Spec or a Plan",
  "Questions Arrive as Cards",
  "You Approve the Contract",
  "Each Role Runs on Its Own Model",
  "The Backlog Lives in the App",
  "MCP Servers Come Bundled",
];
const IMAGES = [
  "hero.webp",
  "task-kind.webp",
  "question-card.webp",
  "design-approval.webp",
  "workers.webp",
  "backlog.webp",
  "mcp-servers.webp",
];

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

function renderedElements(root) {
  const out = [];
  const walk = (node) => {
    for (const child of node.childNodes || []) {
      if (child.nodeName === "#comment") continue;
      if (child.attrs && child.attrs.some((a) => a.name === "hidden")) continue;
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
      if (child.nodeName === "#text") parts.push(child.value);
      else walk(child);
    }
  };
  walk(node);
  return parts.join("").trim();
}

const attrOf = (el, name) => el.attrs.find((a) => a.name === name)?.value ?? null;

function readDom(file) {
  const raw = readRaw(file);
  return raw === null ? null : renderedElements(parse(raw));
}

const byTag = (els, ...names) => els.filter((el) => names.includes(el.tagName));

function selfCheck() {
  const fixture =
    '<!-- <h3>A</h3> --><template><template></template><h3>B</h3></template><textarea><h3>C</h3></textarea><p title="<h3>D</h3>"></p><div hidden><h3>E</h3></div><noscript><h3>F</h3></noscript><script>"<h3>G</h3>"</script><h3>Plan &amp; Build</h3><!-- <link rel="stylesheet" href="/css/pi-gui.css"> --><template><img src="/img/pi-gui/workers.webp" alt="x"></template><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul>';
  const els = renderedElements(parse(fixture));
  const problems = [];
  const heads = byTag(els, "h1", "h2", "h3").map(textOf);
  if (JSON.stringify(heads) !== JSON.stringify(["Plan & Build"])) problems.push("headings");
  if (byTag(els, "link").length) problems.push("link elements");
  if (byTag(els, "img").length) problems.push("img elements");
  if (byTag(els, "li").length) problems.push("li elements");
  if (problems.length) {
    console.log(`  ✗ self-check: rendered elements wrong: ${problems.join(", ")}`);
    process.exit(1);
  }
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
  const heads = byTag(els, "h1", "h2", "h3").map(textOf);
  for (const stage of STAGES) check(heads.includes(stage), `heading for stage ${stage}`);
  for (const feature of FEATURES) check(heads.includes(feature), `heading "${feature}"`);
  const hrefs = byTag(els, "a").map((a) => attrOf(a, "href"));
  for (const url of [
    PLAYBOOK,
    "https://github.com/minghinmatthewlam/pi-gui",
    "https://github.com/earendil-works/pi",
    piGui.repoUrl,
  ]) {
    check(hrefs.includes(url), `links to ${url}`);
  }
  check(!readRaw("en/pi-gui/index.html").includes("\u2014"), "contains no U+2014 character");
}

function layout() {
  console.log("layout:");
  const css = readRaw("css/pi-gui.css");
  check(css !== null && css.trim().length > 0, "_site/css/pi-gui.css exists and is not empty");
  const hasStylesheet = (els, href) =>
    byTag(els, "link").some((l) => attrOf(l, "rel") === "stylesheet" && attrOf(l, "href") === href);
  const hasLayoutAttr = (els) =>
    byTag(els, "body").some((b) => attrOf(b, "data-layout") === "pi-gui");

  const page = readDom("en/pi-gui/index.html");
  check(page !== null, "_site/en/pi-gui/index.html exists");
  if (page !== null) {
    check(hasLayoutAttr(page), 'pi-gui page body has data-layout="pi-gui"');
    check(hasStylesheet(page, "/css/pi-gui.css"), "pi-gui page links /css/pi-gui.css");
    check(
      !readRaw("en/pi-gui/index.html").includes("/css/style.css"),
      "pi-gui page does not link /css/style.css",
    );
  }
  for (const lang of ["en", "lv", "fr"]) {
    const els = readDom(`${lang}/index.html`);
    check(els !== null, `_site/${lang}/index.html exists`);
    if (els === null) continue;
    check(hasStylesheet(els, "/css/style.css"), `${lang} home links /css/style.css`);
    const rawHome = readRaw(`${lang}/index.html`);
    check(!rawHome.includes("/css/pi-gui.css"), `${lang} home does not link /css/pi-gui.css`);
    check(!rawHome.includes("data-layout"), `${lang} home has no data-layout`);
  }
}

function images() {
  console.log("images:");
  const els = readDom("en/pi-gui/index.html");
  check(els !== null, "_site/en/pi-gui/index.html exists");
  if (els === null) return;
  const imgs = byTag(els, "img");
  const files = imgs.map((img) => path.basename(attrOf(img, "src") || ""));
  check(
    imgs.length === IMAGES.length && IMAGES.every((f) => files.includes(f)),
    `page has exactly the seven images (found: ${files.join(", ") || "none"})`,
  );
  for (const img of imgs) {
    const src = attrOf(img, "src") || "";
    const name = path.basename(src);
    const file = path.join(siteDir, src);
    const exists = src.startsWith("/img/pi-gui/") && fs.existsSync(file);
    check(exists, `${name}: src points to an existing file`);
    check((attrOf(img, "alt") || "").trim().length > 0, `${name}: alt is not empty`);
    if (!exists) continue;
    const { width, height } = webpSize(fs.readFileSync(file));
    check(
      Number(attrOf(img, "width")) === width / 2 && Number(attrOf(img, "height")) === height / 2,
      `${name}: shown at ${width / 2}x${height / 2}, half of ${width}x${height}`,
    );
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
