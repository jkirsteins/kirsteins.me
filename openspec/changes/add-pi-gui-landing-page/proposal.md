# Proposal

## Why

The user's fork of pi-gui adds a task lifecycle that enforces an AI-native SDLC, in the sense of Anthropic's playbook "The AI-native SDLC". Nothing explains this to anyone yet. A landing page on kirsteins.me presents the fork as a product, shows what it adds over upstream pi-gui with real screenshots, and links to the source.

## What Changes

- A new English page at `/en/pi-gui/` with its own product-style layout and stylesheet. The rest of the site keeps its editorial style.
- The page maps the playbook's six stages (Plan, Design, Build, Test, Deploy, Maintain) to what the fork enforces, and presents six fork-only features, each with a real screenshot.
- The product name and the repository links live in one data file, `src/_data/piGui.json`, so a later rename touches one place.
- The English, Latvian and French home pages link to the page from their project lists.
- A capture script, `scripts/capture-pi-gui.mjs`, launches a fresh build of the fork with Playwright in a private demo workspace, runs a real lifecycle task with a real model, and writes the seven screenshots at 2x as WebP. It can run again after the rename.
- The site tests gain checks for the page, its images and the home page links. The build test stops requiring an article that was never committed, so `npm test` passes again.
- The pull request also carries the task lifecycle setup and two small fixes the checks need. See Impact.

## Capabilities

### New Capabilities

- `pi-gui-landing-page`: the product page for the pi-gui fork, its screenshots, and the links to it from the home pages.
- `pi-gui-screenshots`: the repeatable scripted capture of the page's screenshots from a private demo run.
- `site-tests`: what `npm test` checks for the whole site.

### Modified Capabilities

None. The repository has no specs yet.

## Impact

- New files: `src/en/pi-gui/index.njk`, `src/_includes/layouts/pi-gui.njk`, `src/css/pi-gui.css`, `src/_data/piGui.json`, `src/_data/piGuiImages.js`, `src/img/pi-gui/*.webp`, `scripts/webp-size.js`, `scripts/capture-pi-gui.mjs`, `scripts/personal-text.mjs`, and three test files.
- Changed files: the three home pages, the three i18n files, `test/build.test.js`, `package.json` (test and capture scripts), `README.md`, `TESTLOG.md`.
- Lifecycle setup files: `AGENTS.md` gains the OpenSpec section, and `CLAUDE.md` becomes a symlink to `AGENTS.md`. Both come from commit ed67167 "chore: set up OpenSpec and agent instructions", which set up OpenSpec on the primary checkout's `main` but was never pushed. This branch is based on it, so they ride in this pull request together with the `openspec/` folder the change lives in.
- `scripts/no-emdash.js`: two comments that held a literal em dash now say `U+2014`, so the em-dash check over `scripts` passes. The script's behaviour does not change.
- `.prettierignore`: adds `AGENTS.md`. The task lifecycle manages that file, and its lifecycle block does not match Prettier's format, so `npx prettier --check .` would fail on it.
- One new dev dependency, `parse5` (7.x), so the page test reads HTML the way a browser parses it. `npm test` also needs the `dwebp` command (libwebp, the package that provides `cwebp`) to decode the screenshots. The capture script uses Playwright and Electron from the pi-gui checkout it captures.
- Merging to `main` publishes the page. The user merges only after the fork is renamed.
