# Design

## Context

- The site is Eleventy 3 with plain CSS. `src/en/pi-gui/index.njk` builds to `/en/pi-gui/`. `src/en/en.json` gives every English page `lang: "en"`. `src/css` and `src/img` are copied to the output as they are.
- `npm test` runs the build, link, page, image, WebP size and capture helper tests. The pre-commit hook runs `npm test`. CI only builds and deploys on pushes to `main`; it runs no tests.
- The page, its tests and its capture script exist on this branch from the first build and two review rounds. This rework changes the page structure, the copy, the screenshot set, the capture run and the page test.
- The fork lives at `~/Projects/pi-gui` on branch `jk`. On 2026-12-12 it was level with `origin/jk` plus 3 local commits, 1,876 non-merge commits ahead of `upstream/main`, 891 of them since 2026-12-08. Its default branch `main` equals upstream `main`. It has no GitHub releases.
- `upstream/main` is the local ref `faf8edd6` (commit date 2026-10-28), last fetched on 2026-12-05. A new fetch failed on 2026-12-12. Every "fork-only" claim was checked against that ref, so upstream work after 2026-12-05 is not covered.
- The fork now bundles `openspec` 2.3.0 and `backlog.md` 1.57.4 (`apps/desktop/bundled-tools/`). `pnpm build` and `pnpm dev` install them; the app runs them by absolute path, and threads find them first on `PATH`.
- The fork's `node_modules` was stale on 2026-12-12: the build failed on a missing `mermaid` import until `pnpm install --frozen-lockfile` ran.

## Goals / Non-Goals

**Goals:**

- One English product page that leads with two features of equal rank, the built-in AI-native SDLC first and epic workflows second, where every claim is a fork-only behaviour checked against the fork's code and specs.
- Real 2x screenshots of each lead feature, made by a private, repeatable capture that keeps Claude plan use low.
- Page checks that count only what a browser renders, and that catch a stylesheet loaded in any way.

**Non-Goals:**

- No Latvian or French version of the page.
- No screenshots of the build, pr, review and monitor stages, or of a merged workflow subtask. They need a GitHub repository (Decision 8). The page describes them in text.
- No video, no dark-mode images, no change to CI.

## Decisions

### 1. URL and files

The page is `src/en/pi-gui/index.njk` and builds to `/en/pi-gui/`. RULES.md puts all content in locale folders.

### 2. Own layout and stylesheet

The page uses `src/_includes/layouts/pi-gui.njk` and `src/css/pi-gui.css`, as built. The layout is a full HTML document with `<html lang="{{ lang }}">`, `<title>`, `<meta name="description">`, `<meta name="robots" content="noindex">` (Decision 5), one `<link rel="stylesheet" href="/css/pi-gui.css">` and no other stylesheet, `<body data-layout="pi-gui">`, a slim top bar linking to `/en/`, `<main>` and the site footer text.

The rework adds one block to the stylesheet: the hero's two pillar links. They sit side by side above 900 px and stacked below. Each is a card with a 1px border `#e3e3df`, radius 12px, padding 1.25rem, a bold title line and a muted text line. On hover the border takes the accent colour. The stylesheet must not use `display: none` or `visibility: hidden` anywhere (the layout scenario checks this), so nothing on the page can be hidden by a CSS rule.

### 3. The product name lives in one data file

`src/_data/piGui.json` holds `name`, `repoUrl`, `cloneUrl` and `branch`, unchanged. The page copy uses `{{ piGui.name }}` wherever the copy below says `NAME`.

### 4. Where the copy lives

The page copy stays in `src/en/pi-gui/index.njk`. While the page is unlisted (Decision 5) it has no i18n strings of its own.

### 5. Unlisted until the launch

Merging to `main` publishes the site on GitHub Pages, which has no preview copies. The user chose to merge now and publish the page unlisted: it is reachable at `/en/pi-gui/` for anyone who has the URL, nothing on the site links to it, and search engines are asked to skip it. The home page links come back in a later launch pass, together with the rename.

- The English, Latvian and French home pages and the three i18n files go back to their content on `origin/main`. This removes the three list items and the `pigui_description` key, which nothing else uses (checked with `grep`), so no unused string is left behind (RULES.md: no TODO debt).
- The pi-gui layout adds `<meta name="robots" content="noindex" />` right after its description `meta`. No other layout has it. The layout allowlist (Decision 10) already allows `name` and `content` on `meta`, so it needs no change; a scratch build with the new `meta` passed the `layout` and `content` sections as they are (Spike U).
- The build makes no sitemap, feed, `robots.txt` or index of pages today: `eleventy.config.js` has only the two article collections, and the home pages list only articles. The `unlisted` check keeps it that way by allowing only `.html`, `.css`, `.webp` and `.png` files and `CNAME` in `_site/`. A `robots.txt` with a `Disallow` line is not used, because it would name the page's URL in a public file.
- The page copy has no text that assumes a link from the home pages. Its top bar links to `/en/`, which is allowed: the rule is about links to the page, not from it.

### 6. Images

- Format and sizes as built: lossy WebP from `cwebp -quiet -q 88 -m 6 -metadata none`, taken at device pixel ratio 2, shown at half size through `src/_data/piGuiImages.js` and the page's `shot` macro. The hero image is eager; the others are lazy.
- Folder `src/img/pi-gui/`. The new set has nine files. `workers.webp` is deleted: it needed the build stage, which the capture no longer reaches (Decision 8), and `workflow-leads.webp` shows roles, stages and model marks instead.
- Alt text:
  - `hero.webp`: "An epic running as a workflow. The workflow thread shows the board summary and a design approval card that a subtask's lead sent there. In the sidebar, the subtask leads sit under the workflow thread, each with its lifecycle stage."
  - `task-kind.webp`: "The New thread screen with Worktree selected and the choice between a Spec task and a Plan task."
  - `question-card.webp`: "A question from the lead agent, shown as a card in the thread with its context, two options and the recommended option first."
  - `design-approval.webp`: "The design approval card on its Specs tab, with a scenario expanded to show the command that verifies it."
  - `workflow-plan.webp`: "The card that asks to run an epic as a workflow, with a table of its subtasks, what each one waits on, and the concurrency."
  - `workflow-board.webp`: "The workflow board with the subtasks grouped into two steps. Two subtasks are running, and the third waits on one of them."
  - `workflow-leads.webp`: "The sidebar with the workflow thread and, nested under it, the lead of each running subtask with its stage badge and its Designer thread."
  - `backlog.webp`: "The Backlog view with a project's Backlog.md tasks on a board grouped by status."
  - `mcp-servers.webp`: "Settings listing the bundled MCP servers, with a Sign in button for each server that needs one."

### 7. The capture script

`scripts/capture-pi-gui.mjs` stays in this repository and keeps its helpers: `run()`, `withoutGitEnv()`, `collectText()` with the in-page self-check, `findPersonalText()`, the `capture()` function with clip rounding and `cwebp`, the "write all or nothing" output step, and the deletion of the run folder in `finally`. It takes Playwright and Electron from the fork checkout. What changes:

#### Prerequisites

The script fails with a clear message, before it builds anything, when any of these is missing: `PI_GUI_DIR`, `$PI_GUI_DIR/pnpm-lock.yaml`, the commands `pnpm`, `git`, `cwebp`, `dwebp` and `claude` on `PATH`, or a Claude Code login. It no longer needs `openspec` or `backlog` on `PATH`.

#### Install and build

1. `pnpm --dir "$PI_GUI_DIR" install --frozen-lockfile`. The checkout's dependencies change with every pull, and a stale install fails the build (Context).
2. `pnpm --dir "$PI_GUI_DIR/apps/desktop" run build`.
3. Fail unless `$PI_GUI_DIR/apps/desktop/bundled-tools/node_modules/.bin/openspec` and `.../backlog` exist. The demo setup uses these two programs, the same versions the app runs.

#### Demo project

The run folder (from `fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-capture-"))`) holds `profile-task/`, `profile-workflow/`, `agent/`, `code/tidy-cart/`, `remote.git/` and `shots/`. `code/tidy-cart` is committed as `Demo <demo@example.com>` with `GIT_CONFIG_GLOBAL=/dev/null`:

- `package.json`, `README.md`, `src/price.js` and `test/price.test.js` as built.
- New `src/cart.js`: `export function cartTotal(items) {`, `  return items.reduce((sum, item) => sum + item.price * item.qty, 0);`, `}`.
- `openspec init --tools none --no-animation .` and `AGENTS.md` with the lifecycle block, as built, but with the bundled `openspec`.
- `backlog init tidy-cart --defaults --integration-mode none` with the bundled `backlog`, then these tasks in this order, so their IDs are fixed:
  1. TASK-1 "Show prices with two decimals" (`-l pricing --priority high`).
  2. TASK-2 "Cart totals in cents" (`-d "Cart totals are exact and print with two decimals."`). This is the epic.
  3. TASK-2.1 "Store item prices as integer cents" (`-p task-2 --ac "cartTotal returns an integer number of cents"`).
  4. TASK-2.2 "Show the cart total with two decimals" (`-p task-2 --dep task-2.1 --ac "formatCartTotal prints the total with two decimals"`).
  5. TASK-2.3 "Count items, not lines, in the cart badge" (`-p task-2 --ac "cartCount returns the sum of quantities"`).
  6. TASK-3 "Add a discount code field" (`-l checkout -s "In Progress"`).
  7. TASK-4 "Show a free shipping banner" (`-l cart -s Done`).
- `git init -q -b main`, commit, `git init -q --bare remote.git`, `git remote add origin <remote.git>`, `git push -q -u origin main`. Workflow leads branch from `origin/main`, so the bare remote is required.

#### Agent folder and environment

`agent/settings.json`: `{ "defaultProvider": "claude-bridge", "defaultModel": "claude-sonnet-5-5", "defaultThinkingLevel": "low" }`. Task leads and the workflow thread have no role brief, so they run on this default model; briefed roles (the designer, the gate check) still run on their role model, Claude Opus (Spike O). This keeps the run cheap. No `auth.json` is written. The environment is built as now (`withoutGitEnv`, no `PI_*`, `CLAUDE_*` or `*_API_KEY`, no `ELECTRON_RUN_AS_NODE`, demo git identity), with `PI_APP_USER_DATA_DIR` set to the phase's profile folder.

#### Launch

A function `launch(profileDir)` does what the script does today: `_electron.launch(...)` with `--force-device-scale-factor=2`, the first real window, `window.piApp`, `setContentSize(1440, 900)`, `localStorage["pi-gui.sidebar-width"] = "400"` (was 340, so lead titles are readable), reload, and the `devicePixelRatio === 2` and `collectText` self-checks. It returns `{ app, page }`. Each phase launches its own profile and closes it with `app.close()` at its end, so the workflow phase's sidebar shows no thread from the task phase. If any step after `_electron.launch` throws, `launch` closes the app before it rethrows, so no Electron process is left open.

#### Phase 1: one Spec task (profile `profile-task/`)

1. Open Settings, MCP servers, and switch off `vercel`, `cloudflare` and `openrouter`, so no sign-in card blocks sending. No capture here.
2. `task-kind.webp` as built, with the task prompt below.
3. Drive the task as built: the first question card becomes `question-card.webp`, and each question is answered with its first button. When the design approval card appears: click the `Specs` tab, click "Expand all", require `Verified by` in the card text, capture `design-approval.webp`, and end the phase. Do not confirm: nothing past design is needed. Nudge an idle lead as built. Fail after 20 minutes.
4. `app.close()`.

Task prompt, unchanged:

> formatPrice in src/price.js prints $12.5 instead of $12.50. Fix it so prices always show two decimals. Call the task "Price decimals". Keep the discussion to one question, asked with ask_user, then move on to design. Keep the change to one scenario with one test.

#### Phase 2: one epic workflow (profile `profile-workflow/`)

1. `mcp-servers.webp` as built (Settings, MCP servers, clip to the server rows), then switch off the three OAuth servers and go back to the app.
2. `backlog.webp` as built (Backlog view, board layout).
3. Click the sidebar's "New thread", pick `tidy-cart`, click "Local", fill the prompt below, click "Start thread".
4. Wait at most 10 minutes for a `[data-question-card]` whose text contains "Run TASK-2 as a workflow?". Fail unless its text also contains "Concurrency: 2", "TASK-2.1", "TASK-2.2" and "TASK-2.3". Capture `workflow-plan.webp` (the card box, padded by 6 px). Click its "Confirm" button.
5. Rename the workflow thread, because a profile without an `auth.json` has no title model and keeps "New thread" (`thread-auto-title` spec, Spike P): in the page, read `window.piApp.getState()` and call `window.piApp.renameSession({ workspaceId: state.selectedWorkspaceId, sessionId: state.selectedSessionId }, "Cart totals in cents")`. This is the app's own rename action. Fail unless the sidebar row that holds `.session-row__workflow` has the title "Cart totals in cents" within 10 s.
6. Wait at most 3 minutes until `getByTestId("workflow-board")` holds exactly two `workflow-step` elements, the `workflow-row` elements containing "TASK-2.1" and "TASK-2.3" have `data-status="running"`, and the row containing "TASK-2.2" has `data-status="waiting"`. Fail when the board shows anything else. Wait 2 s and capture `workflow-board.webp`, clipped to the board's box with no padding. This must happen before any relayed card opens, because an open card shrinks the board to its summary line (Spike N).
7. Wait at most 20 minutes until `getByTestId("workflow-summary")` contains "needs you" and the thread shows a `[data-question-card]` holding `[data-testid="question-card-subtask"]`. Fail on timeout.
8. Expand the tree: up to 10 times, click the first button whose name starts with "Expand children of", waiting 800 ms after each, and stop when there is none. Move the mouse to (900, 450). Wait 1.5 s.
9. Fail with "the sidebar does not show one Designer thread per lead" unless exactly 2 `.session-row` elements hold a `.session-row__stage` and exactly 2 have a `.session-row__title` that starts with `Designer:`. Then capture `workflow-leads.webp`: x from 0 to 400, y from 4 px above the top of the first `.session-row` to 12 px below the bottom of the last `.session-row`.
10. Capture `hero.webp`: the full window.
11. `app.close()`. Do not answer the relayed cards: nothing past design is needed.

Workflow prompt:

> Run backlog task TASK-2 as an epic workflow. Use the subtasks' backlog dependencies as the edges and concurrency 2. Propose the plan right away.

#### Output

After phase 2, all nine images must exist and have even sides (`webpSize`). The script copies them to `--out <dir>` (default `src/img/pi-gui/`), and when the output is `src/img/pi-gui/`, it first deletes every `.webp` there that is not one of the nine, so the folder holds exactly the new set.

### 8. What the run reaches

A single task stops at its design approval. The workflow stops when its first designs wait for approval. Nothing is built or merged: the pr stage and a workflow merge need `gh pr create` against a GitHub repository, and a throwaway GitHub repository would show the user's account and needs the user's approval to create. The page describes build, pr, review, monitor and workflow merges in text only.

### 9. Personal-text check

As built: `personalIdentity()`, `findPersonalText()`, and `collectText()`, which collects the whole window's text, form values, `placeholder`, `title`, `alt`, `aria-label` and `value` attributes and open shadow roots. The capture runs it before every screenshot. The test covers both functions.

### 10. Page test

`test/pi-gui-page.test.js [content|layout|images|unlisted]` deletes `_site/` and then builds the site, so files left from earlier builds cannot affect it. It parses the built HTML with `parse5` 7.x, as built. The rework closes two classes of gap the reviewer found.

**Rendered content.** One predicate decides what renders, and both the element walk and the text walk use it, so hidden text inside a visible element no longer counts. `isRendered(node)` is false for comments, for the elements `script`, `style`, `template`, `noscript` and `textarea`, for any element with a `hidden` attribute, and for any element whose `style` attribute, lowercased and with all whitespace removed, contains `display:none` or `visibility:hidden`. `renderedElements(root)` walks `childNodes` depth first and skips every node that is not rendered, with its subtree. `textOf(node)` joins the `#text` values under `node` reached by the same walk, then trims. `template` content lives in `node.content` in parse5, so neither walk reaches it. A CSS rule in a stylesheet can also hide content. A parser cannot evaluate CSS, so the layout scenario instead forbids `display: none` and `visibility: hidden` in `pi-gui.css`.

**Stylesheets and image paths: an allowlist, not a model of the browser.** Earlier versions tried to find every way a page could load a stylesheet or move an image, and each version missed a new case (review rounds after the redesign: `noscript`, `@import` without a space, end of input, CRLF continuations, `<base>`). The check now permits only what the pages use, so anything new fails by default. The functions are in `reference/allowlist.js` in this change:

- `allElements(root)` walks every element, including `template` content (`node.content`) and subtrees that do not render.
- `ELEMENTS` and `ATTRS`: the elements `html`, `head`, `meta`, `title`, `link`, `body`, `header`, `nav`, `div`, `a`, `main`, `section`, `article`, `p`, `h1`, `h2`, `h3`, `strong`, `em`, `span`, `ul`, `li`, `img`, `pre`, `code`, `footer` and `br`. Every element may have `class` and `id`; besides these only `lang` on `html`, `charset`, `name` and `content` on `meta`, `rel` and `href` on `link`, `data-layout` on `body`, `href`, `rel` and `target` on `a`, and `src`, `alt`, `width`, `height`, `loading` and `decoding` on `img`. This set was read from the four built pages (Spike T).
- `pageProblems(html, sheet)` lists every element not in `ELEMENTS`, every attribute not allowed on its element, and a problem unless the page has exactly one `link` whose attributes are exactly `rel="stylesheet"` and `href=<sheet>` (decoded values, compared as exact strings).
- `cssProblems(css, kind)`: any backslash is a problem, so no CSS escape and no line continuation exists. For `kind` "site" (`style.css`), each line (split on CRLF, CR, LF or form feed) that contains `@import` must match `^@import url\("https://fonts\.googleapis\.com/[^"]*"\);$`, and those lines are then left out. In the rest, every `@` must start `@media` followed by a space or `(`. For `kind` "pi-gui", there is no import exception, and `display:none` or `visibility:hidden` (spaces removed, lowercased) is a problem too. The `@` loop is a plain `indexOf` walk, so it always ends.

Without `base`, `script`, `style`, `noscript`, `template`, `svg` and with one fixed `link`, the page loads exactly one stylesheet. That stylesheet has no `@import` (the pi-gui page) or only the Google Fonts one (the home pages), so the pi-gui page cannot load `style.css` and the home pages cannot load `pi-gui.css`. Image paths follow the same idea: `imageName(src)` returns a name only for the exact form `/img/pi-gui/<name>.webp` (`^/img/pi-gui/([a-z0-9-]+\.webp)$`), and the images section also fails when the page has a `base` element. `scripts/css-imports.js` and the two-pass parse are deleted.

The other absence checks use the same document walk: no element in `allElements` of a home page has a `data-layout` attribute (parse5 lowercases attribute names), and for the em dash, the raw file and every text value and attribute value in the whole document (including `template` content) contain no U+2014.

The `selfCheck()` runs on fixtures before any section and exits 1 on the first mismatch. It keeps the round 2 fixture and adds:

- `<h3><span hidden>Maintain</span></h3><h3 style="Display : None">K</h3><h3 style="visibility:hidden">M</h3><h3>L<script>"x"</script><style>.x{}</style></h3>`: the rendered `h3` texts are exactly `["", "L"]`.
- `<div><template><p data-layout="x"></p></template></div>` is found to have a `data-layout` attribute.
- `<p title="&#8212;">x</p>` is found to contain U+2014.
- The allowlist fixtures and `imageName` cases of tasks.md 11.1 and 11.2. They include every reviewer reproduction from all review rounds: entity-encoded, relative, percent-encoded and second `link` elements, `style` with `@import` in several forms, `template`, `noscript` in head and body, `base`, `http-equiv`, `script`, `svg`, a `style` attribute, `srcset`, `picture`, `iframe`, `textarea`, and stylesheets with escapes, a backslash before CRLF, a lone `@`, and a foreign `@import`.

The sections follow the scenarios. `content` builds the outline from the rendered `h1`, `h2` and `h3` elements in document order and compares it with the expected lists. `images` walks the rendered elements in document order: `hero.webp` must come before the first `h2`, and each feature image must be the first `img` after its heading and before the next `h2` or `h3`. Every image name comes from `imageName(src)`, which accepts only the exact form `/img/pi-gui/<name>.webp`; anything else gives no name and fails.

`test/pi-gui-images.test.js` and `scripts/capture-pi-gui.mjs` change their list of names to the nine images. The image test keeps its `dwebp` decode.

`test/no-emdash.test.js` (new, CommonJS) covers the two repository-wide rules that `scripts/no-emdash.js` and `.prettierignore` were changed for:

- It first writes `a \u2014 b` to a file in a folder from `fs.mkdtempSync(path.join(os.tmpdir(), "no-emdash-"))`, runs its own scan function on that folder, and exits 1 unless the scan reports that file. Then it deletes the folder.
- It then scans `src`, `scripts`, `test` and `openspec` under the repository root. It exits 1 when one of them does not exist. It walks each folder recursively, skips files ending in `.png`, `.webp`, `.jpg`, `.jpeg`, `.gif` or `.ico` (letter case ignored), reads every other file as UTF-8, and reports `<path>:<line>` for each line that contains U+2014. It exits 1 when it reports anything.
- The test file writes the character only as the escape `\u2014`, so it does not match itself.

`package.json` `test` adds `&& node test/no-emdash.test.js` at the end. Prettier stays out of `npm test`; the scenario runs `npx prettier --check .` itself.

Two more plain Node tests (CommonJS) cover the lifecycle setup files and the docs. Each takes an optional repository root as its first argument, defaulting to the folder above `test/`, so it can be run on a scratch copy. Each prints one line per check and exits 1 on any failure. Neither is added to `npm test`.

- `test/agent-instructions.test.js`: `fs.lstatSync("CLAUDE.md").isSymbolicLink()` and `fs.readlinkSync` must give exactly `AGENTS.md`. `AGENTS.md` must exist and not be a link. The text from `<!-- lifecycle:start -->` up to `<!-- lifecycle:end -->` must exist (start before end), must have the line `## OpenSpec` (`/^## OpenSpec$/m`), and must contain `` `openspec/changes/` `` and `` `openspec/specs/` ``. A missing file is a failed check, not a crash.
- `test/docs.test.js`: `section(text, heading)` returns the lines after the exact line `heading` up to the next line that starts with `## `, or `""` when the heading is missing. The `## pi-gui Page` section of `README.md` must contain `src/en/pi-gui/index.njk`, `src/_data/piGui.json`, `PI_GUI_DIR=`, `npm run capture:pi-gui`, `pnpm install --frozen-lockfile` and `dwebp`. `JSON.parse(package.json).scripts["capture:pi-gui"]` must be exactly `node scripts/capture-pi-gui.mjs`. The `## Invariants` section of `TESTLOG.md` must contain `/en/pi-gui/` and each of the nine image names.

Spike S (2026-12-12): prototypes of both tests are in `/tmp/pigui-r3/ai/`. `agent-instructions.test.js` passed on the repository and exited 1 on each of seven scratch copies: `CLAUDE.md` a copy, a link to `README.md`, missing; `AGENTS.md` without the end marker, with `openspec/spec/` instead of `openspec/specs/`, with the section moved outside the markers, missing. `docs.test.js` exits 1 on the repository today (10 failed checks: the README and test log still describe seven images and no install step, which tasks 9.4 and 9.6 fix), passed on a scratch copy with the expected text, and exited 1 when one image name, the install step or the npm script was removed.

### 11. Fork-only claims

Every claim on the page was checked in the fork's specs and code, and checked absent from `upstream/main` with `git grep` (Spike K).

- Added as lead feature 2: epic workflows (`epic-workflow` spec: plan card, runner, board, relayed questions and cards, standing merge approval, archive of finished leads, plan changes on a card) and turn slots (`turn-slots`: by default at most 5 agent turns at once).
- Added to lead feature 1: contract amendments in review (`contract-amendments`), the monitor gate re-running checks on the final code (`review-gate`), and the backlog task closing on done (`backlog-task-close`).
- Changed: "Try It" no longer asks for `openspec`, because the app bundles it and Backlog.md (`bundled-cli-tools`). The backlog section says that Start thread fills in a new thread, because it no longer sends anything (`backlog-viewer`). The merge text now separates single tasks (a merge card) from workflow leads (a standing approval). The roles text names the designer and gate on Claude Opus and the implementer on Claude Sonnet, and still makes no claim about the lead's model, which follows the thread's model (Spike O).
- Dropped as screenshots: the build stage with its implementer (`workers.webp`), to keep the capture cheap.
- Left out, fork-only but not part of the two lead features, or switched off by default: project script runs, the task summary card, Mermaid diagrams, sidebar quick answers and the base branch sync chip (both experimental and off by default), the load pause, and the many speed and robustness changes.
- Still not claimed, because upstream has them: child threads, nested child rows, worktree threads, scheduled tasks and MCP settings.

## Page Copy

Headings use Title Case. `NAME` means `{{ piGui.name }}`. Links are in brackets. This copy replaces the whole page body.

Front matter: `layout: layouts/pi-gui.njk`, `title: "NAME - An AI-Native SDLC and Epic Workflows"`, `description: "NAME is a desktop app for the pi coding agent. In a project set up for its task lifecycle, it holds each worktree task to an AI-native SDLC, and it runs whole epics as workflows."`

### Hero (`section` with class `hero`)

- Eyebrow: "A fork of pi-gui"
- `h1`: NAME
- Lead: "An AI-native SDLC, enforced by the app. Whole epics, run as one workflow."
- Text: "NAME is a desktop app for the pi coding agent. In a project set up for its task lifecycle, it holds each task you start in a worktree to the stages and gates of an AI-native SDLC. It can also run a whole epic of such tasks from one approval. Agents do the work. You make the calls that need judgment."
- Two pillar links, in this order:
  - [#sdlc] title "An AI-Native SDLC, Built In", text "Each lifecycle task moves through stages and gates. It does not move to build before you approve its contract."
  - [#workflows] title "Whole Epics, Run as Workflows", text "Approve a plan for a Backlog.md epic once. A subtask gets its own lead after the subtasks it waits on are merged, when the workflow has a free slot."
  - Markup: `<a class="pillar" href="#sdlc"><strong>...</strong><span>...</span></a>`. The titles are not headings.
- Buttons: "Get the Source" [repoUrl], "Read the Playbook" [playbook URL].
- Image: `hero.webp`, eager.

### h2 "Code Is No Longer the Bottleneck"

"Agents now write code faster than a team can plan, review, test and ship it. Anthropic's playbook [The AI-native SDLC](playbook URL) says the bottleneck moves to the stages around the build, so the controls have to keep pace with the agents while humans stay in the loop."

"NAME answers with two features. The task lifecycle keeps the controls in step with the agents on each task it runs. Epic workflows let one person run many such tasks at once, and the leads' cards that need that person show in one thread."

### h2 "An AI-Native SDLC, Built In" (`id="sdlc"`)

Intro: "In a project set up for the task lifecycle, each task you start in its own worktree has a stage: discuss, design, build, pr, review, monitor or done. A task moves forward one stage at a time and cannot skip a stage, except that its lead can end it early as completed or closed. From design on, each step forward passes a gate, and you approve what needs a person. In a Spec task, the contract is an OpenSpec change in the task's worktree, and the gates refuse to move on while it is not committed and pushed, so the pull request carries the intent, the checks and the code together."

- h3 "Start Every Task as a Spec or a Plan" + `task-kind.webp`: "In a project that uses the lifecycle, start a thread in its own git worktree and choose its kind. A Spec task changes behaviour and gets an OpenSpec change with checked scenarios. A Plan task works like plan mode: you read and approve a plan before the task moves to build."
- h3 "Questions Arrive as Cards" + `question-card.webp`: "When a lifecycle agent needs a decision, it asks with a card in the thread, not a modal. It is told to give the context, the options and the one it recommends. Click an option or type your own answer. The sidebar marks each thread that waits for you."
- h3 "You Approve the Contract" + `design-approval.webp`: "In a Spec task, moving to build shows the design as a card, with a tab for the proposal and one for the specs, plus a tab for the design document when the change has one. Expand a scenario to see the command that verifies it. In a Plan task, the card shows the whole plan instead. The task does not move to build until you confirm. If the contract has to change during review, the lead can record the change without leaving review, and you approve it on a card that shows only what changed since your approval."

### h2 "Whole Epics, Run as Workflows" (`id="workflows"`)

Intro: "An epic is a Backlog.md parent task with subtasks. Ask a thread in the project to run it as a workflow, and that thread becomes the epic's workflow thread. From then on, plain code, not a model, decides when each subtask starts."

- h3 "One Approval Starts the Epic" + `workflow-plan.webp`: "The agent proposes a plan: which subtask waits on which, and how many run at once. You see the plan on one card, and nothing starts until you confirm. Later changes to the plan wait for your approval on another card."
- h3 "A Board Shows Every Subtask" + `workflow-board.webp`: "The workflow thread shows a board. Subtasks are grouped into steps by what they wait on, and each row says Running, Needs you, Waiting on, Ready - queued, Blocked, Done or Failed. A summary counts what is done and how many slots are in use, and a banner lists each subtask that needs you or failed. When several leads' Spec designs wait for approval, one button approves them all."
- h3 "Each Subtask Gets Its Own Lead" + `workflow-leads.webp`: "While the workflow thread is not archived, a subtask gets a normal task lead once every subtask it waits on is merged and the workflow has a free slot. If the lead cannot start, the subtask fails. The lead starts in a new worktree, branched from the newest commit of the base branch on origin. It runs the full lifecycle and sits under the workflow thread in the sidebar. The workflow agent answers the leads' questions, and it is told to ask you when it should not decide alone. Each answer shows in the workflow thread with who decided and why. Cards that need you, such as design approvals, show in the workflow thread with the subtask's name."

  "Once a lead's pull request is ready, has no conflicts and no failing or pending checks, and its review has no open blocking finding, the app tells the lead to merge it on the standing approval you gave the plan. Once a merged lead is idle, the app archives it with its workers. A lead that ends as completed, because its work is already on the base branch, counts as merged: the subtasks that wait on it can start, and the workflow thread is told. A subtask fails when its lead is closed or cannot start. The subtasks that wait on it stay blocked, and the workflow thread is told to check with you. They stay blocked until that lead reaches done without being closed, or until you approve a change to the plan. The app also limits turns that agents, workflows and schedules start. By default, such a turn waits while all five slots are in use across the app, and it starts on its own when a slot frees up. A turn that waits for your answer to a question holds no slot. You can change the number, or switch the limit off, in Settings > Agent turns. Turns you start yourself do not wait, and they count toward the limit."

### h2 "The Playbook, Stage by Stage"

Intro: "How the playbook's six stages map to what the app does, for a single task and for a workflow."

- h3 "Plan": "Ideas wait in a Backlog.md backlog that you browse in the app. A task starts in a discuss stage, where the lead asks you its questions as cards, and your answers stay in the thread. In a workflow, the workflow agent answers the leads' questions instead, or asks you, and records each answer. An epic in the backlog becomes a workflow plan that you approve once."
- h3 "Design": "The lead cannot edit files, so a designer agent writes the contract: an OpenSpec change for a Spec task, or a plan for a Plan task. In a Spec change, every scenario names a command that checks it without a human. In a Spec task, a script validates the change, a separate model call that sees only the change checks that every check can fail and needs no human, and then you approve it. In a Plan task, you read and approve the plan in full, with no model check."
- h3 "Build": "Until you approve the design, an edit guard refuses the agents' edit and write tool calls in the task's worktree, except in the OpenSpec folder, the backlog and the task's own state. Then an implementer agent on a cheaper model writes the code in the task's own git worktree. In a Spec task, it is told to commit and push after each scenario that passes. In both kinds of task, the gates refuse to move on while work exists only on your machine. A workflow runs several leads at once, each in its own worktree."
- h3 "Test": "In a Spec task, the build gate requires every scenario's check to pass on the pushed code before the pull request is marked ready, and the monitor gate requires the same on the final code. A check that already passed on the same code is not run again. These gates also refuse when the approved specs changed after approval. A Plan task runs no scenario checks: before its pull request stage, its work only has to be committed, pushed and in an open pull request."
- h3 "Deploy": "A reviewer agent reviews the pull request. With a ChatGPT sign-in it runs on an OpenAI model, so a second vendor checks the work; without one it falls back to Claude Opus. The task cannot move to monitor while a blocking finding is open. In monitor, a babysitter agent works to keep the pull request green. For a single task, the app asks you whether to merge once the pull request is ready. In a workflow, your approval of the plan is the standing approval to merge each lead's pull request once it is ready, passing and free of open blocking findings. A push guard refuses git pushes from the task's threads to a branch whose pull request is merged or closed."
- h3 "Maintain": "In the monitor stage the app checks after each of the lead's turns whether the pull request is ready to merge. When a task reaches done, the app stops its workers and tries to set its linked backlog task to Done after a merge. A single task then offers to archive itself. A workflow archives its finished leads on its own and starts the next subtasks without a person starting them. In a Spec task, the approved change and its checks stay in the repository, next to the code. The app does not yet start work on its own from alerts or tickets."

### h2 "Also in the Fork"

- h3 "Each Role Runs on Its Own Model" (no image): "The lead talks to you and delegates. The designer and the gate checks run on Claude Opus, the implementer builds on the cheaper Claude Sonnet, and the reviewer runs on an OpenAI model when you are signed in to ChatGPT, falling back to Claude Opus otherwise. Each worker is a thread named by its role, and the sidebar shows each worker's model vendor."
- h3 "The Backlog Lives in the App" + `backlog.webp`: "Browse a repository's Backlog.md tasks as a list or a board, and open a task's details to see the threads that work on it. Start thread opens the New thread screen with "Pick up" and the task's ID and title already typed in the message box."
- h3 "MCP Servers Come Bundled" + `mcp-servers.webp`: "Vercel, Cloudflare, OpenRouter and Chrome DevTools come with the app, so threads can use them without an mcp.json. Sign in from Settings, and switch off any server you do not need."

### h2 "Built on pi-gui and pi"

"NAME is a fork of [pi-gui](https://github.com/minghinmatthewlam/pi-gui) by Matthew Lam, the desktop app for the [pi](https://github.com/earendil-works/pi) coding agent. Threads, worktrees, the review tab, the terminal and the sessions come from pi-gui, and the agent runtime is pi. This fork adds the task lifecycle and epic workflows on top, among other changes."

### h2 "Try It"

"There is no packaged release yet. Build it from source on macOS. You need Node 22.19 or newer, pnpm, a signed-in Claude Code, and the gh command line tool. The app brings its own openspec and Backlog.md. To have the reviewer run on an OpenAI model, also sign in to \"OpenAI (ChatGPT subscription)\" under Settings > Providers."

Code block and button as built.

## Spikes

Spikes A to J ran on 2026-12-09 in `/tmp/pigui-landing-spike/`, which no longer exists. Their results still hold and are built into the current script:

- **A.** `claude auth status` reports a login. A fresh agent folder with no `auth.json` works, because the roles use `claude-bridge`. A fake `HOME` or `CLAUDE_CONFIG_DIR` loses the login, so the capture keeps the real `HOME`.
- **B.** Playwright `_electron.launch` with `--force-device-scale-factor=2` on macOS gives `devicePixelRatio` 2 and screenshots at exactly twice the CSS size. The upstream product-media script needs Linux and Xvfb.
- **C.** Inherited `PI_*` variables from a live pi-gui session break the catalog; the capture deletes them.
- **D-J.** The lifecycle states, the bundled MCP servers, the Backlog view, the sidebar width and the WebP output behave as the capture expects.

New spikes ran on 2026-12-12 in `/tmp/pigui-r3/`, outside both worktrees, against the fork at `2719e4b1` after `pnpm install --frozen-lockfile` and `pnpm --dir apps/desktop run build` (both exit 0, tracked files unchanged):

- **K. Fork-only check.** `git grep` over `apps`, `packages` and `plugins` found `propose_epic_plan`, `workflow-step`, `amend_contract`, "Waiting for a free slot", "Paused - high load", "Task summary", `mermaid`, "Run a script in", `bundled-tools`, `quickAnswer` and "Base branch sync" in the fork and in none of the files of `upstream/main`. `plugins/lifecycle/roles.json`, the bundled MCP server list and "no releases" are unchanged.
- **L. Epic in Backlog.md.** `backlog task create ... -p task-2 --dep task-2.1 --ac ...` makes subtasks `TASK-2.1` to `TASK-2.3` with `parent_task_id` and `dependencies` and no prompt.
- **M. Full dry run of the planned capture** (`/tmp/pigui-r3/spike.mjs`, one profile, all on the real model):
  - The Spec task reached its design approval card 92 s after the start. The lead asked three questions as cards before it.
  - Archiving the lead from the sidebar's `Archive <title>` button removed it and its designer from the open list.
  - The workflow prompt gave the card "Run TASK-2 as a workflow?" 9 s after the start, with "Concurrency: 2", the rows TASK-2.1 "-", TASK-2.2 "TASK-2.1", TASK-2.3 "-", and the three titles.
  - 5 s after "Confirm", the board read TASK-2.1 Running, TASK-2.3 Running, TASK-2.2 "Waiting on TASK-2.1", in two steps, with "2 of 2 slots in use".
  - 46 s after the confirm, both leads had a design approval relayed to the workflow thread. The summary read "0 of 3 done | 2 needs you | 2 of 2 slots in use", and the card carried `question-card-subtask` "TASK-2.1 Store item prices as integer cents". The sidebar showed the workflow thread with its "Workflow" badge and both leads under it, each with a "Design" badge, its backlog ID and a model mark.
  - The whole window text held neither the login name nor the home path.
  - The run took 159 s in total.
- **N. Board space.** The board is not sticky: it has `max-height: 45%` of the conversation and scrolls inside itself. While a relayed card is open, the board shows only its title and summary. The capture therefore takes `workflow-board.webp` right after the leads start, before any card.
- **O. Models in use.** Session files of the run showed the task leads and the workflow thread on `claude-sonnet-5-5`, the default model in `settings.json`, and each designer on `claude-opus-5-5`. A lead has no brief, so the lifecycle does not set its model. The page makes no claim about the lead's model.
- **P. Thread title.** The workflow thread kept "New thread". The `thread-auto-title` spec says an extension-provider thread falls back to a title model with credentials, and the private profile has none. Copying credentials into the run was rejected, so the capture renames the thread with the app's rename action.
- **Q. Expanding the tree.** After a relaunch of the spike profile, clicking the first "Expand children of ..." button until none was left showed "Designer: ..." rows under each lead. Clicking a saved list of buttons failed, because each click re-renders the rows.
- **R. Cost.** The run read the Claude plan's 7-day limit at 31% at the end of the task phase and at 31% at the end of the workflow phase. No 5-hour reading came back. Over both phases the 7 sessions used 12,688 output tokens, 112 uncached input tokens, 1,532,234 cache-read tokens and 192,840 cache-write tokens. The task phase and the workflow phase each used about half. One full capture is therefore expected to cost about 1% of the 7-day limit, and to take 3 to 5 minutes of model time on top of the install and build.
- **T. Allowlist (2026-12-12, review fix round 2 after the redesign).** The elements and attributes of the four built pages, read with parse5, are exactly the allowlist in Decision 10. A prototype of `pageProblems` and `cssProblems` (copied to `reference/allowlist.js`) found no problem in the built `en/pi-gui`, `en`, `lv` and `fr` pages, `pi-gui.css` and `style.css`, and found at least one problem in each of the 20 page injections and 14 stylesheet cases listed in tasks.md 11.1, including a lone `@`, which returned at once.
- **U. Unlisted page (2026-12-12).** In a scratch copy (`/tmp/pigui-r3/u/`), with the three home list items removed and the robots `meta` added to the layout, a prototype of the `unlisted` check (`/tmp/pigui-r3/unlisted.cjs`) passed on a fresh build, and the `layout` and `content` sections passed unchanged. It failed on each of: a link to `/en/pi-gui/` added to the English home page; a relative link `../en/pi-gui/` on the Latvian one; a `sitemap.xml` in `_site/`; the robots `meta` removed from the page; a second robots `meta` on the page; a `ROBOTS` `meta` on the French home page; and a link inside a `template` in the root redirect page. The English home page source after the removal was identical to `origin/main`.

## Risks / Trade-offs

- [The fork's UI changes and a selector breaks] -> The capture fails loudly at the step that broke. The selectors come from the fork's own tests and the spikes.
- [The model picks other edges or concurrency for the epic] -> The capture checks the plan card and the board and fails when they differ, so the alt text stays true. Rerun the capture.
- [A model run varies: more questions, slower leads] -> Questions are answered with the recommended option, an idle lead is nudged, and each wait has a time limit. A failed run writes no files.
- [The capture check costs Claude plan usage] -> About 1% of the 7-day limit per run (Spike R). It is not in `npm test`; only the gate runs it.
- [`pnpm install --frozen-lockfile` changes the user's `node_modules` in the fork checkout] -> It installs exactly the committed lockfile, which a build needs anyway. Tracked files do not change. The packaged app the user runs day to day is not touched.
- [Claude Code's user settings still load in the bridge] -> They cannot be turned off without a second login (Spike A). The personal-text check guards every image.
- [The run leaves Claude Code session files for the temporary paths in `~/.claude/projects/`] -> They hold only the demo run.
- [CSS rules in `pi-gui.css` could hide a heading that the parser counts] -> The layout scenario forbids `display: none` and `visibility: hidden` in that file. Other tricks (zero size, off-screen positioning) are not checked; they would also need a reviewer to miss them in a small stylesheet.
- [The page goes live on merge, under the current name] -> It is unlisted and asks not to be indexed (Decision 5). Anyone with the URL can still read it, and a search engine may still list it if another site links to it; `noindex` is a request, not a lock. The user accepted this.

## Open Questions

- None.
