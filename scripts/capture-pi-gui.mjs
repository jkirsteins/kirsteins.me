#!/usr/bin/env node
// Captures the pi-gui landing page screenshots from a real run in a private demo workspace.
// Usage: PI_GUI_DIR=/path/to/pi-gui node scripts/capture-pi-gui.mjs [--out <dir>]
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withoutGitEnv } from "./capture-env.mjs";
import { collectText, findPersonalText, personalIdentity } from "./personal-text.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const { webpSize } = createRequire(import.meta.url)("./webp-size.js");

const BASE_ENV = withoutGitEnv(process.env);

const SHOTS = [
  "hero",
  "task-kind",
  "question-card",
  "design-approval",
  "workers",
  "backlog",
  "mcp-servers",
];
const SIDEBAR_WIDTH = 340;
const MAX_DRIVE_MS = 30 * 60_000;

const TASK_PROMPT =
  "formatPrice in src/price.js prints $12.5 instead of $12.50. Fix it so prices always show two decimals. " +
  'Call the task "Price decimals". Keep the discussion to one question, asked with ask_user, then move on to design. ' +
  "Keep the change to one scenario with one test.";

const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args);

function fail(message) {
  console.error(`capture-pi-gui: ${message}`);
  process.exit(1);
}

function parseArgs() {
  const args = process.argv.slice(2);
  let out = path.join(repoRoot, "src/img/pi-gui");
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out" && args[i + 1]) out = path.resolve(args[++i]);
    else
      fail(`unknown argument "${args[i]}". Usage: node scripts/capture-pi-gui.mjs [--out <dir>]`);
  }
  return out;
}

function checkPrerequisites() {
  const piGuiDir = process.env.PI_GUI_DIR;
  if (!piGuiDir)
    fail("PI_GUI_DIR is not set. Point it at a pi-gui checkout with installed dependencies.");
  const dir = path.resolve(piGuiDir);
  if (!fs.existsSync(path.join(dir, "node_modules/playwright"))) {
    fail(`${dir}/node_modules/playwright not found. Run "pnpm install" in the pi-gui checkout.`);
  }
  for (const cmd of ["pnpm", "git", "openspec", "backlog", "cwebp", "dwebp", "claude"]) {
    if (spawnSync("which", [cmd], { stdio: "ignore" }).status !== 0) {
      fail(`the command "${cmd}" is not on PATH.`);
    }
  }
  let loggedIn = false;
  try {
    loggedIn =
      JSON.parse(execFileSync("claude", ["auth", "status"], { encoding: "utf8" })).loggedIn ===
      true;
  } catch {
    loggedIn = false;
  }
  if (!loggedIn)
    fail('Claude Code is not signed in ("claude auth status" must report loggedIn: true).');
  return dir;
}

function run(cmd, args, cwd, env) {
  try {
    return execFileSync(cmd, args, {
      cwd,
      env: env ?? BASE_ENV,
      stdio: "pipe",
      encoding: "utf8",
    });
  } catch (err) {
    throw new Error(`${cmd} ${args.join(" ")} failed: ${err.stderr || err.stdout || err.message}`);
  }
}

function createDemoProject(runDir) {
  const demo = path.join(runDir, "code", "tidy-cart");
  fs.mkdirSync(path.join(demo, "src"), { recursive: true });
  fs.mkdirSync(path.join(demo, "test"), { recursive: true });
  const identity = {
    ...BASE_ENV,
    GIT_AUTHOR_NAME: "Demo",
    GIT_COMMITTER_NAME: "Demo",
    GIT_AUTHOR_EMAIL: "demo@example.com",
    GIT_COMMITTER_EMAIL: "demo@example.com",
    GIT_CONFIG_GLOBAL: "/dev/null",
  };
  const git = (args, cwd = demo) => run("git", args, cwd, identity);

  fs.writeFileSync(
    path.join(demo, "package.json"),
    JSON.stringify(
      { name: "tidy-cart", type: "module", scripts: { test: "node --test" } },
      null,
      2,
    ) + "\n",
  );
  fs.writeFileSync(
    path.join(demo, "README.md"),
    "# tidy-cart\n\nA tiny cart and pricing library.\n",
  );
  fs.writeFileSync(
    path.join(demo, "src/price.js"),
    'export function formatPrice(cents) {\n  return "$" + cents / 100;\n}\n',
  );
  fs.writeFileSync(
    path.join(demo, "test/price.test.js"),
    [
      'import test from "node:test";',
      'import assert from "node:assert/strict";',
      'import { formatPrice } from "../src/price.js";',
      "",
      'test("formats cents", () => {',
      '  assert.equal(formatPrice(1205), "$12.05");',
      "});",
      "",
    ].join("\n"),
  );
  git(["init", "-q", "-b", "main"]);
  run("openspec", ["init", "--tools", "none", "--no-animation", "."], demo);
  fs.writeFileSync(
    path.join(demo, "AGENTS.md"),
    [
      "# tidy-cart",
      "",
      "<!-- lifecycle:start -->",
      "",
      "## OpenSpec",
      "",
      "- Behaviour changes start as an OpenSpec change in `openspec/changes/` and are built only after the change is approved. This holds for every agent and tool, inside or outside the task lifecycle.",
      "- The living specs are in `openspec/specs/`. Read the spec for an area before changing it, and keep its scenarios and their checks in step with the code.",
      "<!-- lifecycle:end -->",
      "",
    ].join("\n"),
  );
  run("backlog", ["init", "tidy-cart", "--defaults", "--integration-mode", "none"], demo);
  const tasks = [
    ["Show prices with two decimals", ["-s", "In Progress", "-l", "pricing", "--priority", "high"]],
    ["Add a discount code field", ["-l", "checkout"]],
    ["Apply discounts before tax", ["-l", "pricing"]],
    ["Cart total ignores removed items", ["-s", "In Progress", "-l", "cart"]],
    ["Cart badge counts items, not lines", ["-s", "Done", "-l", "cart"]],
  ];
  for (const [title, flags] of tasks) run("backlog", ["task", "create", title, ...flags], demo);

  git(["add", "-A"]);
  git(["commit", "-qm", "Initial commit"]);
  const remote = path.join(runDir, "remote.git");
  git(["init", "-q", "--bare", remote], runDir);
  git(["remote", "add", "origin", remote]);
  git(["push", "-q", "-u", "origin", "main"]);
  return demo;
}

function buildEnv(runDir, demo) {
  const env = { ...BASE_ENV };
  for (const key of Object.keys(env)) {
    if (key.startsWith("PI_") || key.startsWith("CLAUDE_") || key.endsWith("_API_KEY"))
      delete env[key];
  }
  delete env.ELECTRON_RUN_AS_NODE;
  Object.assign(env, {
    PI_APP_USER_DATA_DIR: path.join(runDir, "profile"),
    PI_CODING_AGENT_DIR: path.join(runDir, "agent"),
    PI_APP_INITIAL_WORKSPACES: demo,
    PI_APP_OPEN_DEVTOOLS: "0",
    GIT_AUTHOR_NAME: "Demo",
    GIT_COMMITTER_NAME: "Demo",
    GIT_AUTHOR_EMAIL: "demo@example.com",
    GIT_COMMITTER_EMAIL: "demo@example.com",
  });
  return env;
}

async function main() {
  const outDir = parseArgs();
  const piGuiDir = checkPrerequisites();
  const identity = personalIdentity();
  const requireFork = createRequire(path.join(piGuiDir, "package.json"));
  const { _electron: electron } = requireFork("playwright");
  const electronPath = requireFork("electron");

  log("building pi-gui");
  run("pnpm", ["--dir", path.join(piGuiDir, "apps/desktop"), "run", "build"], piGuiDir);

  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-capture-"));
  const shotsDir = path.join(runDir, "shots");
  fs.mkdirSync(shotsDir);
  fs.mkdirSync(path.join(runDir, "agent"), { recursive: true, mode: 0o700 });
  let app;
  try {
    const demo = createDemoProject(runDir);
    fs.writeFileSync(
      path.join(runDir, "agent/settings.json"),
      JSON.stringify({
        defaultProvider: "claude-bridge",
        defaultModel: "claude-opus-5-5",
        defaultThinkingLevel: "high",
      }),
    );

    app = await electron.launch({
      executablePath: electronPath,
      args: [path.join(piGuiDir, "apps/desktop"), "--force-device-scale-factor=2"],
      cwd: path.join(piGuiDir, "apps/desktop"),
      env: buildEnv(runDir, demo),
    });
    let page;
    for (let i = 0; i < 300 && !page; i++) {
      page = app.windows().find((w) => w.url() && w.url() !== "about:blank");
      if (!page) await new Promise((r) => setTimeout(r, 100));
    }
    if (!page) throw new Error("the app window did not open");
    await page.waitForLoadState("domcontentloaded");
    await page.waitForFunction(() => Boolean(window.piApp), undefined, { timeout: 30_000 });
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0]?.setContentSize(1440, 900),
    );
    await page.evaluate(
      (w) => localStorage.setItem("pi-gui.sidebar-width", String(w)),
      SIDEBAR_WIDTH,
    );
    await page.reload();
    await page.waitForFunction(() => Boolean(window.piApp), undefined, { timeout: 30_000 });
    await page.waitForTimeout(2000);
    const dpr = await page.evaluate(() => window.devicePixelRatio);
    if (dpr !== 2) throw new Error(`devicePixelRatio is ${dpr}, expected 2`);

    const windowText = () => page.evaluate(`(${collectText.toString()})(document.documentElement)`);
    const probe = await page.evaluate(`(() => {
      const collect = ${collectText.toString()};
      const div = document.createElement("div");
      div.innerHTML = '<span>alpha</span><textarea placeholder="beta"></textarea><input title="gamma">';
      div.querySelector("textarea").value = "delta";
      return collect(div);
    })()`);
    if (!["alpha", "beta", "gamma", "delta"].every((w) => probe.includes(w))) {
      throw new Error("the personal-text collector missed rendered text");
    }

    const taken = new Set();
    const viewport = () => page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));

    // Captures a clip around the given locators (or the whole window) after the personal-text check.
    async function capture(name, { locators = [], pad = 16, fixedClip } = {}) {
      const boxes = [];
      for (const loc of locators) {
        const box = await loc.boundingBox();
        if (!box) throw new Error(`${name}: an element to capture has no box`);
        boxes.push(box);
      }
      const found = findPersonalText(await windowText(), identity);
      if (found.length > 0)
        throw new Error(`${name}: the window holds personal text (${found.length} value(s))`);

      const vp = await viewport();
      let x0 = 0;
      let y0 = 0;
      let x1 = vp.w;
      let y1 = vp.h;
      if (fixedClip) {
        ({ x0, y0, x1, y1 } = fixedClip(boxes, vp));
      } else if (boxes.length > 0) {
        x0 = Math.min(...boxes.map((b) => b.x)) - pad;
        y0 = Math.min(...boxes.map((b) => b.y)) - pad;
        x1 = Math.max(...boxes.map((b) => b.x + b.width)) + pad;
        y1 = Math.max(...boxes.map((b) => b.y + b.height)) + pad;
      }
      x0 = Math.max(0, Math.floor(x0));
      y0 = Math.max(0, Math.floor(y0));
      x1 = Math.min(vp.w, Math.ceil(x1));
      y1 = Math.min(vp.h, Math.ceil(y1));
      const png = path.join(shotsDir, `${name}.png`);
      await page.screenshot({ path: png, clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
      run("cwebp", [
        "-quiet",
        "-q",
        "88",
        "-m",
        "6",
        "-metadata",
        "none",
        png,
        "-o",
        path.join(shotsDir, `${name}.webp`),
      ]);
      fs.rmSync(png);
      taken.add(name);
      log("captured", name, `${x1 - x0}x${y1 - y0} css px`);
    }

    // mcp-servers
    await page.keyboard.press("Meta+,");
    const settings = page.getByTestId("settings-surface");
    await settings.waitFor({ timeout: 15_000 });
    await page.getByRole("button", { name: "MCP servers", exact: true }).click();
    await page.waitForTimeout(2500);
    const rows = settings.locator('[data-testid="mcp-server-row"]');
    const rowCount = await rows.count();
    if (rowCount !== 4) throw new Error(`expected 4 MCP server rows, found ${rowCount}`);
    await capture("mcp-servers", { locators: [rows.first().locator("xpath=..")], pad: 0 });
    for (const name of ["vercel", "cloudflare", "openrouter"]) {
      await settings
        .locator(`[data-testid="mcp-server-row"][data-server-name="${name}"]`)
        .getByRole("switch")
        .click();
    }
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Back to app" }).click();

    // backlog
    await page.getByTestId("sidebar-backlog").click();
    const backlog = page.getByTestId("backlog-view");
    await backlog.waitFor({ timeout: 15_000 });
    await page
      .getByRole("group", { name: "Layout" })
      .getByRole("button", { name: "Board layout" })
      .click();
    await page.waitForTimeout(1500);
    await capture("backlog", {
      locators: [
        backlog,
        backlog.getByText("Backlog", { exact: true }).first(),
        ...(await backlog.locator(".backlog-column__cards").all()),
      ],
      fixedClip: ([, heading, ...cards]) => ({
        x0: Math.min(...cards.map((c) => c.x)) - 8 - 24,
        y0: heading.y - 24,
        x1: Math.max(...cards.map((c) => c.x + c.width)) + 8 + 24,
        y1: Math.max(...cards.map((c) => c.y + c.height)) + 8 + 24,
      }),
    });

    // task-kind
    await page.locator(".sidebar").getByRole("button", { name: "New thread", exact: true }).click();
    await page.getByTestId("new-thread-project-picker").click();
    await page
      .getByRole("menu", { name: "Project" })
      .getByRole("menuitemradio", { name: "tidy-cart", exact: true })
      .click();
    await page.getByRole("button", { name: "Worktree", exact: true }).click();
    const kind = page.getByTestId("task-kind-choice");
    await kind.waitFor({ timeout: 15_000 });
    const pressed = await kind
      .getByRole("button", { name: "Spec", exact: true })
      .getAttribute("aria-pressed");
    if (pressed !== "true") throw new Error('the "Spec" kind is not selected by default');
    const prompt = page.getByLabel("New thread prompt");
    await prompt.fill(TASK_PROMPT);
    await capture("task-kind", { locators: [prompt, kind], pad: 24 });
    await page.getByRole("button", { name: "Start thread" }).click();

    // drive the task
    const card = page.locator("[data-question-card]");
    const send = page.getByTestId("send");
    const leadRow = page.locator(".session-row", { has: page.locator(".session-row__stage") });
    const workerRows = page.locator(".session-row", {
      has: page.locator(".session-row__title", {
        hasText: /^(Designer|Implementer|Reviewer|Babysitter):/,
      }),
    });
    const t0 = Date.now();
    let lastActive = Date.now();
    let nudges = 0;
    let driving = true;
    while (driving) {
      if (Date.now() - t0 > MAX_DRIVE_MS)
        throw new Error("the task did not reach the build stage in 30 minutes");
      await page.waitForTimeout(3000);

      if ((await card.count()) > 0) {
        const c = card.first();
        await page.waitForTimeout(1500);
        const isApproval = (await c.getByRole("tab").count()) > 0;
        if (isApproval) {
          await c.getByRole("tab", { name: /^Specs/ }).click();
          await c.getByRole("button", { name: "Expand all", exact: true }).click();
          await page.waitForTimeout(1000);
          if (!(await c.innerText()).includes("Verified by")) {
            throw new Error("the design approval card shows no verification command");
          }
          await capture("design-approval", { locators: [c], pad: 6 });
          await c.getByRole("button", { name: "Confirm", exact: true }).click();
        } else {
          if (!taken.has("question-card"))
            await capture("question-card", { locators: [c], pad: 6 });
          await c.getByRole("button").first().click();
        }
        lastActive = Date.now();
        continue;
      }

      const stage = (
        await leadRow
          .locator(".session-row__stage")
          .first()
          .textContent()
          .catch(() => null)
      )?.trim();
      if (stage === "Build") {
        const toggle = leadRow.getByRole("button", { name: /^Expand children of / });
        if ((await toggle.count()) > 0) await toggle.first().click();
        if (
          (await workerRows
            .filter({ has: page.locator(".session-row__title", { hasText: /^Implementer:/ }) })
            .count()) > 0
        ) {
          await page.mouse.move(900, 450);
          await page.waitForTimeout(3000);
          await capture("workers", {
            locators: [leadRow.first(), ...(await workerRows.all())],
            fixedClip: (boxes) => ({
              x0: 0,
              y0: Math.min(...boxes.map((b) => b.y)) - 4,
              x1: SIDEBAR_WIDTH,
              y1: Math.max(...boxes.map((b) => b.y + b.height)) + 12,
            }),
          });
          await capture("hero");
          driving = false;
          continue;
        }
      }

      const running = (await send.getAttribute("aria-label")) === "Stop run";
      const childRunning = await page
        .locator('.session-row[data-sidebar-indicator="running"]')
        .count();
      if (running || childRunning > 0) {
        lastActive = Date.now();
        continue;
      }
      if (Date.now() - lastActive > 90_000 && nudges < 4) {
        nudges++;
        log("lead is idle, nudging", nudges);
        await page.getByTestId("composer").fill("Go ahead with the next step.");
        await page.keyboard.press("Enter");
        lastActive = Date.now();
      }
    }

    const missing = SHOTS.filter((n) => !taken.has(n));
    if (missing.length > 0) throw new Error(`missing screenshots: ${missing.join(", ")}`);
    for (const name of SHOTS) {
      const { width, height } = webpSize(fs.readFileSync(path.join(shotsDir, `${name}.webp`)));
      if (width % 2 !== 0 || height % 2 !== 0)
        throw new Error(`${name}.webp is ${width}x${height}, expected even sides`);
    }
    fs.mkdirSync(outDir, { recursive: true });
    for (const name of SHOTS)
      fs.copyFileSync(path.join(shotsDir, `${name}.webp`), path.join(outDir, `${name}.webp`));
    log("wrote", SHOTS.length, "screenshots to", outDir);
  } finally {
    await app?.close().catch(() => {});
    fs.rmSync(runDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`capture-pi-gui: ${err.stack ?? err.message}`);
  process.exit(1);
});
