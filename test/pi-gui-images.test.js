const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { webpSize } = require("../scripts/webp-size.js");

const root = path.resolve(__dirname, "..");
const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "src/img/pi-gui");
const expected = [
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

console.log(`Checking pi-gui images in ${dir}...`);

if (spawnSync("dwebp", ["-version"]).error) {
  console.error("dwebp not found. Install libwebp (macOS: brew install webp).");
  process.exit(1);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-images-"));

function decodedSize(file, name) {
  const pam = path.join(tmp, `${name}.pam`);
  const res = spawnSync("dwebp", ["-quiet", file, "-pam", "-o", pam]);
  if (res.status !== 0 || !fs.existsSync(pam)) return null;
  const data = fs.readFileSync(pam);
  const end = data.indexOf("ENDHDR\n");
  if (end < 0 || data.toString("latin1", 0, 3) !== "P7\n") return null;
  const header = data.toString("latin1", 0, end);
  const num = (key) => Number((header.match(new RegExp(`^${key} (\\d+)$`, "m")) || [])[1]);
  const w = num("WIDTH");
  const h = num("HEIGHT");
  const d = num("DEPTH");
  if (!w || !h || !d) return null;
  return { width: w, height: h, complete: data.length >= end + 7 + w * h * d };
}

let failed = 0;
function check(ok, label) {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
}

const found = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
check(
  JSON.stringify(found) === JSON.stringify([...expected].sort()),
  `folder holds exactly the nine names (found: ${found.join(", ") || "nothing"})`,
);

for (const name of expected) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) {
    check(false, `${name} exists`);
    continue;
  }
  try {
    const { width, height } = webpSize(fs.readFileSync(file));
    check(
      width % 2 === 0 && height % 2 === 0 && width >= 640,
      `${name} ${width}x${height} (even sides, width >= 640)`,
    );
    const decoded = decodedSize(file, name);
    if (decoded === null) {
      check(false, `${name}: dwebp could not decode it`);
    } else {
      check(
        decoded.width === width && decoded.height === height && decoded.complete,
        `${name}: decoded size matches`,
      );
    }
  } catch (err) {
    check(false, `${name}: ${err.message}`);
  }
}

fs.rmSync(tmp, { recursive: true, force: true });

console.log(`\n${failed} failed`);
if (failed > 0) process.exit(1);
console.log("Image test passed.");
