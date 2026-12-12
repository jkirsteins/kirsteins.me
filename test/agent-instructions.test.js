const fs = require("fs");
const path = require("path");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
let failed = 0;
const check = (ok, label) => {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
};
const claude = path.join(root, "CLAUDE.md");
let link = null;
try {
  if (fs.lstatSync(claude).isSymbolicLink()) link = fs.readlinkSync(claude);
} catch {}
check(link === "AGENTS.md", `CLAUDE.md is a symlink to AGENTS.md (found: ${link ?? "no symlink"})`);
const agentsPath = path.join(root, "AGENTS.md");
const agents =
  fs.existsSync(agentsPath) && !fs.lstatSync(agentsPath).isSymbolicLink()
    ? fs.readFileSync(agentsPath, "utf8")
    : "";
const start = agents.indexOf("<!-- lifecycle:start -->");
const end = agents.indexOf("<!-- lifecycle:end -->");
const block = start >= 0 && end > start ? agents.slice(start, end) : "";
check(
  block !== "",
  "AGENTS.md is a file with <!-- lifecycle:start --> before <!-- lifecycle:end -->",
);
check(/^## OpenSpec$/m.test(block), 'the block has the heading "## OpenSpec"');
for (const p of ["`openspec/changes/`", "`openspec/specs/`"])
  check(block.includes(p), `the block names ${p}`);
if (failed) process.exit(1);
console.log("Agent instructions test passed.");
