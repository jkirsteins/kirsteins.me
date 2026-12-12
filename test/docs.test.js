const fs = require("fs");
const path = require("path");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const IMAGES = [
  "hero.webp",
  "task-kind.webp",
  "question-card.webp",
  "design-approval.webp",
  "workflow-plan.webp",
  "workflow-board.webp",
  "workflow-leads.webp",
  "backlog.webp",
  "mcp-servers.webp",
];
let failed = 0;
const check = (ok, label) => {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
};
const read = (f) => {
  const p = path.join(root, f);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
};
const section = (text, heading) => {
  const lines = text.split("\n");
  const i = lines.indexOf(heading);
  if (i < 0) return "";
  const rest = lines.slice(i + 1);
  const j = rest.findIndex((l) => /^## /.test(l));
  return (j < 0 ? rest : rest.slice(0, j)).join("\n");
};
const readme = section(read("README.md"), "## pi-gui Page");
check(readme !== "", 'README.md has a "## pi-gui Page" section');
for (const s of [
  "src/en/pi-gui/index.njk",
  "src/_data/piGui.json",
  "PI_GUI_DIR=",
  "npm run capture:pi-gui",
  "pnpm install --frozen-lockfile",
  "dwebp",
])
  check(readme.includes(s), `that section names ${s}`);
let scripts = {};
try {
  scripts = JSON.parse(read("package.json")).scripts || {};
} catch {}
check(
  scripts["capture:pi-gui"] === "node scripts/capture-pi-gui.mjs",
  'package.json script "capture:pi-gui" is "node scripts/capture-pi-gui.mjs"',
);
const log = section(read("TESTLOG.md"), "## Invariants");
check(log.includes("/en/pi-gui/"), "TESTLOG.md invariants name /en/pi-gui/");
for (const img of IMAGES) check(log.includes(img), `TESTLOG.md invariants name ${img}`);
if (failed) process.exit(1);
console.log("Docs test passed.");
