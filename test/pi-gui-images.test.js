const fs = require("fs");
const path = require("path");
const { webpSize } = require("../scripts/webp-size.js");

const root = path.resolve(__dirname, "..");
const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "src/img/pi-gui");
const expected = [
  "hero.webp",
  "task-kind.webp",
  "question-card.webp",
  "design-approval.webp",
  "workers.webp",
  "backlog.webp",
  "mcp-servers.webp",
];

console.log(`Checking pi-gui images in ${dir}...`);

let failed = 0;
function check(ok, label) {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
}

const found = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
check(
  JSON.stringify(found) === JSON.stringify([...expected].sort()),
  `folder holds exactly the seven names (found: ${found.join(", ") || "nothing"})`,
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
  } catch (err) {
    check(false, `${name}: ${err.message}`);
  }
}

console.log(`\n${failed} failed`);
if (failed > 0) process.exit(1);
console.log("Image test passed.");
