# pi-gui-screenshots Specification

## Purpose

A repeatable way to produce the landing page's screenshots from a real run of the pi-gui fork, in a private demo workspace, so the images can be made again after the fork is renamed and never show the user's own projects, threads or paths.

## Requirements

### Requirement: One command captures every screenshot from a private demo run

The command `node scripts/capture-pi-gui.mjs` SHALL install and build the pi-gui checkout named by `PI_GUI_DIR` and run it with new profiles in a new temporary folder that holds only a demo project. With a real model it SHALL run a Spec task until its design waits for approval, then an epic workflow until a subtask's design waits for approval, and capture the nine screenshots at a device pixel ratio of 2. It SHALL write them only when all nine succeeded, and SHALL exit non-zero otherwise.

#### Scenario: A capture run writes the nine screenshots

- **WHEN** `node scripts/capture-pi-gui.mjs --out <empty folder>` runs with `PI_GUI_DIR` set to a pi-gui checkout, on a machine where `claude auth status` reports a login
- **THEN** it exits 0
- **AND** the folder holds exactly `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workflow-plan.webp`, `workflow-board.webp`, `workflow-leads.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** each file decodes as a WebP image with an even pixel width and height and a pixel width of at least 640
- **Verified by:** `rm -rf /tmp/pi-gui-capture-check && PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs --out /tmp/pi-gui-capture-check && node test/pi-gui-images.test.js /tmp/pi-gui-capture-check`

### Requirement: A capture never shows personal text

Before each screenshot, the capture SHALL collect all text the window holds, including form values, placeholders, `title`, `alt` and `aria-label` attributes and the text of open shadow roots, and SHALL stop with a non-zero exit, writing no files, when that text contains the user's login name, home folder path, or the name or email of the user's global git identity. Matching SHALL ignore letter case. An identity value that is not set SHALL be ignored.

#### Scenario: Text with the user's login name, home path or git identity is found

- **WHEN** the personal-text check gets the identity login `alice`, home `/Users/alice`, git name `Alice Example` and git email `alice@example.com`, and texts that contain each of them in another letter case, a text that contains none of them, and an identity whose git name and email are empty
- **AND** the text collector gets a page whose only text node is clean, with a textarea value `alice@example.com`, an input placeholder `/Users/alice` and a shadow root whose text is `Alice Example`
- **THEN** the check reports each personal value found in the first texts, reports nothing for the clean text, and does not report empty identity values as found in any text
- **AND** the check of the collected page text reports `alice@example.com`, `/Users/alice` and `Alice Example`
- **Verified by:** `node test/pi-gui-capture.test.mjs`

### Requirement: The capture's git work stays in the demo

The capture SHALL drop every environment variable whose name starts with `GIT_` before it runs git, the demo setup tools, the fork build or the app, so a caller's `GIT_DIR`, `GIT_WORK_TREE` or `GIT_INDEX_FILE` cannot send the demo's git writes to another repository.

#### Scenario: A caller's git variables do not reach the demo's git commands

- **WHEN** the environment filter gets an environment with `GIT_DIR` and `GIT_INDEX_FILE` pointing at another repository and `GIT_WORK_TREE` pointing at the demo folder, and `git init` and `git add -A` run in the demo folder with the filtered environment
- **THEN** the other repository's index lists no file, the demo's index lists `README.md`, and the original environment still holds `GIT_DIR`
- **Verified by:** `node test/pi-gui-capture.test.mjs`
