import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { withoutGitEnv } from "../scripts/capture-env.mjs";
import { collectText, findPersonalText, personalIdentity } from "../scripts/personal-text.mjs";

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

{
  const label = "collectText reads values, placeholders and shadow roots";
  const textarea = { value: "alice@example.com", getAttribute: () => null };
  const input = { getAttribute: (n) => (n === "placeholder" ? "/Users/alice" : null) };
  const host = {
    getAttribute: () => null,
    shadowRoot: { textContent: "Alice Example", querySelectorAll: () => [] },
  };
  const root = { textContent: "tidy-cart", querySelectorAll: () => [textarea, input, host] };
  const found = findPersonalText(collectText(root), identity);
  const ok = ["alice@example.com", "/Users/alice", "Alice Example"].every((v) => found.includes(v));
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
}

{
  const label = "withoutGitEnv keeps git writes in the demo";
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-env-"));
  const other = path.join(base, "other");
  const demo = path.join(base, "demo");
  fs.mkdirSync(other);
  fs.mkdirSync(demo);
  fs.writeFileSync(path.join(demo, "README.md"), "# demo\n");
  const git = (args, cwd, env) =>
    execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" });
  git(["init", "-q"], other, withoutGitEnv(process.env));
  const env = {
    ...process.env,
    GIT_DIR: path.join(other, ".git"),
    GIT_WORK_TREE: demo,
    GIT_INDEX_FILE: path.join(other, ".git", "index"),
  };
  git(["init", "-q"], demo, withoutGitEnv(env));
  git(["add", "-A"], demo, withoutGitEnv(env));
  const clean = withoutGitEnv(process.env);
  const inOther = git(["-C", other, "ls-files"], undefined, clean).trim();
  const inDemo = git(["-C", demo, "ls-files"], undefined, clean).trim();
  const ok = inOther === "" && inDemo === "README.md" && Boolean(env.GIT_DIR);
  console.log(`  ${ok ? "\u2713" : "\u2717"} ${label}`);
  if (!ok) failed++;
  fs.rmSync(base, { recursive: true, force: true });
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
