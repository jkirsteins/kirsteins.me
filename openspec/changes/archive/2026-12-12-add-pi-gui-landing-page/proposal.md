# Proposal

## Why

The user's fork of pi-gui adds two things that upstream pi-gui does not have. The first is a task lifecycle that enforces an AI-native SDLC, in the sense of Anthropic's playbook "The AI-native SDLC". The second is epic workflows, which run a whole Backlog.md epic from one approval. Nothing explains these to anyone yet. A landing page on kirsteins.me presents the fork as a product built around these two features, shows them with real screenshots, and links to the source.

## What Changes

- A new English page at `/en/pi-gui/` with its own product-style layout and stylesheet. The rest of the site keeps its editorial style.
- The hero and the page lead with two features of equal rank: first the built-in AI-native SDLC, then epic workflows. Each has three features with a real screenshot. A stage map then ties the playbook's six stages (Plan, Design, Build, Test, Deploy, Maintain) to both. Other fork-only features follow as supporting sections.
- The product name and the repository links live in one data file, `src/_data/piGui.json`, so a later rename touches one place.
- The page is published unlisted: nothing on the site links to it, the build makes no sitemap or feed, and the page asks search engines not to index it. The home page links come in a later launch pass with the rename.
- A capture script, `scripts/capture-pi-gui.mjs`, installs and builds the fork and runs it with Playwright in a private demo workspace. With a real model, it runs a Spec task and an epic workflow up to their design approvals, and writes nine screenshots at 2x as WebP. It can run again after the rename.
- The site tests check the page structure, the layout, the images, and that the page stays unlisted. They count only rendered content. The pages may use only allowlisted HTML and one stylesheet link each, and the stylesheets may import nothing but the site's Google Fonts file, so the tests can prove which stylesheet each page loads. The build test stops requiring an article that was never committed, so `npm test` passes again.
- The pull request also carries the task lifecycle setup and two small fixes the checks need. See Impact.

## Capabilities

### New Capabilities

- `pi-gui-landing-page`: the product page for the pi-gui fork, its screenshots, and how it stays unlisted until the launch.
- `pi-gui-screenshots`: the repeatable scripted capture of the page's screenshots from a private demo run.
- `site-tests`: what `npm test` checks for the whole site.

### Modified Capabilities

None. The repository has no specs yet.

## Impact

- New files: `src/en/pi-gui/index.njk`, `src/_includes/layouts/pi-gui.njk`, `src/css/pi-gui.css`, `src/_data/piGui.json`, `src/_data/piGuiImages.js`, nine `src/img/pi-gui/*.webp` files, `scripts/webp-size.js`, `scripts/capture-pi-gui.mjs`, `scripts/capture-env.mjs`, `scripts/personal-text.mjs`, and the test files `test/pi-gui-page.test.js`, `test/pi-gui-images.test.js`, `test/webp-size.test.js`, `test/pi-gui-capture.test.mjs`, `test/no-emdash.test.js`, `test/agent-instructions.test.js` and `test/docs.test.js`.
- Changed files: `test/build.test.js`, `package.json` (test and capture scripts), `README.md`, `TESTLOG.md`.
- Lifecycle setup files: `AGENTS.md` gains the OpenSpec section, and `CLAUDE.md` becomes a symlink to `AGENTS.md`. Both come from commit ed67167 "chore: set up OpenSpec and agent instructions", which set up OpenSpec on the primary checkout's `main` but was never pushed. This branch is based on it, so they ride in this pull request together with the `openspec/` folder the change lives in.
- `scripts/no-emdash.js`: two comments that held a literal em dash now say `U+2014`, so the em-dash test over `src`, `scripts`, `test` and `openspec` passes. The script's behaviour does not change. A new site-tests scenario runs that test.
- `.prettierignore`: adds `AGENTS.md`, a file the task lifecycle writes. The entry keeps the format check from failing on a block the lifecycle writes. On 2026-12-12 the committed `AGENTS.md` also passes Prettier without the entry. A new site-tests scenario runs `npx prettier --check .`.
- One new dev dependency, `parse5` (7.x), so the page test reads HTML the way a browser parses it. `npm test` also needs the `dwebp` command (libwebp, the package that provides `cwebp`) to decode the screenshots.
- The capture script uses Playwright, Electron and the bundled `openspec` and `backlog` from the pi-gui checkout it captures. It runs `pnpm install --frozen-lockfile` there, which changes that checkout's `node_modules` but no tracked file. One run costs about 1% of the Claude plan's 7-day limit.
- Merging to `main` publishes the page, unlisted. The home pages and the i18n files end up unchanged from `main`.
