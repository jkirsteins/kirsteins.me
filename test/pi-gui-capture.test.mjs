import assert from "node:assert/strict";
import { findPersonalText, personalIdentity } from "../scripts/personal-text.mjs";

const identity = {
  login: "alice",
  home: "/Users/alice",
  gitName: "Alice Example",
  gitEmail: "alice@example.com",
};
const empty = { login: "alice", home: "/Users/alice", gitName: "", gitEmail: "" };

const cases = [
  ["login in other case", "Signed in as ALICE", identity, ["alice"]],
  ["home path in other case", "cwd /users/ALICE/code", identity, ["/Users/alice"]],
  ["git name in other case", "by alice EXAMPLE", identity, ["Alice Example"]],
  ["git email in other case", "mail ALICE@EXAMPLE.COM", identity, ["alice@example.com"]],
  ["clean text", "tidy-cart Price decimals Build", identity, []],
  ["empty git values", "nothing to see, Demo <demo@example.com>", empty, []],
];

let failed = 0;
for (const [label, text, id, expected] of cases) {
  try {
    const found = findPersonalText(text, id);
    for (const value of expected) assert.ok(found.includes(value), `missing ${value}`);
    if (expected.length === 0) assert.deepEqual(found, []);
    console.log(`  ✓ ${label}`);
  } catch (err) {
    console.error(`  ✗ ${label}: ${err.message}`);
    failed++;
  }
}

const real = personalIdentity();
for (const key of ["login", "home", "gitName", "gitEmail"]) {
  if (typeof real[key] !== "string") {
    console.error(`  ✗ personalIdentity().${key} is not a string`);
    failed++;
  }
}

if (failed > 0) process.exit(1);
console.log("Capture helper test passed.");
