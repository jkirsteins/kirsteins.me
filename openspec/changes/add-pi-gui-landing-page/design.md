# Design

## Context

- The site is Eleventy 3 with plain CSS. `src/en/index.njk` builds to `/en/`, so a page at `src/en/pi-gui/index.njk` builds to `/en/pi-gui/`. `src/en/en.json` gives every English page `lang: "en"`.
- `src/css` and `src/img` are copied to the output as they are.
- `npm test` runs `test/build.test.js` and `test/links.test.js`. The pre-commit hook runs `npm test`. Today `npm test` fails on `main`: the build test requires `en/articles/hello-world/index.html`, and no article was ever committed.
- CI only builds and deploys on pushes to `main`. It runs no tests.
- The fork lives at `~/Projects/pi-gui` (branch `jk`). Its default branch `main` equals upstream `main`; all fork work is on `jk`. It has no GitHub releases.
- Fork-only features were checked against `upstream/main` with `git grep`. Upstream has no `openspec/`, no `plugins/lifecycle/`, no `ask_user`, `set_stage`, `task-kind-choice`, `session-row__stage`, `session-row__model-mark`, `backlog-view`, `mcp-attention-badge` or bundled MCP server URLs. Upstream already has child threads, nested child rows in the sidebar, worktree threads, scheduled tasks and MCP settings. The page does not claim those.

## Goals / Non-Goals

**Goals:**

- One English product page whose every claim is a fork-only feature, with real screenshots of the six features that a scripted local run can reach.
- A capture that anyone with the fork checkout and a Claude Code login can run again, for example after the rename.

**Non-Goals:**

- No Latvian or French version of the page.
- No screenshots of the pr, review and monitor stages. They need a GitHub repository and a real pull request (see Decision 8). The page describes them in text.
- No video, no dark-mode images.
- No change to CI.

## Decisions

### 1. URL and files

The page is `src/en/pi-gui/index.njk` and builds to `/en/pi-gui/`. RULES.md puts all content in locale folders, and every existing page has a locale prefix. A bare `/pi-gui/` was rejected for that reason.

### 2. Own layout and stylesheet

The page uses a new layout `src/_includes/layouts/pi-gui.njk` and a new stylesheet `src/css/pi-gui.css`. The base layout limits content to 42em and uses the editorial serif, which is too narrow for 1440 px wide screenshots. Changing `base.njk` would risk the editorial pages.

The layout is a full HTML document:

- `<html lang="{{ lang }}">`, `<title>{{ title }}</title>`, `<meta name="description" content="{{ description }}">`, `<link rel="stylesheet" href="/css/pi-gui.css">`. It does not link `/css/style.css`.
- `<body data-layout="pi-gui">`. The test uses this marker to tell the layout apart from `base.njk`.
- A slim top bar with a link to `/en/` whose text is `{{ "site_title" | i18n }}`.
- `<main>{{ content | safe }}</main>`.
- The site footer text, built exactly like `base.njk` builds it.

The stylesheet:

- Font stack `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif`. No web fonts.
- Text `#16181d`, muted text `#5b616e`, page `#ffffff`, alternate section band `#f6f6f3`, accent `#c2410c` (close to the app's stage badge orange), links in the accent colour.
- Content width `max-width: 72rem` with `padding: 0 1.5rem`, centred.
- Hero: centred text, `h1` at `3.5rem`, lead line at `1.5rem`, two buttons (solid accent "Get the Source", outlined "Read the Playbook"), then the hero image full width.
- Screenshots: `max-width: 100%; height: auto; border-radius: 12px; border: 1px solid #e3e3df; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.08)`.
- Stage map: a CSS grid of six cards, three columns above 900px, one column below.
- Feature rows: on screens wider than 900px, a two-column grid with text 1fr and image 2fr, alternating sides on even rows. One column below 900px.
- Code block for the install steps: dark background `#16181d`, light text, monospace, horizontal scroll.

### 3. The product name lives in one data file

`src/_data/piGui.json`:

```json
{
  "name": "pi-gui",
  "repoUrl": "https://github.com/jkirsteins/pi-gui/tree/jk",
  "cloneUrl": "https://github.com/jkirsteins/pi-gui.git",
  "branch": "jk"
}
```

Every place that shows the name or the repository uses these values: the page, its `<title>` and description, and the three home page links. The page copy uses `{{ piGui.name }}` wherever the copy deck below says `NAME`. The URL path and the image folder still say `pi-gui`; the rename follow-up moves them. Nothing else is built for the rename.

### 4. Where the copy lives

The page copy is content, so it stays in `src/en/pi-gui/index.njk`, like the project descriptions that `src/en/index.njk` already holds. RULES.md asks for UI strings in i18n files; the page has none beyond `site_title` and `footer_text`, which it reuses. The one-line home page descriptions follow the existing `vgw_description` pattern: a new key `pigui_description` in `src/_data/i18n/en.json`, `lv.json` and `fr.json`.

### 5. Home page links in all three languages

Every project is listed on all three home pages, and several of them link to English-only sites. The new item follows that pattern and goes last in each list:

```njk
<li><a href="/en/pi-gui/">{{ piGui.name }}</a> - {{ "pigui_description" | i18n }}</li>
```

Descriptions:

- en: `a desktop app for coding agents that enforces an AI-native development lifecycle.`
- lv: `darbvirsmas lietotne programmēšanas aģentiem, kas liek ievērot mākslīgajam intelektam pielāgotu izstrādes ciklu.`
- fr: `une application de bureau pour agents de programmation qui impose un cycle de développement adapté à l'IA.`

### 6. Images

- Format: lossy WebP, made with `cwebp -quiet -q 88 -m 6 -metadata none in.png -o out.webp`. A 2880 x 1798 screenshot became 33 KB in the spike.
- Folder: `src/img/pi-gui/`. Names: `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workers.webp`, `backlog.webp`, `mcp-servers.webp`.
- Size: every capture is taken at device pixel ratio 2, so each file is twice its CSS size. Crop sizes change from run to run, so the page must not hard-code sizes. `scripts/webp-size.js` (CommonJS) exports `webpSize(buffer)`, which returns `{ width, height }` from the RIFF header and handles the `VP8 `, `VP8L` and `VP8X` chunks; it throws on anything else. `src/_data/piGuiImages.js` reads every `.webp` in `src/img/pi-gui/` and exports `{ "<file name>": { width: pixelWidth / 2, height: pixelHeight / 2 } }`. A macro in the page renders each image:

```njk
{% macro shot(file, alt, eager) %}
<img src="/img/pi-gui/{{ file }}" width="{{ piGuiImages[file].width }}" height="{{ piGuiImages[file].height }}" alt="{{ alt }}" {% if not eager %}loading="lazy" {% endif %}decoding="async">
{% endmacro %}
```

The hero image is eager; the others are lazy.

- Alt text:
  - `hero.webp`: "The app with a task in the Build stage. The lead thread is open, and its Designer and Implementer threads are nested under it in the sidebar."
  - `task-kind.webp`: "The New thread screen with Worktree selected and the choice between a Spec task and a Plan task."
  - `question-card.webp`: "A question from the lead agent, shown as a card in the thread with its context, two options and the recommended option first."
  - `design-approval.webp`: "The design approval card with a tab for the proposal and a tab for the specs. The specs tab shows a scenario and the command that verifies it."
  - `workers.webp`: "The sidebar with a lead thread in the Build stage and its Designer and Implementer threads, each marked with its model vendor."
  - `backlog.webp`: "The Backlog view with a project's Backlog.md tasks on a board grouped by status."
  - `mcp-servers.webp`: "Settings listing the bundled MCP servers, with a Sign in button for each server that needs one."

### 7. The capture script lives in this repository

`scripts/capture-pi-gui.mjs` lives in kirsteins.me, next to the page it feeds, and is part of this task's pull request. Putting it in the fork would need a second pull request in another repository, owned by another task, and the images would then have to be copied across by hand. The script takes Playwright and Electron from the fork checkout with `createRequire(path.join(PI_GUI_DIR, "package.json"))`, so kirsteins.me gains no npm dependency. It does not import the fork's TypeScript test helpers; the selectors below come from them (`apps/desktop/tests/helpers/electron-app.ts` and the core specs) and were all used in the spikes.

The upstream product-media script (`apps/desktop/scripts/product-media/capture.media.ts`) needs Linux, Xvfb and x11grab. It throws on macOS, so it is not reused. Plain `page.screenshot` with `--force-device-scale-factor=2` works on macOS (Spike B).

#### Prerequisites the script checks first

The script fails with a clear message, before it builds anything, when any of these is missing: `PI_GUI_DIR` (and `$PI_GUI_DIR/node_modules/playwright`), the commands `pnpm`, `git`, `openspec`, `backlog`, `cwebp` and `claude` on `PATH`, or a Claude Code login (`claude auth status` prints JSON with `"loggedIn": true`).

#### Run steps

1. Build: `pnpm --dir "$PI_GUI_DIR/apps/desktop" run build`.
2. Make a run folder with `fs.mkdtemp(path.join(os.tmpdir(), "pi-gui-capture-"))`. It holds `profile/`, `agent/`, `code/tidy-cart/`, `remote.git/` and `shots/`. Delete it in a `finally` block.
3. Demo project `code/tidy-cart`, committed as `Demo <demo@example.com>`:
   - `package.json`: `{ "name": "tidy-cart", "type": "module", "scripts": { "test": "node --test" } }`.
   - `README.md`: `# tidy-cart` and the line `A tiny cart and pricing library.`
   - `src/price.js`: `export function formatPrice(cents) { return "$" + cents / 100; }`. `formatPrice(1250)` returns `$12.5`. That is the bug the demo task fixes.
   - `test/price.test.js`: one passing test, `import test from "node:test"; import assert from "node:assert/strict"; import { formatPrice } from "../src/price.js"; test("formats cents", () => { assert.equal(formatPrice(1205), "$12.05"); });`, one statement per line.
   - `openspec init --tools none --no-animation .`, then `AGENTS.md` holding `# tidy-cart` and the lifecycle block (`<!-- lifecycle:start -->`, `## OpenSpec`, the two bullets from the fork's `plugins/lifecycle/src/setup.ts`, `<!-- lifecycle:end -->`).
   - `backlog init tidy-cart --defaults --integration-mode none`, then these tasks: "Show prices with two decimals" (`-s "In Progress" -l pricing --priority high`), "Add a discount code field" (`-l checkout`), "Apply discounts before tax" (`-l pricing`), "Cart total ignores removed items" (`-s "In Progress" -l cart`), "Cart badge counts items, not lines" (`-s Done -l cart`).
   - `git init -q -b main`, commit everything, `git init -q --bare remote.git`, `git remote add origin <remote.git>`, `git push -q -u origin main`. The bare remote lets the implementer push.
4. Agent folder `agent/settings.json`: `{ "defaultProvider": "claude-bridge", "defaultModel": "claude-opus-5-5", "defaultThinkingLevel": "high" }`. No `auth.json` is written: every role used in the run goes through `claude-bridge`, which uses the machine's Claude Code login.
5. Environment: copy `process.env`, then delete every key that starts with `PI_` or `CLAUDE_`, every key that ends with `_API_KEY`, and `ELECTRON_RUN_AS_NODE`. Then set `PI_APP_USER_DATA_DIR=<run>/profile`, `PI_CODING_AGENT_DIR=<run>/agent`, `PI_APP_INITIAL_WORKSPACES=<run>/code/tidy-cart`, `PI_APP_OPEN_DEVTOOLS=0`, and `GIT_AUTHOR_NAME`, `GIT_COMMITTER_NAME` to `Demo` and `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_EMAIL` to `demo@example.com`. Never set `PI_APP_TEST_MODE`: it turns off the Claude bridge and the bundled MCP servers.
6. Launch: `_electron.launch({ executablePath: require("electron"), args: [<PI_GUI_DIR>/apps/desktop, "--force-device-scale-factor=2"], cwd: <PI_GUI_DIR>/apps/desktop, env })`. Take the first window whose URL is not empty or `about:blank`, wait for `window.piApp`, then call `BrowserWindow.getAllWindows()[0].setContentSize(1440, 900)` in the main process. Set `localStorage["pi-gui.sidebar-width"] = "340"`, reload, wait for `window.piApp` again. Fail when `window.devicePixelRatio` is not 2.
7. `mcp-servers.webp`: press `Meta+,`, wait for `getByTestId("settings-surface")`, click the button "MCP servers", wait 2.5 s. Clip to the union of the four `[data-testid="mcp-server-row"]` boxes, padded by 16 px. Then click the `switch` in the rows `vercel`, `cloudflare` and `openrouter` to switch them off, so no sign-in card blocks the thread. Click "Back to app".
8. `backlog.webp`: click `getByTestId("sidebar-backlog")`, wait for `getByTestId("backlog-view")`, click the board layout button (the second button of the layout toggle at the top right of the view; it has `aria-pressed`), wait 1.5 s, clip to the `backlog-view` box.
9. `task-kind.webp`: click the sidebar's "New thread" button, pick `tidy-cart` in `getByTestId("new-thread-project-picker")`, click the button "Worktree", wait for `getByTestId("task-kind-choice")` and check that its "Spec" button has `aria-pressed="true"`. Fill `getByLabel("New thread prompt")` with the task prompt below. Clip to the union of the prompt field box and the `task-kind-choice` box, padded by 24 px. Then click "Start thread".
10. Drive the task, polling every 3 s, for at most 30 minutes:
    - A card `[data-question-card]` without tabs is a question. The first one becomes `question-card.webp` (clip to the card box padded by 16 px). Click the card's first button, which is the recommended option.
    - A card with tabs is the design approval. Click the tab whose name starts with "Specs", wait 1 s, capture `design-approval.webp` (card box padded by 16 px), then click "Confirm".
    - When the lead row shows the stage badge "Build" (`.session-row__stage`), click the lead row's button named `Expand children of <title>` if the children are collapsed. When a row whose `.session-row__title` starts with "Implementer:" is visible, move the mouse over the main pane, wait 3 s, capture `workers.webp` (clip: full sidebar width, from 16 px above the lead row to 16 px below the last child row) and `hero.webp` (the full window), and stop driving.
    - When the lead is idle (the `send` button's `aria-label` is not "Stop run", no row has `data-sidebar-indicator="running"`, no card) for 90 s, type "Go ahead with the next step." into `getByTestId("composer")` and press Enter. Do this at most 4 times.
    - Fail on timeout, or when a step's capture was not taken.
11. Before every capture, run the personal-text check (Decision 9) on the `innerText` of the captured element, or of `document.body` for the hero. Then `page.screenshot({ path, clip })`, with clip values rounded to whole CSS pixels so the pixel sizes are even, and convert to WebP with `cwebp` into `<run>/shots/`.
12. After all seven exist, check each with `webpSize`: even width and height. Then copy them into the output folder (`--out <dir>`, default `src/img/pi-gui/`), creating it when needed. Close the app with `app.close()`.

Task prompt (one Spec task):

> formatPrice in src/price.js prints $12.5 instead of $12.50. Fix it so prices always show two decimals. Call the task "Price decimals". Keep the discussion to one question, asked with ask_user, then move on to design. Keep the change to one scenario with one test.

### 8. What the run reaches

The run goes from discuss to the start of build. The pr stage needs `gh pr create` against a GitHub repository; with a local bare remote, the lead stops at the PR gate (Spike D). A throwaway GitHub repository would show the user's GitHub account in the images and needs the user's approval to create, so it is out of scope. The page describes pr, review and monitor in the stage map in text only, and claims no screenshot for them.

### 9. Personal-text check

`scripts/personal-text.mjs` exports:

- `personalIdentity()`: returns `{ login: os.userInfo().username, home: os.homedir(), gitName, gitEmail }`, where the git values come from `git config --global user.name` and `user.email` and are `""` when unset.
- `findPersonalText(text, identity)`: returns the list of identity values (non-empty ones only) that appear in `text`, ignoring letter case.

The capture stops with exit code 1 and writes nothing when `findPersonalText` returns anything. The test `test/pi-gui-capture.test.mjs` covers the function.

### 10. Tests

All tests are plain Node scripts that print a line per check and exit 1 on any failure, like the existing ones.

- `test/pi-gui-page.test.js [content|layout|images|home]` builds the site once with `npx @11ty/eleventy`, then runs the named section, or all four when no argument is given. An unknown argument exits 1. It parses HTML with regular expressions, like `test/links.test.js`.
  - `content`: see the scenario. The heading check looks for each text inside any `<h1>` to `<h3>` element.
  - `layout`: see the scenario "Only the pi-gui page uses the pi-gui layout and stylesheet". It matches `<link ... href="/css/pi-gui.css"` and `<body ... data-layout="pi-gui"` with regular expressions.
  - `images`: see the scenario. It reads sizes with `scripts/webp-size.js`.
  - `home`: see the scenario. It reads the expected descriptions from `src/_data/i18n/{lang}.json`.
- `test/pi-gui-images.test.js [dir]` checks a folder, by default `src/img/pi-gui/`: exactly the seven file names, each a WebP that `webpSize` reads, with even width and height and a width of at least 640.
- `test/pi-gui-capture.test.mjs` tests `findPersonalText`.
- `test/build.test.js` replaces the `hello-world` check with one check per `src/<lang>/articles/<slug>.md` (expecting `<lang>/articles/<slug>/index.html`) and adds `en/pi-gui/index.html`.
- `package.json` `test`: `node test/build.test.js && node test/links.test.js && node test/pi-gui-page.test.js && node test/pi-gui-images.test.js && node test/pi-gui-capture.test.mjs`. A new script `capture:pi-gui`: `node scripts/capture-pi-gui.mjs`.

The capture scenario's check runs a real model for a few minutes. It is not part of `npm test`.

## Page Copy

Headings use Title Case. `NAME` means `{{ piGui.name }}`. Links are given in brackets.

Front matter: `layout: layouts/pi-gui.njk`, `title: "NAME - An AI-Native SDLC, Enforced"`, `description: "NAME is a desktop app for the pi coding agent that runs every change through the stages, gates and roles of an AI-native SDLC."`

### Hero

- Eyebrow: "A fork of pi-gui"
- `h1`: NAME
- Lead: "Coding agents that follow an AI-native SDLC, because the app enforces it."
- Text: "NAME is a desktop app for the pi coding agent. It runs every change through stages, gates and roles. Agents do the work. You make the calls that need judgment."
- Buttons: "Get the Source" [repoUrl], "Read the Playbook" [playbook URL].
- Image: `hero.webp`, eager.

### h2 "Code Is No Longer the Bottleneck"

"Agents now write code faster than a team can plan, review, test and ship it. Anthropic's playbook [The AI-native SDLC](playbook URL) says the bottleneck moves to the stages around the build, so the controls have to keep pace with the agents while humans stay in the loop."

"NAME builds those controls into the app. Each stage ends with an artifact in git. A gate checks it, and you approve what needs a person."

### h2 "Six Stages, Enforced"

Intro: "How the playbook's six stages map to what the app does."

- h3 "Plan": "Ideas wait in a Backlog.md backlog that you browse in the app. A task starts in a discuss stage, where the lead agent asks you questions as cards, so each decision is yours and on record."
- h3 "Design": "A designer agent writes the contract: an OpenSpec change for a Spec task, or a plan for a Plan task. Every scenario names a command that checks it without a human. A gate validates the change, a second model checks that every check can fail, and you approve it."
- h3 "Build": "An edit guard refuses code edits until you approve the design. Then an implementer agent on a cheaper model writes the code in the task's own git worktree, and commits and pushes after every scenario that passes."
- h3 "Test": "Before the pull request is marked ready, the build gate runs every scenario's check again. It refuses while a check fails, while work exists only on your machine, or when the approved specs changed after approval."
- h3 "Deploy": "A reviewer agent on a model from another vendor reviews the pull request, and review ends only when no blocking finding is open. A babysitter agent keeps the pull request green. When it is ready, the app asks you whether to merge; only you approve a merge. A push guard refuses pushes to a branch whose pull request is merged or closed."
- h3 "Maintain": "In the monitor stage the lead checks the pull request again after each turn. When the task is done, its workers stop and it offers to archive itself. The approved change and its checks stay in the repository, next to the code. The app does not yet start work on its own from alerts or tickets."

### h2 "What the Fork Adds"

Each feature is an h3, one or two paragraphs, and its image.

- h3 "Start Every Task as a Spec or a Plan" + `task-kind.webp`: "Start a thread in its own git worktree and choose its kind. A Spec task changes behaviour and gets an OpenSpec change with checked scenarios. A Plan task works like plan mode: you read and approve a plan before any code changes."
- h3 "Questions Arrive as Cards" + `question-card.webp`: "When an agent needs a decision, it asks with a card in the thread, not a modal. The card gives the context, the options and a recommendation. Click an option or type your own answer. The sidebar marks every thread that waits for you."
- h3 "You Approve the Contract" + `design-approval.webp`: "Moving to build shows the design as a card, with tabs for the proposal, the specs and the design. Each scenario shows the command that verifies it. Nothing is built until you confirm."
- h3 "Each Role Runs on Its Own Model" + `workers.webp`: "The lead talks to you and delegates. The designer writes the contract, the implementer builds on a cheaper model, and the reviewer runs on a model from another vendor. Each worker is a thread named by its role, and the sidebar shows the task's stage and each worker's model vendor."
- h3 "The Backlog Lives in the App" + `backlog.webp`: "Browse a repository's Backlog.md tasks as a list or a board, open a task's details, and start the thread that works on it."
- h3 "MCP Servers Come Bundled" + `mcp-servers.webp`: "Vercel, Cloudflare, OpenRouter and Chrome DevTools are in every thread without an mcp.json. Sign in from Settings, and switch off any server you do not need."

### h2 "Built on pi-gui and pi"

"NAME is a fork of [pi-gui](https://github.com/minghinmatthewlam/pi-gui) by Matthew Lam, the desktop app for the [pi](https://github.com/earendil-works/pi) coding agent. Threads, worktrees, the review tab, the terminal and the sessions come from pi-gui, and the agent runtime is pi. This fork adds the lifecycle on top."

### h2 "Try It"

"There is no packaged release yet. Build it from source on macOS. You need Node 22.19 or newer, pnpm, a signed-in Claude Code, and the openspec and gh command line tools."

Code block, built from the data file:

```
git clone -b {{ piGui.branch }} {{ piGui.cloneUrl }}
cd pi-gui
corepack enable
pnpm install
pnpm dev
```

Button "Get the Source" [repoUrl].

## Spikes

All spikes ran in `/tmp/pigui-landing-spike/`, outside both worktrees, against the fork's existing build in `~/Projects/pi-gui/apps/desktop/out`. Screenshots and logs are kept in `/tmp/pigui-landing-spike/evidence/`.

- **A. Sign-in.** `~/.pi/agent/auth.json` holds OAuth entries for `anthropic`, `openai-codex` and `openai` (keys listed, values not read). `claude auth status` reports `loggedIn: true`. A fresh agent folder with no `auth.json` worked for the whole run, because the lifecycle roles use `claude-bridge`. A fake `HOME` or `CLAUDE_CONFIG_DIR` loses the Claude Code login (`loggedIn: false`), so the capture keeps the real `HOME`.
- **B. Launch on macOS at 2x.** Playwright `_electron.launch` of the fork's Electron with `--force-device-scale-factor=2` and a fresh `PI_APP_USER_DATA_DIR` started the app. `devicePixelRatio` was 2. A full-window screenshot was 2880 x 1798 pixels (the page viewport is 1440 x 899 CSS pixels). A clip of 236 x 300 CSS pixels gave 472 x 600 pixels. The page text held no login name.
- **C. Inherited environment.** The first launch showed "The catalog may only be written by Electron's main process". The cause was `PI_GUI_PROCESS_ROLE=runtime` and other `PI_*` variables inherited from the live pi-gui session. Deleting every `PI_*` and `CLAUDE_*` variable fixed it. Decision 7 step 5 makes this permanent.
- **D. Lifecycle run.** In a demo project with `openspec init` and the lifecycle block, a Worktree thread showed the Spec/Plan choice with Spec pressed. The real lead asked a question card 6 s after the start. After the first option was clicked, the design approval card ("Approve design: ...", tabs "Proposal" and "Specs (1 scenario)", buttons "Confirm" and "Cancel") came 35 s later. After "Confirm", the badge read "Build", an implementer committed and pushed to the bare remote, and the test passed, all within about 5 minutes. The lead then stopped at the PR gate because the remote is not on GitHub. Expanded, the lead row showed "Implementer: ..." and "Designer: ..." child rows, each with a model mark. No text in the window held the login name or plugin text from the user's Claude Code setup.
- **E. Bundled MCP servers.** A fresh profile shows "3 MCP servers need attention" and a sign-in card in each new thread that blocks sending until the servers are signed in or skipped. Settings > MCP servers lists vercel, cloudflare, openrouter (Needs sign-in) and chrome-devtools (Connected), each marked "Bundled" with a switch. The settings page also prints the agent folder path, so the crop takes only the server rows.
- **F. Backlog.** `backlog init tidy-cart --defaults --integration-mode none` and `backlog task create` worked with no prompts. The app then showed a Backlog item in the sidebar, and the board layout showed the To Do and In Progress columns.
- **G. Sidebar width.** Setting `localStorage["pi-gui.sidebar-width"] = "340"` and reloading widened the sidebar from 236 to 340 CSS pixels.
- **H. WebP.** `cwebp -q 88 -m 6 -metadata none` turned an 84 KB PNG into a 33 KB WebP with a `VP8 ` chunk, and reading bytes 26 to 29 gave 2880 x 1798.
- **I. Fork facts.** `jkirsteins/pi-gui` is public, its work is on branch `jk`, and it has no releases. `https://github.com/jkirsteins/pi-gui/tree/jk` returns 200. `earendil-works/pi` and `minghinmatthewlam/pi-gui` exist.
- **J. Site baseline.** `npm test` on this branch fails: `en/articles/hello-world/index.html` is missing, and `src/en/articles/` holds only `articles.json`.

## Risks / Trade-offs

- [The fork's UI changes and a selector breaks] -> The capture fails loudly at the step that broke; the selectors are listed in Decision 7 and come from the fork's own tests.
- [A model run varies: more questions, a slower designer] -> The drive loop answers every question with the recommended option, nudges an idle lead, and allows 30 minutes. A failed run writes no files.
- [The capture check costs Claude plan usage and takes minutes] -> It is not in `npm test`. Only the gate runs it.
- [Claude Code's user settings (plugins, hooks) still load in the bridge] -> They cannot be turned off without a second login (Spike A). The personal-text check guards the images, and Spike D showed no leak.
- [The run leaves Claude Code session files for the temporary paths in `~/.claude/projects/`] -> They hold only the demo run. The script does not delete files in the user's home folder.
- [The page goes live on merge] -> The user merges only after the rename, per the task brief.

## Open Questions

- The Latvian and French home page descriptions in Decision 5 are first drafts. The user can reword them without changing anything else.
