const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const DASH = "\u2014";
const SKIP = [".png", ".webp", ".jpg", ".jpeg", ".gif", ".ico"];

// Returns "<path>:<line>" for every line under dir that holds the em dash.
function scan(dir) {
  const found = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && !SKIP.includes(path.extname(entry.name).toLowerCase())) {
        fs.readFileSync(full, "utf8")
          .split("\n")
          .forEach((line, i) => {
            if (line.includes(DASH)) found.push(`${full}:${i + 1}`);
          });
      }
    }
  };
  walk(dir);
  return found;
}

console.log("Checking for em dashes...");

const probeDir = fs.mkdtempSync(path.join(os.tmpdir(), "no-emdash-"));
const probe = path.join(probeDir, "probe.txt");
fs.writeFileSync(probe, `a ${DASH} b\n`);
const probeFound = scan(probeDir).some((hit) => hit.startsWith(`${probe}:`));
fs.rmSync(probeDir, { recursive: true, force: true });
if (!probeFound) {
  console.error("  ✗ self-check: the scan missed the em dash it wrote");
  process.exit(1);
}
console.log("  ✓ self-check: the scan finds an em dash");

let failed = 0;
for (const name of ["src", "scripts", "test", "openspec"]) {
  const dir = path.join(root, name);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    console.error(`  ✗ ${name}/ does not exist`);
    failed++;
    continue;
  }
  const hits = scan(dir);
  for (const hit of hits) console.error(`  ✗ em dash at ${path.relative(root, hit)}`);
  if (hits.length === 0) console.log(`  ✓ ${name}/ has no em dash`);
  failed += hits.length;
}

if (failed > 0) process.exit(1);
console.log("No em dashes.");
