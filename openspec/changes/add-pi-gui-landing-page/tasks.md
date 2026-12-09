# Tasks

Read `design.md` first. It holds the copy, the selectors and every decision. Commit and push after each scenario that passes.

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
  - Add `function selfCheck()` and call it once before any section runs, also when a section is named. It runs `visibleHtml` on this fixture: `<!-- <h3>Maintain</h3> --><h3>Plan</h3><!--\n<link rel="stylesheet" href="/css/pi-gui.css">\n--><!-- <img src="/img/pi-gui/workers.webp" alt="x"> --><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul><template><h2>Hidden</h2></template>`. It checks that `headings(...)` equals `["Plan"]`, and that `tags(..., "link")`, `tags(..., "img")` and the `<li>` matches are all empty. On any mismatch it prints `✗ self-check: <what>` and exits 1.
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
  - Replace the `selfCheck` fixture with this string: `<!-- <h3>A</h3> --><template><template></template><h3>B</h3></template><textarea><h3>C</h3></textarea><p title="<h3>D</h3>"></p><div hidden><h3>E</h3></div><noscript><h3>F</h3></noscript><script>"<h3>G</h3>"</script><h3>Plan &amp; Build</h3><!-- <link rel="stylesheet" href="/css/pi-gui.css"> --><template><img src="/img/pi-gui/workers.webp" alt="x"></template><ul><!-- <li><a href="/en/pi-gui/">pi-gui</a> - x</li> --></ul>`. Parse it with `renderedElements(parse(fixture))`. The `h1` to `h3` texts must equal `["Plan & Build"]`, and there must be no `link`, no `img` and no `li` element. On a mismatch, print `✗ self-check: <what>` and exit 1. The self-check runs before any section, as today.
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
