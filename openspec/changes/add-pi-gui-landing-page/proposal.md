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
- No new npm dependencies. The capture script uses Playwright and Electron from the pi-gui checkout it captures.
- Merging to `main` publishes the page. The user merges only after the fork is renamed.
