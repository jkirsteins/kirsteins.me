const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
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

function visibleHtml(html) {
  let out = html.replace(/<!--[\s\S]*?-->/g, "");
  for (const tag of ["script", "style", "template"]) {
    out = out.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, "gi"), "");
  }
  return out;
}

const read = (file) => {
  const raw = readRaw(file);
  return raw === null ? null : visibleHtml(raw);
};

function decode(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const stripTags = (html) => decode(html.replace(/<[^>]*>/g, "")).trim();

function headings(html) {
  return [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g)].map((m) => stripTags(m[1]));
}

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => m[0]);
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decode(m[1]) : null;
};

function selfCheck() {
  const fixture =
    '<!-- <h3>Maintain</h3> --><h3>Plan</h3><!--\n<link rel="stylesheet" href="/css/pi-gui.css">\n--><!-- <img src="/img/pi-gui/workers.webp" alt="x"> --><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul><template><h2>Hidden</h2></template>';
  const out = visibleHtml(fixture);
  const problems = [];
  if (JSON.stringify(headings(out)) !== JSON.stringify(["Plan"])) problems.push("headings");
  if (tags(out, "link").length) problems.push("link tags");
  if (tags(out, "img").length) problems.push("img tags");
  if ([...out.matchAll(/<li>([\s\S]*?)<\/li>/g)].length) problems.push("list items");
  if (problems.length) {
    console.log(`  \u2717 self-check: visibleHtml left ${problems.join(", ")}`);
    process.exit(1);
  }
}

selfCheck();

const pages = { content, layout, images, home };

function content() {
  console.log("content:");
  const html = read("en/pi-gui/index.html");
  check(html !== null, "_site/en/pi-gui/index.html exists");
  if (html === null) return;
  check(/<html[^>]*\slang="en"/.test(html), 'has lang="en"');
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => stripTags(m[1]));
  check(h1s.length === 1 && h1s[0] === piGui.name, `one h1 reading "${piGui.name}"`);
  const heads = headings(html);
  for (const stage of STAGES) check(heads.includes(stage), `heading for stage ${stage}`);
  for (const feature of FEATURES) check(heads.includes(feature), `heading "${feature}"`);
  const hrefs = tags(html, "a").map((t) => attr(t, "href"));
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
  const css = read("css/pi-gui.css");
  check(css !== null && css.trim().length > 0, "_site/css/pi-gui.css exists and is not empty");
  const hasLink = (html, href) => tags(html, "link").some((t) => attr(t, "href") === href);
  const hasLayoutAttr = (html) =>
    tags(html, "body").some((t) => attr(t, "data-layout") === "pi-gui");

  const page = read("en/pi-gui/index.html");
  check(page !== null, "_site/en/pi-gui/index.html exists");
  if (page !== null) {
    check(hasLayoutAttr(page), 'pi-gui page body has data-layout="pi-gui"');
    check(hasLink(page, "/css/pi-gui.css"), "pi-gui page links /css/pi-gui.css");
    check(
      !hasLink(readRaw("en/pi-gui/index.html"), "/css/style.css"),
      "pi-gui page does not link /css/style.css",
    );
  }
  for (const lang of ["en", "lv", "fr"]) {
    const html = read(`${lang}/index.html`);
    check(html !== null, `_site/${lang}/index.html exists`);
    if (html === null) continue;
    check(hasLink(html, "/css/style.css"), `${lang} home links /css/style.css`);
    const rawHome = readRaw(`${lang}/index.html`);
    check(!hasLink(rawHome, "/css/pi-gui.css"), `${lang} home does not link /css/pi-gui.css`);
    check(!rawHome.includes("data-layout"), `${lang} home has no data-layout`);
  }
}

function images() {
  console.log("images:");
  const html = read("en/pi-gui/index.html");
  check(html !== null, "_site/en/pi-gui/index.html exists");
  if (html === null) return;
  const imgs = tags(html, "img");
  const files = imgs.map((t) => path.basename(attr(t, "src") || ""));
  check(
    imgs.length === IMAGES.length && IMAGES.every((f) => files.includes(f)),
    `page has exactly the seven images (found: ${files.join(", ") || "none"})`,
  );
  for (const tag of imgs) {
    const src = attr(tag, "src") || "";
    const name = path.basename(src);
    const file = path.join(siteDir, src);
    const exists = src.startsWith("/img/pi-gui/") && fs.existsSync(file);
    check(exists, `${name}: src points to an existing file`);
    check((attr(tag, "alt") || "").trim().length > 0, `${name}: alt is not empty`);
    if (!exists) continue;
    const { width, height } = webpSize(fs.readFileSync(file));
    check(
      Number(attr(tag, "width")) === width / 2 && Number(attr(tag, "height")) === height / 2,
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
    const html = read(`${lang}/index.html`);
    check(html !== null, `_site/${lang}/index.html exists`);
    if (html === null) continue;
    const strings = JSON.parse(
      fs.readFileSync(path.join(root, `src/_data/i18n/${lang}.json`), "utf8"),
    );
    const description = strings.pigui_description;
    check(Boolean(description), `${lang}.json has pigui_description`);
    const items = [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    const ok = items.some((item) => {
      const link = [...item.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].find(
        (m) => attr(`<a${m[1]}>`, "href") === "/en/pi-gui/",
      );
      return (
        link &&
        stripTags(link[2]) === piGui.name &&
        Boolean(description) &&
        stripTags(item).includes(description)
      );
    });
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
