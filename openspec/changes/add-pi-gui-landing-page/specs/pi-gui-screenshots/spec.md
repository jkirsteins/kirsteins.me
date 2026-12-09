# Spec Delta

## Purpose

A repeatable way to produce the landing page's screenshots from a real run of the pi-gui fork, in a private demo workspace, so the images can be made again after the fork is renamed and never show the user's own projects, threads or paths.

## ADDED Requirements

### Requirement: One command captures every screenshot from a private demo run

The command `node scripts/capture-pi-gui.mjs` SHALL build the pi-gui checkout named by `PI_GUI_DIR`, launch it with a new profile in a new temporary folder that holds only a demo project, run a real Spec task with a real model from the first question to the build stage, and capture the seven screenshots at a device pixel ratio of 2. It SHALL write them only when all seven succeeded, and SHALL exit non-zero otherwise.

#### Scenario: A capture run writes the seven screenshots

- **WHEN** `node scripts/capture-pi-gui.mjs --out <empty folder>` runs with `PI_GUI_DIR` set to a pi-gui checkout with installed dependencies, on a machine where `claude auth status` reports a login
- **THEN** it exits 0
- **AND** the folder holds exactly `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workers.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** each is a WebP file with an even pixel width and height and a pixel width of at least 640
- **Verified by:** `rm -rf /tmp/pi-gui-capture-check && PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs --out /tmp/pi-gui-capture-check && node test/pi-gui-images.test.js /tmp/pi-gui-capture-check`

### Requirement: A capture never shows personal text

Before each screenshot, the capture SHALL read the text of the area it captures and SHALL stop with a non-zero exit, writing no files, when that text contains the user's login name, the user's home folder path, or the name or email of the user's global git identity. Matching SHALL ignore letter case. An identity value that is not set SHALL be ignored.

#### Scenario: Text with the user's login name, home path or git identity is found

- **WHEN** the personal-text check gets the identity login `alice`, home `/Users/alice`, git name `Alice Example` and git email `alice@example.com`, and texts that contain each of them in another letter case, a text that contains none of them, and an identity whose git name and email are empty
- **THEN** it reports each personal value found in the first texts, reports nothing for the clean text, and does not report empty identity values as found in any text
- **Verified by:** `node test/pi-gui-capture.test.mjs`
