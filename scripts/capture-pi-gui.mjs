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
  "workflow-plan",
  "workflow-board",
  "workflow-leads",
  "backlog",
  "mcp-servers",
];
const SIDEBAR_WIDTH = 400;
const TASK_PHASE_MS = 20 * 60_000;

const TASK_PROMPT =
  "formatPrice in src/price.js prints $12.5 instead of $12.50. Fix it so prices always show two decimals. " +
  'Call the task "Price decimals". Keep the discussion to one question, asked with ask_user, then move on to design. ' +
  "Keep the change to one scenario with one test.";

const WORKFLOW_PROMPT =
  "Run backlog task TASK-2 as an epic workflow. Use the subtasks' backlog dependencies as the edges and concurrency 2. Propose the plan right away.";

const WORKFLOW_TITLE = "Cart totals in cents";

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
  if (!piGuiDir) fail("PI_GUI_DIR is not set. Point it at a pi-gui checkout.");
  const dir = path.resolve(piGuiDir);
  if (!fs.existsSync(path.join(dir, "pnpm-lock.yaml"))) {
    fail(`${dir}/pnpm-lock.yaml not found. PI_GUI_DIR must point at a pi-gui checkout.`);
  }
  for (const cmd of ["pnpm", "git", "cwebp", "dwebp", "claude"]) {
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

function createDemoProject(runDir, tools) {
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
    path.join(demo, "src/cart.js"),
    [
      "export function cartTotal(items) {",
      "  return items.reduce((sum, item) => sum + item.price * item.qty, 0);",
      "}",
      "",
    ].join("\n"),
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
  run(tools.openspec, ["init", "--tools", "none", "--no-animation", "."], demo);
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
  run(tools.backlog, ["init", "tidy-cart", "--defaults", "--integration-mode", "none"], demo);
  // In this order, so the IDs are TASK-1, TASK-2, TASK-2.1 to TASK-2.3, TASK-3 and TASK-4.
  const tasks = [
    ["Show prices with two decimals", ["-l", "pricing", "--priority", "high"]],
    ["Cart totals in cents", ["-d", "Cart totals are exact and print with two decimals."]],
    [
      "Store item prices as integer cents",
      ["-p", "task-2", "--ac", "cartTotal returns an integer number of cents"],
    ],
    [
      "Show the cart total with two decimals",
      [
        "-p",
        "task-2",
        "--dep",
        "task-2.1",
        "--ac",
        "formatCartTotal prints the total with two decimals",
      ],
    ],
    [
      "Count items, not lines, in the cart badge",
      ["-p", "task-2", "--ac", "cartCount returns the sum of quantities"],
    ],
    ["Add a discount code field", ["-l", "checkout", "-s", "In Progress"]],
    ["Show a free shipping banner", ["-l", "cart", "-s", "Done"]],
  ];
  for (const [title, flags] of tasks) run(tools.backlog, ["task", "create", title, ...flags], demo);

  git(["add", "-A"]);
  git(["commit", "-qm", "Initial commit"]);
  const remote = path.join(runDir, "remote.git");
  git(["init", "-q", "--bare", remote], runDir);
  git(["remote", "add", "origin", remote]);
  git(["push", "-q", "-u", "origin", "main"]);
  return demo;
}

function buildEnv(runDir, demo, profileDir) {
  const env = { ...BASE_ENV };
  for (const key of Object.keys(env)) {
    if (key.startsWith("PI_") || key.startsWith("CLAUDE_") || key.endsWith("_API_KEY"))
      delete env[key];
  }
  delete env.ELECTRON_RUN_AS_NODE;
  Object.assign(env, {
    PI_APP_USER_DATA_DIR: profileDir,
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

  log("installing pi-gui dependencies");
  run("pnpm", ["--dir", piGuiDir, "install", "--frozen-lockfile"], piGuiDir);
  log("building pi-gui");
  run("pnpm", ["--dir", path.join(piGuiDir, "apps/desktop"), "run", "build"], piGuiDir);
  const toolsBin = path.join(piGuiDir, "apps/desktop/bundled-tools/node_modules/.bin");
  const tools = {
    openspec: path.join(toolsBin, "openspec"),
    backlog: path.join(toolsBin, "backlog"),
  };
  for (const [name, bin] of Object.entries(tools)) {
    if (!fs.existsSync(bin)) throw new Error(`the bundled ${name} is missing at ${bin}`);
  }
  const { _electron: electron } = requireFork("playwright");
  const electronPath = requireFork("electron");

  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-capture-"));
  const shotsDir = path.join(runDir, "shots");
  fs.mkdirSync(shotsDir);
  fs.mkdirSync(path.join(runDir, "agent"), { recursive: true, mode: 0o700 });
  const taken = new Set();
  let app;
  let page;

  async function launch(profileDir) {
    const launched = await electron.launch({
      executablePath: electronPath,
      args: [path.join(piGuiDir, "apps/desktop"), "--force-device-scale-factor=2"],
      cwd: path.join(piGuiDir, "apps/desktop"),
      env: buildEnv(runDir, demo, profileDir),
    });
    try {
      let win;
      for (let i = 0; i < 300 && !win; i++) {
        win = launched.windows().find((w) => w.url() && w.url() !== "about:blank");
        if (!win) await new Promise((r) => setTimeout(r, 100));
      }
      if (!win) throw new Error("the app window did not open");
      await win.waitForLoadState("domcontentloaded");
      await win.waitForFunction(() => Boolean(window.piApp), undefined, { timeout: 30_000 });
      await launched.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0]?.setContentSize(1440, 900),
      );
      await win.evaluate(
        (w) => localStorage.setItem("pi-gui.sidebar-width", String(w)),
        SIDEBAR_WIDTH,
      );
      await win.reload();
      await win.waitForFunction(() => Boolean(window.piApp), undefined, { timeout: 30_000 });
      await win.waitForTimeout(2000);
      const dpr = await win.evaluate(() => window.devicePixelRatio);
      if (dpr !== 2) throw new Error(`devicePixelRatio is ${dpr}, expected 2`);
      const probe = await win.evaluate(`(() => {
      const collect = ${collectText.toString()};
      const div = document.createElement("div");
      div.innerHTML = '<span>alpha</span><textarea placeholder="beta"></textarea><input title="gamma">';
      div.querySelector("textarea").value = "delta";
      return collect(div);
    })()`);
      if (!["alpha", "beta", "gamma", "delta"].every((w) => probe.includes(w))) {
        throw new Error("the personal-text collector missed rendered text");
      }
      return { app: launched, page: win };
    } catch (err) {
      await launched.close().catch(() => {});
      throw err;
    }
  }

  const windowText = () => page.evaluate(`(${collectText.toString()})(document.documentElement)`);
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

  // Opens Settings > MCP servers; optionally captures the rows, then switches off the OAuth servers.
  async function mcpServers(shoot) {
    await page.keyboard.press("Meta+,");
    const settings = page.getByTestId("settings-surface");
    await settings.waitFor({ timeout: 15_000 });
    await page.getByRole("button", { name: "MCP servers", exact: true }).click();
    await page.waitForTimeout(2500);
    const rows = settings.locator('[data-testid="mcp-server-row"]');
    const rowCount = await rows.count();
    if (rowCount !== 4) throw new Error(`expected 4 MCP server rows, found ${rowCount}`);
    if (shoot) {
      await capture("mcp-servers", { locators: [rows.first().locator("xpath=..")], pad: 0 });
    }
    for (const name of ["vercel", "cloudflare", "openrouter"]) {
      await settings
        .locator(`[data-testid="mcp-server-row"][data-server-name="${name}"]`)
        .getByRole("switch")
        .click();
    }
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Back to app" }).click();
  }

  async function openNewThread(environment) {
    await page.locator(".sidebar").getByRole("button", { name: "New thread", exact: true }).click();
    await page.getByTestId("new-thread-project-picker").click();
    await page
      .getByRole("menu", { name: "Project" })
      .getByRole("menuitemradio", { name: "tidy-cart", exact: true })
      .click();
    await page.getByRole("button", { name: environment, exact: true }).click();
  }

  let demo;
  try {
    demo = createDemoProject(runDir, tools);
    fs.writeFileSync(
      path.join(runDir, "agent/settings.json"),
      JSON.stringify({
        defaultProvider: "claude-bridge",
        defaultModel: "claude-sonnet-5-5",
        defaultThinkingLevel: "low",
      }),
    );

    // Phase 1: one Spec task, up to its design approval.
    ({ app, page } = await launch(path.join(runDir, "profile-task")));
    await mcpServers(false);

    await openNewThread("Worktree");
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

    const card = page.locator("[data-question-card]");
    const send = page.getByTestId("send");
    const t0 = Date.now();
    let lastActive = Date.now();
    let nudges = 0;
    while (!taken.has("design-approval")) {
      if (Date.now() - t0 > TASK_PHASE_MS)
        throw new Error("the task did not reach its design approval in 20 minutes");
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
        } else {
          if (!taken.has("question-card"))
            await capture("question-card", { locators: [c], pad: 6 });
          await c.getByRole("button").first().click();
        }
        lastActive = Date.now();
        continue;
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
    await app.close();
    app = undefined;

    // Phase 2: one epic workflow, until a subtask's design waits for approval.
    ({ app, page } = await launch(path.join(runDir, "profile-workflow")));
    await mcpServers(true);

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

    await openNewThread("Local");
    await page.getByLabel("New thread prompt").fill(WORKFLOW_PROMPT);
    await page.getByRole("button", { name: "Start thread" }).click();

    const planCard = page
      .locator("[data-question-card]")
      .filter({ hasText: "Run TASK-2 as a workflow?" })
      .first();
    await planCard.waitFor({ timeout: 10 * 60_000 });
    await page.waitForTimeout(1500);
    const planText = await planCard.innerText();
    for (const needed of ["Concurrency: 2", "TASK-2.1", "TASK-2.2", "TASK-2.3"]) {
      if (!planText.includes(needed)) throw new Error(`the workflow plan card lacks "${needed}"`);
    }
    await capture("workflow-plan", { locators: [planCard], pad: 6 });
    await planCard.getByRole("button", { name: "Confirm", exact: true }).click();

    // A profile without credentials has no title model, so the thread keeps "New thread".
    await page.evaluate(async (title) => {
      const state = await window.piApp.getState();
      await window.piApp.renameSession(
        { workspaceId: state.selectedWorkspaceId, sessionId: state.selectedSessionId },
        title,
      );
    }, WORKFLOW_TITLE);
    const workflowRow = page.locator(".session-row", {
      has: page.locator(".session-row__workflow"),
    });
    await workflowRow
      .locator(".session-row__title", { hasText: WORKFLOW_TITLE })
      .first()
      .waitFor({ timeout: 10_000 })
      .catch(() => {
        throw new Error(`the workflow thread is not titled "${WORKFLOW_TITLE}"`);
      });

    const board = page.getByTestId("workflow-board");
    const boardDeadline = Date.now() + 3 * 60_000;
    const boardState = async () =>
      page.evaluate(() => {
        const b = document.querySelector('[data-testid="workflow-board"]');
        if (!b) return null;
        const status = (id) =>
          [...b.querySelectorAll('[data-testid="workflow-row"]')]
            .find((r) => r.querySelector(".workflow-board__id")?.textContent.trim() === id)
            ?.getAttribute("data-status") ?? null;
        return {
          steps: b.querySelectorAll('[data-testid="workflow-step"]').length,
          s1: status("TASK-2.1"),
          s2: status("TASK-2.2"),
          s3: status("TASK-2.3"),
        };
      });
    let st = null;
    for (;;) {
      st = await boardState();
      if (st && st.steps === 2 && st.s1 === "running" && st.s3 === "running" && st.s2 === "waiting")
        break;
      if (Date.now() > boardDeadline)
        throw new Error(
          `the workflow board did not show the expected start: ${JSON.stringify(st)}`,
        );
      await page.waitForTimeout(1000);
    }
    await page.waitForTimeout(2000);
    await capture("workflow-board", { locators: [board], pad: 0 });

    const relayed = page
      .locator("[data-question-card]")
      .filter({ has: page.getByTestId("question-card-subtask") });
    const leadsDeadline = Date.now() + 20 * 60_000;
    for (;;) {
      const summary = await page
        .getByTestId("workflow-summary")
        .innerText()
        .catch(() => "");
      if (summary.includes("needs you") && (await relayed.count()) > 0) break;
      if (Date.now() > leadsDeadline)
        throw new Error("no subtask design waited for approval in 20 minutes");
      await page.waitForTimeout(3000);
    }

    for (let i = 0; i < 10; i++) {
      const toggle = page.getByRole("button", { name: /^Expand children of / }).first();
      if ((await toggle.count()) === 0) break;
      await toggle.click();
      await page.waitForTimeout(800);
    }
    await page.mouse.move(900, 450);
    await page.waitForTimeout(1500);
    const leadCount = await page
      .locator(".session-row", { has: page.locator(".session-row__stage") })
      .count();
    const designerCount = await page
      .locator(".session-row__title")
      .evaluateAll(
        (els) => els.filter((el) => el.textContent.trim().startsWith("Designer:")).length,
      );
    if (leadCount !== 2 || designerCount !== 2) {
      throw new Error("the sidebar does not show one Designer thread per lead");
    }
    const sessionRows = page.locator(".session-row");
    await capture("workflow-leads", {
      locators: [sessionRows.first(), sessionRows.last()],
      fixedClip: ([first, last]) => ({
        x0: 0,
        y0: first.y - 4,
        x1: SIDEBAR_WIDTH,
        y1: last.y + last.height + 12,
      }),
    });
    await capture("hero");
    await app.close();
    app = undefined;

    const missing = SHOTS.filter((n) => !taken.has(n));
    if (missing.length > 0) throw new Error(`missing screenshots: ${missing.join(", ")}`);
    for (const name of SHOTS) {
      const { width, height } = webpSize(fs.readFileSync(path.join(shotsDir, `${name}.webp`)));
      if (width % 2 !== 0 || height % 2 !== 0)
        throw new Error(`${name}.webp is ${width}x${height}, expected even sides`);
    }
    fs.mkdirSync(outDir, { recursive: true });
    if (path.resolve(outDir) === path.join(repoRoot, "src/img/pi-gui")) {
      for (const file of fs.readdirSync(outDir)) {
        if (file.endsWith(".webp") && !SHOTS.includes(file.slice(0, -5))) {
          fs.rmSync(path.join(outDir, file));
        }
      }
    }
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
