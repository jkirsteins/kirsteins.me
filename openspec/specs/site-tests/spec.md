# site-tests Specification

## Purpose

Defines what `npm test` checks for the whole site, so the pre-commit hook passes on a correct site and fails on a broken one.

## Requirements

### Requirement: The build test checks the pages that exist

`npm test` SHALL build the site and check that the English home page, the stylesheet, the pi-gui page and one built page for every article source file under `src/*/articles/` exist. It SHALL NOT require an article that has no source file. It SHALL also run the internal link check, the pi-gui page test, the pi-gui image test, which decodes every screenshot, the WebP size test and the em-dash test.

#### Scenario: The test suite passes on the current site

- **WHEN** `npm test` runs on a site with no article source files
- **THEN** it exits 0, after checking `en/index.html`, `css/style.css` and `en/pi-gui/index.html` in `_site/`, the internal links, the pi-gui page, the decoded pi-gui images, the WebP size reader and the em-dash test
- **Verified by:** `npm test`

### Requirement: The repository has no em dash and passes its format check

No text file under `src`, `scripts`, `test` or `openspec` SHALL contain the character U+2014. Image files are not text and are skipped. The repository SHALL pass `npx prettier --check .`; files that the task lifecycle manages, such as `AGENTS.md`, are listed in `.prettierignore`.

#### Scenario: The em-dash test and the format check pass, and the em-dash test catches an em dash

- **WHEN** the em-dash test runs, and then `npx prettier --check .` runs
- **THEN** the em-dash test first finds the U+2014 it writes into a temporary file outside the repository, which proves it can fail
- **AND** it finds each of `src`, `scripts`, `test` and `openspec`, and fails when one is missing
- **AND** it finds no U+2014 in any file under them, except files ending in `.png`, `.webp`, `.jpg`, `.jpeg`, `.gif` or `.ico`, and when it finds one it names the file and line and exits 1
- **AND** both commands exit 0
- **Verified by:** `node test/no-emdash.test.js && npx prettier --check .`

### Requirement: Agent instructions point every agent at OpenSpec

`CLAUDE.md` SHALL be a symbolic link to `AGENTS.md`, so Claude Code and other agents read the same instructions. `AGENTS.md` SHALL hold the task lifecycle's OpenSpec section between the markers `<!-- lifecycle:start -->` and `<!-- lifecycle:end -->`, and that section SHALL name `openspec/changes/` and `openspec/specs/`.

#### Scenario: CLAUDE.md links to AGENTS.md, which holds the OpenSpec section

- **WHEN** the agent-instructions test runs on the repository root
- **THEN** `CLAUDE.md` is a symbolic link whose target is exactly `AGENTS.md`
- **AND** `AGENTS.md` is a regular file in which `<!-- lifecycle:start -->` comes before `<!-- lifecycle:end -->`, and the text between them has the line `## OpenSpec` and names `` `openspec/changes/` `` and `` `openspec/specs/` ``
- **AND** the test exits 1 when `CLAUDE.md` is missing, is a copy instead of a link, or links elsewhere, and when `AGENTS.md` is missing, lacks a marker, or has the section outside the markers
- **Verified by:** `node test/agent-instructions.test.js`

### Requirement: The README, the test log and the capture command describe the page

The README SHALL have a "pi-gui Page" section that says where the page and its data file are and how to capture the screenshots again. The `npm` script it names SHALL run the capture script. The test log SHALL list the page and its nine screenshots as invariants.

#### Scenario: The docs name the page, the capture command and the screenshots

- **WHEN** the docs test runs on the repository root
- **THEN** `README.md` has a section headed `## pi-gui Page` whose text, up to the next `## ` heading, names `src/en/pi-gui/index.njk`, `src/_data/piGui.json`, `PI_GUI_DIR=`, `npm run capture:pi-gui`, `pnpm install --frozen-lockfile` and `dwebp`
- **AND** the `package.json` script `capture:pi-gui` is exactly `node scripts/capture-pi-gui.mjs`
- **AND** the `## Invariants` section of `TESTLOG.md` names `/en/pi-gui/` and each of `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workflow-plan.webp`, `workflow-board.webp`, `workflow-leads.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** the test exits 1 when any of these is missing
- **Verified by:** `node test/docs.test.js`
