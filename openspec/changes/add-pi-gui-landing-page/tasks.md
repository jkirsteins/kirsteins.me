# Tasks

Read `design.md` first. It holds the copy, the selectors and every decision. Commit and push after each scenario that passes.

Groups 1 to 6 and the review fix rounds 1 and 2 are done history: they built the first version of the page. Group 9 is the rework around the two lead features. Where group 9 and an earlier task differ, group 9 wins. `design.md` describes the state after group 9.

## 1. Site Test Baseline

- [x] 1.1 In `test/build.test.js`, replace the `en/articles/hello-world/index.html` check with one check per `src/<lang>/articles/<slug>.md` file (expecting `<lang>/articles/<slug>/index.html` in `_site/`), as in design Decision 10. Verify: `node test/build.test.js` exits 0.

## 2. Image And Privacy Helpers

- [x] 2.1 Add `scripts/webp-size.js` (`webpSize(buffer)` for `VP8 `, `VP8L` and `VP8X`, throws otherwise) and `test/pi-gui-images.test.js [dir]` (design Decisions 6 and 10). Verify: the test fails on an empty temporary folder and passes on a temporary folder holding the seven names as copies of a 2x WebP made with `cwebp` from any screenshot.
- [x] 2.2 Add `scripts/personal-text.mjs` (`personalIdentity`, `findPersonalText`) and `test/pi-gui-capture.test.mjs` with the cases of the scenario "Text with the user's login name, home path or git identity is found". Verify: `node test/pi-gui-capture.test.mjs` exits 0, and exits 1 when `findPersonalText` is changed to compare with letter case.

## 3. Screenshot Capture

- [x] 3.1 Write `scripts/capture-pi-gui.mjs` exactly as design Decision 7 describes, using the helpers from group 2, and add the `capture:pi-gui` npm script. Verify: the script exits 1 with a clear message when `PI_GUI_DIR` is unset.
- [x] 3.2 Run `PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs` to write `src/img/pi-gui/`. Open each of the seven images and check that it shows what its alt text in Decision 6 says, with no cut-off card and no `/tmp` path. Fix the script and run again until all seven are right. Verify: `node test/pi-gui-images.test.js` exits 0, and the scenario check `rm -rf /tmp/pi-gui-capture-check && PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs --out /tmp/pi-gui-capture-check && node test/pi-gui-images.test.js /tmp/pi-gui-capture-check` exits 0.

## 4. The Page

- [x] 4.1 Add `src/_data/piGui.json`, `src/_data/piGuiImages.js`, `src/_includes/layouts/pi-gui.njk`, `src/css/pi-gui.css` and `src/en/pi-gui/index.njk` with the copy from the "Page Copy" section of the design, word for word, and the `shot` macro from Decision 6. Add `en/pi-gui/index.html` to the checks in `test/build.test.js`.
- [x] 4.2 Write `test/pi-gui-page.test.js` with the `content`, `layout` and `images` sections (Decision 10). Verify: `node test/pi-gui-page.test.js content`, `node test/pi-gui-page.test.js layout` and `node test/pi-gui-page.test.js images` exit 0, `node test/pi-gui-page.test.js nonsense` exits 1, and `layout` exits 1 when the layout's `data-layout` attribute is removed.

## 5. Home Page Links

- [x] 5.1 Add `pigui_description` to `src/_data/i18n/en.json`, `lv.json` and `fr.json`, and the list item from Decision 5 as the last item of the project list in `src/en/index.njk`, `src/lv/index.njk` and `src/fr/index.njk`. Add the `home` section to `test/pi-gui-page.test.js`. Verify: `node test/pi-gui-page.test.js home` exits 0.

## 6. Integration And Docs

- [x] 6.1 Set the `test` script in `package.json` as in Decision 10. Add to `README.md` a "pi-gui Page" section: where the page and its data file live, how to re-capture the screenshots (`PI_GUI_DIR=... npm run capture:pi-gui`), and the prerequisites from Decision 7. Add the pi-gui page and its seven images to the invariants in `TESTLOG.md`. Verify: `npm test` exits 0, `npx prettier --check .` exits 0, and `grep -rn "$(printf '\342\200\224')" src scripts test openspec/changes/add-pi-gui-landing-page` prints nothing.

## Review fix round 1

Review of head 21f1973. Six BLOCKING findings: all six accepted. The NOTE's alt-text part is fixed in 7.6, because the page states it as fact. The NOTE's question-card crop stays a note: both option buttons are visible and nothing on the page claims more.

No scenario text changes. Every fix makes an existing check stricter or makes the page copy true, and the content check asserts only headings and links, which do not change. The copy in 7.6 replaces the matching lines of the "Page Copy" section in `design.md`. The privacy check in 7.3 replaces the "innerText of the captured element" rule in Decision 7 step 11.

Run the tasks in order. 7.5 runs after 7.2 to 7.4 and 7.6, because it re-captures with the fixed script.

- [x] 7.1 Page checks ignore markup that does not render (finding 1). In `test/pi-gui-page.test.js`:
  - Add `function visibleHtml(html)`. It returns `html` with every `<!-- ... -->` comment removed (non-greedy, across lines: `/<!--[\s\S]*?-->/g`), then every `<script ...>...</script>`, `<style ...>...</style>` and `<template ...>...</template>` element removed with its content (same non-greedy, case-insensitive pattern per tag name).
  - Split `read(file)` into `readRaw(file)` (the file as it is, or `null`) and `read(file)`, which returns `visibleHtml(readRaw(file))` (or `null`).
  - Use `read` for every check that requires something to be present: `lang`, the `h1`, stage and feature headings, links in `content`; the `data-layout` marker and the `/css/pi-gui.css` link on the pi-gui page and the `/css/style.css` link on the home pages in `layout`; the image list in `images`; the list items in `home`.
  - Use `readRaw` for every check that requires something to be absent: no U+2014 in `content`; the pi-gui page does not link `/css/style.css`; the home pages do not link `/css/pi-gui.css` and contain no `data-layout`.
  - Add `function selfCheck()` and call it once before any section runs, also when a section is named. It runs `visibleHtml` on this fixture: `<!-- <h3>Maintain</h3> --><h3>Plan</h3><!--\n<link rel="stylesheet" href="/css/pi-gui.css">\n--><!-- <img src="/img/pi-gui/workers.webp" alt="x"> --><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul><template><h2>Hidden</h2></template>`. It checks that `headings(...)` equals `["Plan"]`, and that `tags(..., "link")`, `tags(..., "img")` and the `<li>` matches are all empty. On any mismatch it prints `FAIL self-check: <what>` and exits 1.
  - Why it fails before the fix: today the fixture yields the headings `Maintain`, `Plan` and `Hidden`, and the commented link, image and list item are all found.
  - Verify: `node test/pi-gui-page.test.js` exits 0. In a scratch copy of the repository, wrap the Maintain `h3` in `src/en/pi-gui/index.njk` in an HTML comment: `node test/pi-gui-page.test.js content` exits 1. Do the same for the `pi-gui.css` link in the layout (`layout` exits 1), the `workers.webp` shot call (`images` exits 1) and the French home list item (`home` exits 1).

- [x] 7.2 `webpSize` rejects incomplete WebP files (finding 2). In `scripts/webp-size.js`, before reading any size:
  - Require `buffer.length >= 20`, `RIFF` at 0 and `WEBP` at 8. Otherwise throw `not a WebP file`.
  - Require `buffer.readUInt32LE(4) + 8 === buffer.length`. Otherwise throw `truncated or padded WebP file`.
  - Walk the chunks from offset 12: read the 4-byte tag and the 4-byte little-endian size; the chunk takes `8 + size + (size % 2)` bytes. Throw `truncated WebP chunk "<tag>"` when a chunk runs past the end. The walk must end exactly at `buffer.length`.
  - Require at least one `VP8 ` or `VP8L` chunk with size > 0. Otherwise throw `WebP file has no image data`.
  - For a first chunk `VP8 `: require chunk size >= 10 and the start code bytes `0x9d 0x01 0x2a` at offsets 23, 24 and 25. For `VP8L`: require chunk size >= 5 and byte 20 equal to `0x2f`. For `VP8X`: require chunk size >= 10. Throw `malformed <tag> header` otherwise. Then read the sizes as today.
  - Add `test/webp-size.test.js` (CommonJS, same output style as the other tests). With `src/img/pi-gui/hero.webp` as the valid input it checks: the whole file returns an even width >= 640 and an even height; the first 30 bytes throw; the file without its last byte throws; the file with one extra zero byte appended throws; a copy whose RIFF size field is 2 less throws; a copy with `WEBQ` at offset 8 throws.
  - Add `&& node test/webp-size.test.js` to the `test` script in `package.json`, after `pi-gui-images.test.js`.
  - Why it fails before the fix: today the 30-byte, short-by-one and padded buffers all return sizes.
  - Verify: `node test/webp-size.test.js` exits 0. Copying the first 30 bytes of each committed WebP into a temporary folder makes `node test/pi-gui-images.test.js <folder>` exit 1.

- [x] 7.3 The privacy check scans everything the window renders (finding 3).
  - In `scripts/personal-text.mjs`, add and export `collectText(root)`. It returns one string made of `root.textContent`, then for every element under `root` (`root.querySelectorAll("*")`): its `value` property when that is a string, and the attributes `placeholder`, `title`, `alt`, `aria-label` and `value` when set. For every element with an open `shadowRoot`, it adds `shadowRoot.textContent` and walks the shadow root the same way. The function uses no imports and no outside variables, because the capture sends it to the page with `collectText.toString()`.
  - In `scripts/capture-pi-gui.mjs`, delete the `texts` collection in `capture()` and the `textOf` option (and its use in the `workers` capture). Add `async function windowText()` that returns `page.evaluate(\`(${collectText.toString()})(document.documentElement)\`)`. In `capture()`, before the screenshot, run `findPersonalText(await windowText(), identity)` and throw as today when it finds anything. The check now covers the whole window for every capture, whatever the clip.
  - Right after the `devicePixelRatio` check, run a self-check in the page: build a detached `div` with `innerHTML = '<span>alpha</span><textarea placeholder="beta"></textarea><input title="gamma">'`, set the textarea's `value` property to `delta`, call the serialised `collectText` on the `div`, and throw `the personal-text collector missed rendered text` unless the result contains all four words. The `div` is never attached, so it never shows in a screenshot.
  - In `test/pi-gui-capture.test.mjs`, add a case "collectText reads values, placeholders and shadow roots". Build a fake root: `{ textContent: "tidy-cart", querySelectorAll: () => [textarea, input, host] }` where `textarea` has `value: "alice@example.com"` and `getAttribute: () => null`, `input` has `getAttribute: (n) => (n === "placeholder" ? "/Users/alice" : null)`, and `host` has `getAttribute: () => null` and `shadowRoot: { textContent: "Alice Example", querySelectorAll: () => [] }`. Elements without a property simply do not define it. Assert that `findPersonalText(collectText(root), identity)` includes `alice@example.com`, `/Users/alice` and `Alice Example`.
  - Why it fails before the fix: `collectText` does not exist, and the old capture read only the `innerText` of chosen elements, which leaves out textarea values and placeholders.
  - Spike (designer, 2026-12-09): in a fresh profile of the fork, the whole-window collector found no identity value on the start screen, Settings > MCP servers and the New thread screen, and the detached self-check returned all four words.
  - Verify: `node test/pi-gui-capture.test.mjs` exits 0.

- [x] 7.4 The capture's git and app environment ignores the caller's `GIT_*` variables (finding 4).
  - Add `scripts/capture-env.mjs` exporting `withoutGitEnv(env)`: it returns a new object with every key of `env` except those that start with `GIT_`. It does not change `env`.
  - In `scripts/capture-pi-gui.mjs`, add `const BASE_ENV = withoutGitEnv(process.env);` at the top. Use it as the default env of `run()` (instead of `process.env`), as the base of the `identity` env in `createDemoProject` (instead of `...process.env`; keep the `GIT_AUTHOR_*`, `GIT_COMMITTER_*` and `GIT_CONFIG_GLOBAL` values set after it), and as the base of `buildEnv` (instead of `{ ...process.env }`). This covers the demo's git commands, `openspec`, `backlog` (which commits in the demo), the fork build and the app.
  - In `test/pi-gui-capture.test.mjs`, add a case "withoutGitEnv keeps git writes in the demo". It makes two temporary folders, `other` (run `git init -q`) and `demo` (holding `README.md`), sets `env = { ...process.env, GIT_DIR: <other>/.git, GIT_WORK_TREE: <demo>, GIT_INDEX_FILE: <other>/.git/index }`, runs `git init -q` and then `git add -A` in `demo` with `withoutGitEnv(env)`, and asserts that `git -C <other> ls-files` prints nothing and `git -C <demo> ls-files` prints `README.md`. It also asserts that `env.GIT_DIR` is still set afterwards. Delete both folders at the end.
  - Why it fails before the fix: with the raw `env`, as the reviewer showed, `git add -A` stages `README.md` in `other`.
  - Verify: `node test/pi-gui-capture.test.mjs` exits 0.

- [x] 7.5 Re-capture with the fixed script. In the approval branch of the drive loop in `scripts/capture-pi-gui.mjs`, after clicking the `Specs` tab: click `c.getByRole("button", { name: "Expand all", exact: true })`, wait 1 s, and throw `the design approval card shows no verification command` unless `await c.innerText()` contains `Verified by`. Then capture as today. Run `PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs` to replace `src/img/pi-gui/`. Open `design-approval.webp` and check that a scenario and its "Verified by" command are visible. Verify: `npm test` exits 0, and the capture scenario check `rm -rf /tmp/pi-gui-capture-check && PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs --out /tmp/pi-gui-capture-check && node test/pi-gui-images.test.js /tmp/pi-gui-capture-check` exits 0.

- [x] 7.6 The page copy says only what the fork does (findings 5 and 6, and the NOTE's alt text). In `src/en/pi-gui/index.njk`, replace these texts word for word. Keep every heading, link, image and alt text as it is; the design-approval alt text becomes true through 7.5.
  - Front matter `description`: `{{ piGui.name }} is a desktop app for the pi coding agent that runs tasks through the stages, gates and roles of an AI-native SDLC.`
  - Hero text (`hero__text`): `{{ piGui.name }} is a desktop app for the pi coding agent. In a project set up for its task lifecycle, every task you start in its own worktree runs through stages, gates and roles. Agents do the work. You make the calls that need judgment.`
  - Second paragraph under "Code Is No Longer the Bottleneck": `{{ piGui.name }} builds those controls into the app. A task moves forward one stage at a time, each step through a gate, and you approve what needs a person. In a Spec task, the contract is an OpenSpec change committed next to the code, so the pull request carries the intent, the checks and the code together.`
  - Plan card: `Ideas wait in a Backlog.md backlog that you browse in the app. A task starts in a discuss stage, where the lead agent asks you questions as cards, so each decision is yours and stays in the thread.`
  - Design card: `A designer agent writes the contract: an OpenSpec change for a Spec task, or a plan for a Plan task. In a Spec change, every scenario names a command that checks it without a human. A script validates the change, a separate model call that sees only the change checks that every check can fail and needs no human, and then you approve it. A plan you read and approve in full.`
  - Build card: `An edit guard refuses code edits until you approve the design. Then an implementer agent on a cheaper model writes the code in the task's own git worktree. It is told to commit and push after every scenario that passes, and the gates refuse work that exists only on your machine.`
  - Test card: `In a Spec task, the build gate runs every scenario's check again before the pull request is marked ready. It refuses while a check fails, while work exists only on your machine, or when the approved specs changed after approval.`
  - Deploy card: `A reviewer agent reviews the pull request. With a ChatGPT sign-in it runs on an OpenAI model, so a second vendor checks the work; without one it falls back to Claude Opus. Review ends only when no blocking finding is open. A babysitter agent keeps the pull request green. When it is ready, the app asks you whether to merge; only you approve a merge. A push guard refuses pushes to a branch whose pull request is merged or closed.`
  - Maintain card: `In the monitor stage the lead checks the pull request again after each turn. When the task is done, its workers stop and it offers to archive itself. In a Spec task, the approved change and its checks stay in the repository, next to the code. The app does not yet start work on its own from alerts or tickets.`
  - "Start Every Task as a Spec or a Plan" text: `In a project that uses the lifecycle, start a thread in its own git worktree and choose its kind. A Spec task changes behaviour and gets an OpenSpec change with checked scenarios. A Plan task works like plan mode: you read and approve a plan before any code changes.`
  - "You Approve the Contract" text: `Moving to build shows the design as a card, with tabs for the proposal, the specs and the design. Expand a scenario to see the command that verifies it. Nothing is built until you confirm.`
  - "Each Role Runs on Its Own Model" text: `The lead talks to you and delegates. The designer writes the contract, the implementer builds on a cheaper model, and the reviewer runs on an OpenAI model when you are signed in to ChatGPT, falling back to Claude Opus otherwise. Each worker is a thread named by its role, and the sidebar shows the task's stage and each worker's model vendor.`
  - "Try It" first paragraph: `There is no packaged release yet. Build it from source on macOS. You need Node 22.19 or newer, pnpm, a signed-in Claude Code, and the openspec and gh command line tools. To have the reviewer run on an OpenAI model, also sign in to "OpenAI (ChatGPT subscription)" under Settings > Providers.`
  - Verify: `node test/pi-gui-page.test.js content` exits 0, `grep -c "runs every change" src/en/pi-gui/index.njk` prints 0, `grep -c "Each stage ends with an artifact in git" src/en/pi-gui/index.njk` prints 0, and `grep -c "a second model checks" src/en/pi-gui/index.njk` prints 0.

## Review fix round 2

Review of head 41c9697. Three BLOCKING findings: all three accepted. This is the last allowed round, so each fix closes the whole class of problem, not only the reported case.

No scenario text changes. 8.1 and 8.2 make the existing checks stricter. 8.3 changes copy that no check asserts. No new capture run is needed: the seven committed images all decode with `dwebp` and match their recorded sizes, and the `design-approval.webp` alt text stays true for the current image.

New requirements on the setup:

- `parse5` becomes a dev dependency (8.1). This is the first npm dependency the change adds. The proposal's Impact is updated to say so.
- `npm test` now needs the `dwebp` command, from the same libwebp package as `cwebp` (8.2). It is installed on this machine (libwebp 1.6.0). CI runs no tests, so deploys are not affected.

- [x] 8.1 The page checks read the HTML the way a browser parses it (finding 1). The regex stripping in round 1 cannot match nesting, and regexes also miss `<textarea>` content, attribute values and the `hidden` attribute.
  - Run `npm install --save-dev parse5@^7.3.0`. Stay on 7.x: 8.x ships only ES modules, and the test files are CommonJS. Spike (designer, 2026-12-09): `parse5@7.3.0` exports a `require` build, is MIT, and its only dependency `entities@6.0.1` is already in `package-lock.json`.
  - In `test/pi-gui-page.test.js`, delete `visibleHtml`, `read`, `decode`, `stripTags`, `headings`, `tags` and `attr`. Keep `readRaw`. Add these functions:
    - `renderedElements(root)`: walk `childNodes` from `root` depth first. Skip `#comment` nodes. Skip any element that has a `hidden` attribute, together with its subtree. Return every other element node in document order. parse5 keeps `<template>` content in `node.content`, not in `childNodes`, so the walk never reaches it. The content of `script`, `style`, `noscript`, `textarea` and `title` is a text node, so no element is found in it.
    - `textOf(node)`: join the values of the `#text` nodes under `node`, reached by the same walk, then `trim()`.
    - `attrOf(el, name)`: `el.attrs.find((a) => a.name === name)?.value ?? null`. parse5 already decodes entities.
    - `readDom(file)`: `null` when the file is missing, otherwise `renderedElements(parse(readRaw(file)))`, using `const { parse } = require("parse5")`.
  - Every presence check uses `readDom` and filters by `tagName`:
    - `content`: `lang` comes from the `html` element. Use the `h1` elements, the `h1`, `h2` and `h3` texts, and the `href` of the `a` elements.
    - `layout`: `data-layout` on the `body` element, and `href` on `link` elements whose `rel` is `stylesheet`.
    - `images`: the `img` elements.
    - `home`: the `li` elements. For each one, run `renderedElements(li)` to find its `a` elements. Compare the link text with `textOf(a)` and the description with `textOf(li)`.
  - Every absence check uses the raw file and plain substring tests. Substring tests are stricter than the current regex, which misses single-quoted attributes. The checks: the pi-gui page has no U+2014 character and no `/css/style.css`; each home page has no `/css/pi-gui.css` and no `data-layout`.
  - Replace the `selfCheck` fixture with this string: `<!-- <h3>A</h3> --><template><template></template><h3>B</h3></template><textarea><h3>C</h3></textarea><p title="<h3>D</h3>"></p><div hidden><h3>E</h3></div><noscript><h3>F</h3></noscript><script>"<h3>G</h3>"</script><h3>Plan &amp; Build</h3><!-- <link rel="stylesheet" href="/css/pi-gui.css"> --><template><img src="/img/pi-gui/workers.webp" alt="x"></template><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul>`. Parse it with `renderedElements(parse(fixture))`. The `h1` to `h3` texts must equal `["Plan & Build"]`, and there must be no `link`, no `img` and no `li` element. On a mismatch, print `FAIL self-check: <what>` and exit 1. The self-check runs before any section, as today.
  - Why it fails before the fix: the round 1 `visibleHtml` with the regex heading match finds `B` (the nested template), `C`, `D`, `E` and `F` in this fixture.
  - Verify: `node test/pi-gui-page.test.js` exits 0. In a scratch copy, replace the Maintain heading in `src/en/pi-gui/index.njk` with `<template><template></template><h3>Maintain</h3></template>`: `node test/pi-gui-page.test.js content` exits 1. Wrapping it in `<div hidden>` also exits 1.

- [x] 8.2 The image check decodes every image (finding 2). A structural header check cannot prove that the image data decodes, so `dwebp` decodes each file.
  - In `test/pi-gui-images.test.js`, first run `spawnSync("dwebp", ["-version"])`. When it fails to start, print `dwebp not found. Install libwebp (macOS: brew install webp).` and exit 1.
  - For each of the seven files, after `webpSize`, run `spawnSync("dwebp", ["-quiet", file, "-pam", "-o", pam])`, where `pam` is `<name>.pam` in a folder made with `fs.mkdtempSync(path.join(os.tmpdir(), "pi-gui-images-"))`. Then check:
    - The exit status is 0. Otherwise fail with `<name>: dwebp could not decode it`.
    - The PAM header is lines up to `ENDHDR`, starting with `P7` and holding `WIDTH <w>`, `HEIGHT <h>` and `DEPTH <d>`. `WIDTH` and `HEIGHT` equal the `webpSize` result, and the PAM file holds at least header length + `w * h * d` bytes. Otherwise fail with `<name>: decoded size differs`.
  - Delete the temporary folder at the end.
  - Keep the `webpSize` structure checks and `test/webp-size.test.js` as they are. The page still takes its image sizes from `webpSize`, so the Eleventy build does not need `dwebp`.
  - In `scripts/capture-pi-gui.mjs`, add `dwebp` to the commands the prerequisite check requires, so a missing decoder fails before any model run.
  - In `README.md`, add `dwebp` to the capture prerequisites, and add one line under Test: `npm test` needs `dwebp` (libwebp).
  - Why it fails before the fix: the reviewer's forged files (the first 30 bytes, with RIFF size 22 and VP8 chunk size 10) pass today. `dwebp` rejects them with `BITSTREAM_ERROR` (the designer reproduced this on 2026-12-09).
  - Verify: `node test/pi-gui-images.test.js` exits 0 on the committed images. On a folder of the forged files, made with the reviewer's recipe, it exits 1. On a folder of 30-byte copies it exits 1.

- [x] 8.3 The page copy makes no unconditional claim that holds only sometimes (finding 3). The fork's `plugins/lifecycle/src/ask.ts` (`designTabs`) adds the Design tab only for a non-blank `design.md`. The designer also checked every other unconditional claim on the page against the fork. One more is false: `extensions/lifecycle.ts` runs gates only for moves into build, pr, review, monitor and done, so moving from discuss to design passes no gate. In `src/en/pi-gui/index.njk`, replace these two texts word for word:
  - The second paragraph under "Code Is No Longer the Bottleneck": `{{ piGui.name }} builds those controls into the app. A task moves forward one stage at a time and cannot skip one. From design on, every step forward passes a gate, and you approve what needs a person. In a Spec task, the contract is an OpenSpec change committed next to the code, so the pull request carries the intent, the checks and the code together.`
  - The "You Approve the Contract" text: `Moving to build shows the design as a card, with a tab for the proposal and one for the specs, plus a tab for the design document when the change has one. Expand a scenario to see the command that verifies it. Nothing is built until you confirm.`
  - Verify: `node test/pi-gui-page.test.js content` exits 0, and `grep -c "each step through a gate" src/en/pi-gui/index.njk` and `grep -c "with tabs for the proposal, the specs and the design" src/en/pi-gui/index.njk` each print 0.

- [x] 8.4 Run `npm test` (exits 0) and `npx prettier --check .` (exits 0). Commit and push.

## 9. Rework: Two Lead Features

Read `design.md` again in full first: Decisions 2, 5, 6, 7, 10 and 11, and the whole "Page Copy" section, changed. This group also fixes the two open review findings in `.pi/task/review-log.md` (hidden text inside a visible heading, and an entity-encoded stylesheet link), as a class (Decision 10). Commit and push after each task.

- [x] 9.1 Page test, class fixes (Decision 10). In `test/pi-gui-page.test.js`: add `isRendered(node)` and make `renderedElements` and `textOf` both use it; add `allElements(root)` and `stylesheetPaths(html, pageUrl, readLocal)`; replace the absence checks in `layout` with `stylesheetPaths` and an `allElements` walk for `data-layout`; add the decoded em-dash check over every text and attribute value in `allElements` next to the raw check; add the `pi-gui.css` check for `display:none` and `visibility:hidden` to `layout`; add the new `selfCheck` fixtures exactly as Decision 10 lists them. Why it fails before the fix: `textOf` returns "Maintain" for `<h3><span hidden>Maintain</span></h3>`, and the raw substring check misses `href="&#47;css/style.css"`. Verify: `node test/pi-gui-page.test.js layout` exits 0 on the current page. In a scratch copy of the repository, each of these makes the named section exit 1: the Maintain heading text wrapped in `<span hidden>` (`content`); `<link rel="stylesheet" href="&#47;css/style.css">` added to the layout (`layout`); `<style>@import "/css/style.css";</style>` added to the layout (`layout`); `.x { display: none }` added to `src/css/pi-gui.css` (`layout`).
- [x] 9.2 Page test, new structure. In `test/pi-gui-page.test.js`: replace `STAGES` and `FEATURES` with the `h2` list and the `h3` lists per `h2` from the content scenario, and check the `sdlc` and `workflows` ids and the two hero links before the first `h2`. Replace `IMAGES` with the nine names, and add the placement check from the images scenario (Decision 10, last paragraph). Change the "exactly the seven images" message to say nine. Verify: both sections fail on the current page (old headings, old images); they pass after 9.3 and 9.5.
- [x] 9.3 Page and home copy. Rewrite the body of `src/en/pi-gui/index.njk` with the "Page Copy" section of `design.md`, word for word, keeping the `shot` macro, the hero image eager and the others lazy, and the alt texts from Decision 6. Add the `.pillar` styles from Decision 2 to `src/css/pi-gui.css` without `display: none` or `visibility: hidden`. Change `pigui_description` in `src/_data/i18n/en.json`, `lv.json` and `fr.json` to the strings in Decision 5. Verify: `node test/pi-gui-page.test.js content`, `layout` and `home` exit 0.
- [x] 9.4 Capture script (Decision 7). In `scripts/capture-pi-gui.mjs`: change the prerequisites (drop `openspec` and `backlog`, require `$PI_GUI_DIR/pnpm-lock.yaml`); run `pnpm install --frozen-lockfile` before the build; require the bundled `openspec` and `backlog` after the build and use them in `createDemoProject`; add `src/cart.js` and the seven backlog tasks in the listed order; set the default model to `claude-sonnet-5-5` with thinking level `low`; set the sidebar width to 400; split `main` into `launch(profileDir)`, phase 1 and phase 2 exactly as listed; replace `SHOTS` with the nine names; and delete stale `.webp` files from `src/img/pi-gui/` before copying when that is the output folder. In `test/pi-gui-images.test.js`, replace the expected names with the nine. Update the capture prerequisites in `README.md` (drop `openspec` and `backlog`, say it runs `pnpm install --frozen-lockfile` in the checkout, and that one run costs about 1% of the Claude plan's 7-day limit). Verify: `node scripts/capture-pi-gui.mjs` with `PI_GUI_DIR` unset exits 1 with a clear message, and `node test/pi-gui-capture.test.mjs` exits 0.
- [x] 9.5 Run `PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs` to replace `src/img/pi-gui/`. Open each of the nine images and check that it shows what its alt text in Decision 6 says, with no card cut off, no `/tmp` or `/var/folders` path and no "New thread" title. `workers.webp` must be gone. Fix the script and run again until all nine are right. Verify: `node test/pi-gui-images.test.js` exits 0, `node test/pi-gui-page.test.js images` exits 0, and the capture scenario's check exits 0.
- [x] 9.6 Update `TESTLOG.md` to the nine images and the two lead sections. Verify: `npm test` exits 0, `npx prettier --check .` exits 0, and `grep -rn "$(printf '\342\200\224')" src scripts test openspec/changes/add-pi-gui-landing-page` prints nothing.
- [x] 9.7 Add `test/no-emdash.test.js` exactly as the last part of Decision 10 describes, and add `&& node test/no-emdash.test.js` to the end of the `test` script in `package.json`. Why it is needed: the em-dash fix in `scripts/no-emdash.js` and the `AGENTS.md` line in `.prettierignore` had no check. Verify: `node test/no-emdash.test.js && npx prettier --check .` exits 0; adding a line with U+2014 to any file under `test/` makes `node test/no-emdash.test.js` exit 1 and name that file; renaming `openspec/` makes it exit 1; adding a badly formatted line such as `const  x =1` to a file under `scripts/` makes `npx prettier --check .` exit 1. Undo each change after checking it. Keep the `AGENTS.md` line in `.prettierignore` as it is.
- [x] 9.8 Add `test/agent-instructions.test.js` and `test/docs.test.js` exactly as the end of Decision 10 describes. You may start from the prototypes in `/tmp/pigui-r3/ai/` (rename the output marks if you like; keep each check). Do this after 9.4 and 9.6, so the README, `package.json` and `TESTLOG.md` already hold what `docs.test.js` checks. Verify: `node test/agent-instructions.test.js` and `node test/docs.test.js` exit 0. On a scratch copy outside the repository (copy `AGENTS.md`, `README.md`, `TESTLOG.md` and `package.json`, and make `CLAUDE.md` a link to `AGENTS.md`), passing that folder as the first argument: replacing the `CLAUDE.md` link with a copy of `AGENTS.md` makes `agent-instructions.test.js` exit 1, and removing `workflow-leads.webp` from `TESTLOG.md` makes `docs.test.js` exit 1.

## 10. Review fix round 1 after redesign

Review of head 68a1c86, `.pi/task/review-log.md` lines 27 to 31. Five BLOCKING findings: all five accepted. The NOTE on `launch()` is fixed too (10.4), because the fix is two lines in a function this round already changes.

No scenario text changes. The layout scenario already requires links inside `noscript` and every `@import` to be found, and the images scenario already requires each `src` to point to a file in `_site/img/pi-gui/`; 10.1 and 10.2 make the checks do what the scenarios say. The copy in 10.3 changes no heading, link or image, so the content scenario is unchanged.

No new capture is needed for the images: no image or alt text changes, and the committed `workflow-leads.webp` already shows one Designer thread under each lead. Note that the pr gate runs the capture scenario's check again because the code changes, which costs about 1% of the Claude plan's 7-day limit and writes only to `/tmp/pi-gui-capture-check`.

Findings:

- Finding 1 (noscript link and `@import"..."` not found): accepted, reproduced. parse5 parses `noscript` as text when scripting is on, and the `@import` regex needs whitespace that CSS does not. Fixed as a class in 10.1: parse again with scripting off, and read `@import` with a tokenizer.
- Finding 2 (`/img/pi-gui/../hero.webp` accepted): accepted, reproduced with `new URL("/img/pi-gui/../hero.webp", "https://kirsteins.me/en/pi-gui/")`, which gives the path `/img/hero.webp`. Fixed as a class in 10.2: resolve every `src`, then require the decoded path to be a file directly in `/img/pi-gui/`.
- Finding 3 ("holds every task"): accepted. The fork's `locate()` makes the lifecycle active only in a task worktree of a project with `openspec/config.yaml`.
- Finding 4 (every subtask without a merge blocks its dependents): accepted. The epic-workflow spec counts a lead that ends `completed` as merged, so its dependents start.
- Finding 5 ("as soon as"): accepted. The epic-workflow spec starts at most `concurrency` subtasks and has the status "Ready - queued".
- Copy audit: every sentence of the page was checked against the fork at `41f4e9ae` (no spec or role change since `2719e4b1`). Besides findings 3 to 5, these claims were false or too strong and are fixed in 10.3:
  - "Nothing is built" and "before any code changes": the edit guard blocks only the `edit` and `write` tools (`lifecycle.ts`, the `tool_call` handler), not shell commands. The copy now says what the guard blocks and that the task does not move to build before approval.
  - "cannot skip one": a lead can end a task as completed or closed from any stage (`task-stages`).
  - "committed next to the code": nothing commits the change by itself. The gates refuse to move on while the worktree has uncommitted or unpushed work.
  - "The card gives ... a recommendation": the agent is told to give one (`user-questions`); nothing enforces it.
  - "each decision is yours" (Plan stage): in a workflow, the workflow agent answers the leads' questions.
  - "runs every scenario's check again": a check that passed on the same code is not run again (`build-gate`).
  - "Review ends only when ...": what is enforced is that the task cannot enter monitor while a blocking finding is open (`review-gate`).
  - "keeps the pull request green": the babysitter tries, with at most 3 attempts per failure.
  - "the lead checks the pull request": the plugin checks it when the lead's turn settles.
  - "its backlog task is marked Done": the plugin tries, and skips when the backlog tools are missing (`backlog-task-close`).
  - "Finished leads archive themselves": the runner archives a merged lead once it is idle.
  - "Start thread opens a new thread": it opens the New thread screen with the text filled in and sends nothing (`backlog-viewer`).
  - "in every thread": a server the user switched off, or one their own `mcp.json` replaces, is not the bundled one.
  - The board statuses missed "Blocked", and the banner also lists failed subtasks.
  - "It does two things that agents alone do not do": not checkable, removed.

- [x] 10.1 Stylesheet references, as a class (finding 1). Copy `openspec/changes/add-pi-gui-landing-page/reference/css-imports.js` verbatim to `scripts/css-imports.js` (CommonJS, exports `cssImports(css)`). In `test/pi-gui-page.test.js`: delete `IMPORT_RE` and the local `cssImports`, and `require("../scripts/css-imports.js")` instead. In `stylesheetPaths`, parse the HTML twice, with `parse(html)` and with `parse(html, { scriptingEnabled: false })`, and collect `link` and `style` references from `allElements` of both trees into the one set. Keep everything else in `stylesheetPaths` as it is. Add these fixtures to `selfCheck`, each with the page URL `https://kirsteins.me/en/pi-gui/`, each required to give a set that contains `/css/style.css`:
  - `<!doctype html><html><head><noscript><link rel="stylesheet" href="/css/style.css"></noscript></head><body></body></html>`
  - `<!doctype html><html><body><noscript><p><link rel=stylesheet href="/css/style.css"></p></noscript></body></html>`
  - `<style>` elements holding each of: `@import"/css/style.css";`, `@import'/css/style.css';`, `@import url(/css/style.css);`, `@IMPORT url(/css/style.css)`, `@\69mport "/css/style.css";`, `@import/* x */"/css/style.css";`, `@import "/css/st\79le.css";`, `@import u\72l("/css/style.css");`, and `@import` then a newline and a tab then `"/css/style.css";`
  - `<link rel="stylesheet" href="/css/a.css">` where `readLocal("/css/a.css")` returns `@import"style.css";`
    And this fixture, required to give a set without `/css/style.css`: `<style>/* @import "/css/style.css"; */ a::after { content: "@import '/css/style.css'"; } @importer "/css/style.css";</style>`.
    Why it fails before the fix: the two `noscript` fixtures and `@import"/css/style.css";` give empty sets today. Verify: `node test/pi-gui-page.test.js layout` exits 0. In a scratch copy of the repository, adding `<noscript><link rel="stylesheet" href="/css/style.css"></noscript>` to the head of `src/_includes/layouts/pi-gui.njk` makes it exit 1, and so does adding `<style>@import"/css/style.css";</style>` instead.

- [x] 10.2 Image paths, as a class (finding 2). In `test/pi-gui-page.test.js`, add `imageName(src)`: resolve `src` with `new URL(src, "https://kirsteins.me/en/pi-gui/")`, return `null` unless the origin is `https://kirsteins.me`, decode the path with `decodeURIComponent` (return `null` when that throws), return `null` unless the path starts with `/img/pi-gui/` and the rest has no `/` and no `\`, and otherwise return the rest (the file name). In `images`, use `imageName` for every image: the "exactly the nine images" list, the hero check and the placement check compare `imageName(src)`, and the file check reads `path.join(siteDir, "img/pi-gui", name)` and requires it to be a file. A `null` name fails the check for that image with the message `<src>: does not resolve to a file in /img/pi-gui/`. Add to `selfCheck`: `imageName` gives `hero.webp` for `/img/pi-gui/hero.webp`, `/img/pi-gui/hero.webp?v=2` and `../../img/pi-gui/hero.webp`, and `null` for `/img/pi-gui/../hero.webp`, `/img/pi-gui/%2e%2e/hero.webp`, `/img/pi-gui/sub/hero.webp`, `/img/pi-gui/hero%2Fx.webp`, `https://example.com/img/pi-gui/hero.webp` and `//example.com/img/pi-gui/hero.webp`. Why it fails before the fix: the current check uses `path.basename(src)` and `path.join(siteDir, src)`, so `/img/pi-gui/../hero.webp` passes when `_site/img/hero.webp` exists. Verify: `node test/pi-gui-page.test.js images` exits 0. In a scratch copy, copying `src/img/pi-gui/hero.webp` to `src/img/hero.webp` and changing the hero's `src` in the `shot` macro call to `/img/pi-gui/../hero.webp` (write the `img` element by hand for that test) makes it exit 1.

- [x] 10.3 Page copy (findings 3, 4 and 5 and the audit above). In `src/en/pi-gui/index.njk`, make exactly these replacements, word for word. Each old text occurs once. Keep every heading, link, image and alt text as it is.
  1. Replace:
     `description: "{{ piGui.name }} is a desktop app for the pi coding agent. It holds every task to an AI-native SDLC and runs whole epics as workflows."`
     with:
     `description: "{{ piGui.name }} is a desktop app for the pi coding agent. In a project set up for its task lifecycle, it holds each worktree task to an AI-native SDLC, and it runs whole epics as workflows."`
  2. Replace:
     `{{ piGui.name }} is a desktop app for the pi coding agent. It does two things that agents alone do not do. It holds each task to the stages and gates of an AI-native SDLC, and it runs a whole epic of tasks from one approval. Agents do the work. You make the calls that need judgment.`
     with:
     `{{ piGui.name }} is a desktop app for the pi coding agent. In a project set up for its task lifecycle, it holds each task you start in a worktree to the stages and gates of an AI-native SDLC. It can also run a whole epic of such tasks from one approval. Agents do the work. You make the calls that need judgment.`
  3. Replace:
     `Each task moves through stages and gates. Nothing is built before you approve its contract.`
     with:
     `Each lifecycle task moves through stages and gates. It does not move to build before you approve its contract.`
  4. Replace:
     `Approve a plan for a Backlog.md epic once. The app starts a lead for each subtask as soon as the subtasks it waits on are merged.`
     with:
     `Approve a plan for a Backlog.md epic once. A subtask gets its own lead after the subtasks it waits on are merged, when the workflow has a free slot.`
  5. Replace:
     `{{ piGui.name }} answers with two features. The task lifecycle keeps the controls in step with the agents on every task. Epic workflows let one person run many such tasks at once and still see every decision that needs them.`
     with:
     `{{ piGui.name }} answers with two features. The task lifecycle keeps the controls in step with the agents on each task it runs. Epic workflows let one person run many such tasks at once, and the leads' cards that need that person show in one thread.`
  6. Replace:
     `In a project set up for the task lifecycle, every task you start in its own worktree moves through the stages discuss, design, build, pr, review, monitor and done. A task moves forward one stage at a time and cannot skip one. From design on, every step forward passes a gate, and you approve what needs a person. In a Spec task, the contract is an OpenSpec change committed next to the code, so the pull request carries the intent, the checks and the code together.`
     with:
     `In a project set up for the task lifecycle, each task you start in its own worktree has a stage: discuss, design, build, pr, review, monitor or done. A task moves forward one stage at a time and cannot skip a stage, except that its lead can end it early as completed or closed. From design on, each step forward passes a gate, and you approve what needs a person. In a Spec task, the contract is an OpenSpec change in the task's worktree, and the gates refuse to move on while it is not committed and pushed, so the pull request carries the intent, the checks and the code together.`
  7. Replace:
     `A Plan task works like plan mode: you read and approve a plan before any code changes.`
     with:
     `A Plan task works like plan mode: you read and approve a plan before the task moves to build.`
  8. Replace:
     `When an agent needs a decision, it asks with a card in the thread, not a modal. The card gives the context, the options and a recommendation. Click an option or type your own answer. The sidebar marks every thread that waits for you.`
     with:
     `When a lifecycle agent needs a decision, it asks with a card in the thread, not a modal. It is told to give the context, the options and the one it recommends. Click an option or type your own answer. The sidebar marks each thread that waits for you.`
  9. Replace:
     `Expand a scenario to see the command that verifies it. Nothing is built until you confirm. If the contract has to change during review, the lead asks again on a card that shows only what changed since your approval.`
     with:
     `Expand a scenario to see the command that verifies it. The task does not move to build until you confirm. If the contract has to change during review, the lead can record the change without leaving review, and you approve it on a card that shows only what changed since your approval.`
  10. Replace:
      `and each row says Running, Needs you, Waiting on, Ready - queued, Done or Failed. A summary counts what is done and how many slots are in use, and a banner lists every subtask that needs you. When several designs are ready, one button approves them all.`
      with:
      `and each row says Running, Needs you, Waiting on, Ready - queued, Blocked, Done or Failed. A summary counts what is done and how many slots are in use, and a banner lists each subtask that needs you or failed. When several designs are ready, one button approves them all.`
  11. Replace:
      `When every subtask it waits on is merged, a subtask gets a normal task lead in a new worktree, branched from the newest commit of the base branch. Each lead runs the full lifecycle and sits under the workflow thread in the sidebar. The workflow agent answers the leads' questions, or asks you when it should not decide alone, and each answer shows in the workflow thread with who decided and why. Cards that need you, such as design approvals, show in the workflow thread with the subtask's name.`
      with:
      `While the workflow thread is not archived, a subtask gets a normal task lead once every subtask it waits on is merged and the workflow has a free slot. If the lead cannot start, the subtask fails. The lead starts in a new worktree, branched from the newest commit of the base branch on origin. It runs the full lifecycle and sits under the workflow thread in the sidebar. The workflow agent answers the leads' questions, and it is told to ask you when it should not decide alone. Each answer shows in the workflow thread with who decided and why. Cards that need you, such as design approvals, show in the workflow thread with the subtask's name.`
  12. Replace:
      `A lead's pull request is merged on the standing approval you gave the plan, once it is ready, its checks pass and no blocking finding is open. Finished leads archive themselves with their workers. If a subtask ends without a merge, the workflow thread is told, and the subtasks that wait on it stay blocked until you approve a change to the plan. By default at most five agent turns run at once across the app: a turn that an agent or a workflow starts waits for a free slot and then starts on its own, and your own messages always start.`
      with:
      `Once a lead's pull request is ready, has no conflicts and no failing or pending checks, and its review has no open blocking finding, the app tells the lead to merge it on the standing approval you gave the plan. Once a merged lead is idle, the app archives it with its workers. A lead that ends as completed, because its work is already on the base branch, counts as merged: the subtasks that wait on it can start, and the workflow thread is told. A subtask fails when its lead is closed or cannot start. The subtasks that wait on it stay blocked, and the workflow thread is told to check with you. They stay blocked until that lead reaches done without being closed, or until you approve a change to the plan. By default at most five agent turns run at once across the app. A turn that an agent or a workflow starts waits for a free slot and then starts on its own. Your own messages start at once.`
  13. Replace:
      `A task starts in a discuss stage, where the lead agent asks you questions as cards, so each decision is yours and stays in the thread. An epic in the backlog becomes a workflow plan that you approve once.`
      with:
      `A task starts in a discuss stage, where the lead asks you its questions as cards, and your answers stay in the thread. In a workflow, the workflow agent answers the leads' questions instead, or asks you, and records each answer. An epic in the backlog becomes a workflow plan that you approve once.`
  14. Replace:
      `A designer agent writes the contract: an OpenSpec change for a Spec task, or a plan for a Plan task.`
      with:
      `The lead cannot edit files, so a designer agent writes the contract: an OpenSpec change for a Spec task, or a plan for a Plan task.`
  15. Replace:
      `An edit guard refuses code edits until you approve the design. Then an implementer agent on a cheaper model writes the code in the task's own git worktree. It is told to commit and push after every scenario that passes, and the gates refuse work that exists only on your machine. A workflow runs several leads at once, each in its own worktree.`
      with:
      `Until you approve the design, an edit guard refuses the agents' edit and write tool calls in the task's worktree, except in the OpenSpec folder, the backlog and the task's own state. Then an implementer agent on a cheaper model writes the code in the task's own git worktree. It is told to commit and push after each scenario that passes, and the gates refuse to move on while work exists only on your machine. A workflow runs several leads at once, each in its own worktree.`
  16. Replace:
      `In a Spec task, the build gate runs every scenario's check again before the pull request is marked ready, and the monitor gate checks them again on the final code. The gates refuse while a check fails, while work exists only on your machine, or when the approved specs changed after approval.`
      with:
      `In a Spec task, the build gate requires every scenario's check to pass on the pushed code before the pull request is marked ready, and the monitor gate requires the same on the final code. A check that already passed on the same code is not run again. The gates refuse while a check fails, while work exists only on your machine, or when the approved specs changed after approval.`
  17. Replace:
      `Review ends only when no blocking finding is open. A babysitter agent keeps the pull request green. For a single task, the app asks you whether to merge once the pull request is ready. In a workflow, your approval of the plan is the standing approval to merge each lead's ready, passing pull request. A push guard refuses pushes to a branch whose pull request is merged or closed.`
      with:
      `The task cannot move to monitor while a blocking finding is open. In monitor, a babysitter agent works to keep the pull request green. For a single task, the app asks you whether to merge once the pull request is ready. In a workflow, your approval of the plan is the standing approval to merge each lead's pull request once it is ready, passing and free of open blocking findings. A push guard refuses git pushes from the task's threads to a branch whose pull request is merged or closed.`
  18. Replace:
      `In the monitor stage the lead checks the pull request again after each turn. When a task is merged, its workers stop and its backlog task is marked Done. A single task then offers to archive itself, and a workflow archives its finished leads on its own and starts the next subtasks with no person in the path.`
      with:
      `In the monitor stage the app checks after each of the lead's turns whether the pull request is ready to merge. When a task reaches done, the app stops its workers and tries to set its linked backlog task to Done after a merge. A single task then offers to archive itself. A workflow archives its finished leads on its own and starts the next subtasks without a person starting them.`
  19. Replace:
      `Start thread opens a new thread with the task already named in the message box.`
      with:
      `Start thread opens the New thread screen with "Pick up" and the task's ID and title already typed in the message box.`
  20. Replace:
      `Vercel, Cloudflare, OpenRouter and Chrome DevTools are in every thread without an mcp.json.`
      with:
      `Vercel, Cloudflare, OpenRouter and Chrome DevTools come with the app, so threads can use them without an mcp.json.`
  21. Replace:
      `This fork adds the task lifecycle and epic workflows on top.`
      with:
      `This fork adds the task lifecycle and epic workflows on top, among other changes.`
      Verify: `node test/pi-gui-page.test.js` exits 0, and `grep -c -E "every task|as soon as|Nothing is built|before any code changes|archive themselves|cannot skip one\.|agents alone" src/en/pi-gui/index.njk` prints 0.

- [x] 10.4 Capture script. In `launch()` in `scripts/capture-pi-gui.mjs`, wrap everything after `electron.launch(...)` in `try`; in `catch (err)`, run `await launched.close().catch(() => {})` and then `throw err` (the NOTE). In phase 2, after expanding the tree and before capturing `workflow-leads.webp`, fail with `the sidebar does not show one Designer thread per lead` unless the sidebar has exactly 2 `.session-row` elements that hold a `.session-row__stage`, and exactly 2 whose `.session-row__title` text starts with `Designer:`. This keeps the `workflow-leads.webp` alt text true on every run. Do not run the capture for this task. Verify: `node --check scripts/capture-pi-gui.mjs` exits 0, and `node scripts/capture-pi-gui.mjs` with `PI_GUI_DIR` unset still exits 1 with its message.

- [x] 10.5 Run `npm test`, `node test/agent-instructions.test.js`, `node test/docs.test.js` and `npx prettier --check .`, all exit 0. Commit and push.

## 11. Review fix round 2 after redesign

Review of head aa61ce8, `.pi/task/review-log.md` lines 36 to 40. Five BLOCKING findings: all five accepted. This is the last fix round.

**Approach: an allowlist (option A).** Three rounds of findings came from the same cause: the test re-implemented how a browser finds stylesheets and resolves URLs, and every rule opened a new edge case (comments, nested templates, hidden spans, entities, `noscript`, `@import` without a space, end of input, CRLF, `<base>`). The allowlist does not model the browser. It permits a short list of HTML elements and attributes, exactly one stylesheet link per page, and stylesheets with no backslash and no `@` other than `@media` (plus the home pages' one Google Fonts import line). Anything else fails, so no unknown way of loading a stylesheet can pass. It needs no CSS tokenizer and no browser dependency. A prototype (now `reference/allowlist.js`) passed on the built site as it is and rejected every reviewer reproduction from all rounds. Option B (a headless browser) was rejected: it would add Playwright and a browser download to this repository and its pre-commit hook.

**Scenario text changes, so the user must approve an amendment:**

- Layout scenario "Only the pi-gui page uses the pi-gui layout and stylesheet": the requirement text and all bullets after WHEN are replaced. The old bullets described finding stylesheet references (links anywhere, `@import` in `style` elements and in stylesheets, followed recursively). The new bullets require: `pi-gui.css` with no backslash, `@` only as `@media` followed by a space or `(`, and nothing hidden; `style.css` with no backslash, `@import` lines only of the form `@import url("https://fonts.googleapis.com/...");`, and other `@` only as `@media`; in the pi-gui page and the three home pages only the listed elements and attributes; exactly one `link` per page with exactly `rel="stylesheet"` and the page's own `href`; the `data-layout` rules as before; and a self-check that rejects the listed injections.
- Images scenario "Every screenshot exists, sits with its feature, has alt text and is shown at half its pixel size": the bullet "each `src` points to an existing file in `_site/img/pi-gui/` and each `alt` is non-empty" becomes "each `src` attribute is exactly `/img/pi-gui/` followed by the image's file name, that file exists in `_site/img/pi-gui/`, the page has no `base` element, and each `alt` is non-empty".
- No other scenario changes. The commit of 11.1 also commits these spec edits.

**Capture run: not needed.** No image, alt text or capture step changes. The pr gate will run the capture check again because code changes (about 1% of the 7-day plan limit, written to `/tmp` only).

Findings:

- Finding 1 (`cssImports("@")` never ends): accepted. `/[A-Za-z0-9_\-]/.test(undefined)` tests the string "undefined" and is true. Closed by deleting the tokenizer (11.1); the allowlist's `@` check is a plain `indexOf` loop that ends at the end of the text. The self-check runs it on `@`.
- Finding 2 (backslash, CRLF inside a quoted `@import`): accepted. Closed by forbidding any backslash in both stylesheets and any `@` other than `@media` in `pi-gui.css`.
- Finding 3 (`<base href>` moves where images load from): accepted. Closed by not allowing the `base` element at all and by requiring each `src` to be the exact root-relative path. `srcset`, `picture` and `source` are not allowed either.
- Finding 4 (five turns at most): accepted. The turn-slots spec gates only starts made by agents, workflows, schedules and child notices; a start the user makes passes at once and counts; the limit is a setting that is on at 5 for a new profile and can be changed or turned off.
- Finding 5 (Spec-only card described for every task): accepted. A Plan task's card is "Execute this plan: <task name>?" with the whole plan and no tabs (`plan-gates`).
- Copy re-audit for Spec-only behaviour, defaults stated as limits, and configurable things stated as fixed. Besides findings 4 and 5, three sentences described Spec-only behaviour for every task: the model check at design (a Plan task has none), "commit and push after each scenario" (a Plan task has no scenarios), and "the gates refuse while a check fails" (a Plan task runs no checks). The board's batch button approves only cards titled "Approve design:", which are Spec designs. No other default or setting is stated as fixed: the role models are fixed by the fork's `role-models` spec, the workflow concurrency comes from the approved plan, and the MCP servers are described as switchable.

- [x] 11.1 Allowlist layout check (findings 1, 2 and 3). In `test/pi-gui-page.test.js`:
  - Delete `stylesheetPaths`, `cssImports` and its `require`, `sheetPath`, `readLocalSite`, `pageUrlOf`, `ORIGIN` if nothing else uses it, and every `selfCheck` fixture for them. Delete `scripts/css-imports.js`.
  - Add `ELEMENTS`, `ATTRS`, `pageProblems(html, sheet)` and `cssProblems(css, kind)` exactly as in `openspec/changes/add-pi-gui-landing-page/reference/allowlist.js` (reuse the file's existing `allElements` if it is the same walk: every element, also `template` content).
  - Rewrite `layout` to the new scenario: `cssProblems(<_site/css/pi-gui.css>, "pi-gui")` and `cssProblems(<_site/css/style.css>, "site")` must be empty and `pi-gui.css` must not be empty; `pageProblems(<page>, "/css/pi-gui.css")` for the pi-gui page and `pageProblems(<page>, "/css/style.css")` for each home page must be empty; the pi-gui page's `body` has `data-layout="pi-gui"`; no element of a home page has a `data-layout` attribute. Print each problem on its own failing line.
  - Add to `selfCheck`, with the valid page `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>x</title><link rel="stylesheet" href="/css/pi-gui.css">HEAD</head><body data-layout="pi-gui"><main><h1>x</h1><img class="shot" src="/img/pi-gui/hero.webp" alt="x" width="1" height="1" loading="lazy" decoding="async">BODY</main></body></html>`: with HEAD and BODY empty, `pageProblems(page, "/css/pi-gui.css")` is empty. Each of these gives at least one problem (H = put in HEAD, B = put in BODY):
    - H `<link rel="stylesheet" href="&#47;css/style.css">`
    - H `<link rel="StyleSheet alternate" href="https://kirsteins.me/css/../css/style.css?v=2">`
    - H `<link rel="stylesheet" href="../../css/style.css">`
    - H `<link rel="stylesheet" href="/css/%73tyle.css">`
    - H `<style>/* x */ @import url( "/css/style.css" );</style>`
    - H `<style>@import"/css/style.css";</style>`
    - H `<template><link rel="stylesheet" href="/css/style.css"></template>`
    - H `<noscript><link rel="stylesheet" href="/css/style.css"></noscript>`
    - B `<noscript><p><link rel=stylesheet href="/css/style.css"></p></noscript>`
    - H `<base href="https://example.com/">`
    - H `<meta http-equiv="Link" content="</css/style.css>; rel=stylesheet">`
    - H `<script>1</script>`
    - B `<svg><style>@import "/css/style.css";</style></svg>`
    - B `<p style="color:red">x</p>`
    - B `<img src="/img/pi-gui/hero.webp" alt="x" srcset="/x.webp 2x">`
    - B `<picture><source srcset="/x.webp"></picture>`
    - B `<iframe src="/x"></iframe>`
    - B `<template><template></template><h3>Maintain</h3></template>`
    - B `<textarea><link rel="stylesheet" href="/css/style.css"></textarea>`
    - the valid page with `/css/pi-gui.css` replaced by `/css/style.css`
  - Also in `selfCheck`: `cssProblems(x, "pi-gui")` is not empty for each of `@import"/css/style.css";`, `@IMPORT url(/css/style.css)`, `@\69mport "/css/style.css";`, `@import "/css/st` + backslash + CR + LF + `yle.css";`, `@`, `@media`, `a{}@`, `.x { display : none }` and `@import url("https://fonts.googleapis.com/css2?f=A");`, and is empty for `@media (max-width: 900px) { .a { color: red } }`, `@media screen { }` and the empty string. `cssProblems(x, "site")` is empty for `@import url("https://fonts.googleapis.com/css2?family=A:wght@0,1;1,1&display=swap");` + LF + `@media (max-width: 600px) {}`, and not empty for `@import url("https://evil.example/x.css");`, `@import"/css/pi-gui.css";`, two spaces + `@import url("https://fonts.googleapis.com/x");`, `a{}@import url("https://fonts.googleapis.com/x");`, and `@import url("https://fonts.googleapis.com/x");` + LF + `.a{content:"\40"}`.
  - Keep every content self-check fixture from earlier rounds as it is.
    Why it fails before the fix: `cssImports("@")` does not return; the CRLF import and the `<base>` page pass today. Verify: `node test/pi-gui-page.test.js layout` exits 0. In a scratch copy, each of these makes it exit 1: `<noscript><link rel="stylesheet" href="/css/style.css"></noscript>` in the head of `src/_includes/layouts/pi-gui.njk`; `<base href="https://example.com/">` there; `@import "/css/st` + backslash + CRLF + `yle.css";` prepended to `src/css/pi-gui.css`; a lone `@` appended to `src/css/pi-gui.css` (the test must end within 60 s).

- [x] 11.2 Image check (finding 3). In `test/pi-gui-page.test.js`, replace `imageName(src)` with: return the name when `src` matches `^/img/pi-gui/([a-z0-9-]+\.webp)$`, otherwise `null`. In `images`, also fail when `allElements` of the page holds a `base` element (`the page has a base element`). Replace the `imageName` self-check cases: `hero.webp` for `/img/pi-gui/hero.webp`; `null` for `/img/pi-gui/../hero.webp`, `/img/pi-gui/%2e%2e/hero.webp`, `/img/pi-gui/sub/hero.webp`, `/img/pi-gui/hero%2Fx.webp`, `https://example.com/img/pi-gui/hero.webp`, `//example.com/img/pi-gui/hero.webp`, `../../img/pi-gui/hero.webp`, `/img/pi-gui/hero.webp?v=2` and `&#47;img/pi-gui/hero.webp` as a raw string. Why it fails before the fix: with `<base href="https://example.com/">` in the layout, `images` exits 0 today. Verify: `node test/pi-gui-page.test.js images` exits 0; in a scratch copy, adding `<base href="https://example.com/">` to the head of `src/_includes/layouts/pi-gui.njk` makes it exit 1.

- [x] 11.3 Page copy (findings 4 and 5, and the re-audit). In `src/en/pi-gui/index.njk`, make exactly these replacements, word for word. Each old text occurs once. Keep every heading, link, image and alt text.
  1. Replace:
     `Moving to build shows the design as a card, with a tab for the proposal and one for the specs, plus a tab for the design document when the change has one. Expand a scenario to see the command that verifies it. The task does not move to build until you confirm.`
     with:
     `In a Spec task, moving to build shows the design as a card, with a tab for the proposal and one for the specs, plus a tab for the design document when the change has one. Expand a scenario to see the command that verifies it. In a Plan task, the card shows the whole plan instead. The task does not move to build until you confirm.`
  2. Replace:
     `When several designs are ready, one button approves them all.`
     with:
     `When several leads' Spec designs wait for approval, one button approves them all.`
  3. Replace:
     `By default at most five agent turns run at once across the app. A turn that an agent or a workflow starts waits for a free slot and then starts on its own. Your own messages start at once.`
     with:
     `The app also limits turns that agents, workflows and schedules start. By default, such a turn waits while five turns already run across the app, and it starts on its own when one ends. You can change the number, or switch the limit off, in Settings > Agent turns. Turns you start yourself do not wait, and they count toward the limit.`
  4. Replace:
     `A script validates the change, a separate model call that sees only the change checks that every check can fail and needs no human, and then you approve it. A plan you read and approve in full.`
     with:
     `In a Spec task, a script validates the change, a separate model call that sees only the change checks that every check can fail and needs no human, and then you approve it. In a Plan task, you read and approve the plan in full, with no model check.`
  5. Replace:
     `It is told to commit and push after each scenario that passes, and the gates refuse to move on while work exists only on your machine.`
     with:
     `In a Spec task, it is told to commit and push after each scenario that passes. In both kinds of task, the gates refuse to move on while work exists only on your machine.`
  6. Replace:
     `The gates refuse while a check fails, while work exists only on your machine, or when the approved specs changed after approval.`
     with:
     `These gates also refuse when the approved specs changed after approval. A Plan task runs no scenario checks: before its pull request stage, its work only has to be committed, pushed and in an open pull request.`
     Verify: `node test/pi-gui-page.test.js` exits 0, and `grep -c -E "at most five|Moving to build shows|When several designs" src/en/pi-gui/index.njk` prints 0.

- [x] 11.4 Run `npm test`, `node test/agent-instructions.test.js`, `node test/docs.test.js`, `node test/no-emdash.test.js` and `npx prettier --check .`, all exit 0, and `grep -rn css-imports scripts test` prints nothing. Commit and push. The commit with 11.1 includes the edited `specs/pi-gui-landing-page/spec.md`, `design.md`, `tasks.md` and `reference/allowlist.js`, and the deletion of `reference/css-imports.js`.

## 12. Turn-limit copy

The user closed review-log lines 44 and 45 without a fix, and asked for line 46 to be fixed. Line 46 is accepted: by the turn-slots spec, a held start is granted when a slot frees, not when a turn ends. A running turn frees its slot while a question for the user is open, and a turn can end without freeing a slot for a held start when user-started turns still hold every slot. No scenario and no test changes. No capture run is needed.

- [x] 12.1 In `src/en/pi-gui/index.njk`, replace exactly this text (it occurs once):
      `By default, such a turn waits while five turns already run across the app, and it starts on its own when one ends.`
      with:
      `By default, such a turn waits while all five slots are in use across the app, and it starts on its own when a slot frees up. A turn that waits for your answer to a question holds no slot.`
      Verify: `node test/pi-gui-page.test.js` exits 0, `grep -c "when one ends" src/en/pi-gui/index.njk` prints 0, and `npm test` exits 0. Commit and push.

## 13. Unlisted page

The design was reopened: the user merges now and publishes the page unlisted (design.md Decision 5). Groups 1 to 12 are history. The home-link scenario is replaced by the scenario "Nothing links to the page and only the page asks not to be indexed". No screenshot and no capture change.

- [x] 13.1 Home pages and strings. Run `git checkout origin/main -- src/en/index.njk src/lv/index.njk src/fr/index.njk src/_data/i18n/en.json src/_data/i18n/lv.json src/_data/i18n/fr.json`. Verify: `git diff origin/main --stat -- src/en/index.njk src/lv/index.njk src/fr/index.njk src/_data/i18n` prints nothing, and `grep -rn pigui_description src` prints nothing.
- [x] 13.2 Robots meta. In `src/_includes/layouts/pi-gui.njk`, add the line `<meta name="robots" content="noindex" />` right after the description `meta`. Change no other layout.
- [x] 13.3 Page test. In `test/pi-gui-page.test.js`: delete `_site/` with `fs.rmSync(siteDir, { recursive: true, force: true })` before the build; replace the section name `home` with `unlisted` in `SECTIONS`; delete `home()`; add `unlisted()` that does exactly what the scenario says, as in the prototype `/tmp/pigui-r3/unlisted.cjs` (walk every file in `_site/`; allowed file types; for every HTML file other than `en/pi-gui/index.html`, no raw `/en/pi-gui` ignoring case, no `a` in `allElements` whose decoded `href` resolved with `new URL(href, "https://kirsteins.me/<dir>/")` has a lowercased path starting with `/en/pi-gui`, and no `meta` whose lowercased `name` is `robots`; for the pi-gui page, exactly one such `meta`, with `content` exactly `noindex`; and the pi-gui page must exist). Reuse the file's `allElements` and `attrOf`. Verify: `node test/pi-gui-page.test.js unlisted` exits 0, and `node test/pi-gui-page.test.js` exits 0. On a scratch copy of the repository, each of these makes `node test/pi-gui-page.test.js unlisted` exit 1: adding `<li><a href="/en/pi-gui/">x</a></li>` to `src/en/index.njk`; adding `<li><a href="../en/pi-gui/">x</a></li>` to `src/lv/index.njk`; removing the robots `meta` from the pi-gui layout; adding `<meta name="ROBOTS" content="noindex" />` to `src/_includes/layouts/base.njk`; adding a file `src/sitemap.njk` with `permalink: /sitemap.xml` in its front matter.
- [x] 13.4 Docs. In `TESTLOG.md`, replace the line "The English, Latvian and French home pages link to the pi-gui page" with "The pi-gui page is unlisted: no other built page links to it, the build makes no sitemap or feed, and only the pi-gui page has `<meta name=\"robots\" content=\"noindex\">`". In the README's "pi-gui Page" section, add one sentence: "The page is published unlisted: nothing links to it and it asks search engines not to index it. The launch pass adds the home page links." Verify: `node test/docs.test.js` exits 0.
- [x] 13.5 Run `npm test`, `node test/agent-instructions.test.js`, `node test/docs.test.js`, `node test/no-emdash.test.js` and `npx prettier --check .`, all exit 0. Commit and push, including the edited `specs/pi-gui-landing-page/spec.md`, `design.md`, `proposal.md` and `tasks.md`.
