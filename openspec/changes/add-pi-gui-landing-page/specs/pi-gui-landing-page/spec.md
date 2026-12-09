# Spec Delta

## Purpose

The product page for the user's fork of pi-gui on kirsteins.me. It explains how the fork enforces an AI-native SDLC, shows each fork-only feature with a real screenshot, credits pi-gui and pi, and links to the source.

## ADDED Requirements

### Requirement: The page presents the fork

The site SHALL build an English page at `/en/pi-gui/` that takes the product name and repository links from `src/_data/piGui.json`, maps the playbook's six stages to the fork, presents the six fork-only features, links to the playbook, to upstream pi-gui, to pi and to the fork's repository, and contains no em dash.

#### Scenario: The built page has the product name, the six stages, the six features and the links

- **WHEN** the site is built
- **THEN** `_site/en/pi-gui/index.html` exists and has `lang="en"`
- **AND** its one `h1` reads the `name` from `src/_data/piGui.json`
- **AND** it has a heading for each stage: Plan, Design, Build, Test, Deploy and Maintain
- **AND** it has a heading for each feature: "Start Every Task as a Spec or a Plan", "Questions Arrive as Cards", "You Approve the Contract", "Each Role Runs on Its Own Model", "The Backlog Lives in the App" and "MCP Servers Come Bundled"
- **AND** it links to `https://claude.com/resources/articles/the-ai-native-sdlc-playbook`, `https://github.com/minghinmatthewlam/pi-gui`, `https://github.com/earendil-works/pi` and the `repoUrl` from the data file
- **AND** it contains no U+2014 character
- **Verified by:** `node test/pi-gui-page.test.js content`

### Requirement: The page has its own layout and stylesheet

The page SHALL use its own layout and its own stylesheet `css/pi-gui.css` instead of the site's editorial stylesheet. The editorial pages SHALL NOT load the page's stylesheet.

#### Scenario: Only the pi-gui page uses the pi-gui layout and stylesheet

- **WHEN** the site is built
- **THEN** `_site/css/pi-gui.css` exists and is not empty
- **AND** `_site/en/pi-gui/index.html` has a `body` element with `data-layout="pi-gui"`, links `/css/pi-gui.css` and does not link `/css/style.css`
- **AND** `_site/en/index.html`, `_site/lv/index.html` and `_site/fr/index.html` each link `/css/style.css`, do not link `/css/pi-gui.css` and have no `data-layout="pi-gui"`
- **Verified by:** `node test/pi-gui-page.test.js layout`

### Requirement: Each feature has a real 2x screenshot

The page SHALL show a hero screenshot and one screenshot for each feature, all from `src/img/pi-gui/`. Every image SHALL have alt text and SHALL be shown at half its pixel size, so it is sharp at 2x. The folder SHALL hold no image the page does not use.

#### Scenario: Every screenshot exists, has alt text and is shown at half its pixel size

- **WHEN** the site is built
- **THEN** the page has exactly these images: `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workers.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** each `src` points to an existing file in `_site/img/pi-gui/` and each `alt` is non-empty
- **AND** each `width` and `height` attribute is half of the WebP file's pixel width and height
- **AND** `src/img/pi-gui/` holds no other file
- **Verified by:** `node test/pi-gui-page.test.js images`

### Requirement: The home pages link to the page

The English, Latvian and French home pages SHALL each list the product in their project list, with a link to `/en/pi-gui/` whose text is the product name from `src/_data/piGui.json`, followed by a description from that language's i18n file.

#### Scenario: Each home page links to the page with the product name

- **WHEN** the site is built
- **THEN** each of `_site/en/index.html`, `_site/lv/index.html` and `_site/fr/index.html` has a list item with a link to `/en/pi-gui/` whose text is the `name` from `src/_data/piGui.json`, and the item text contains that language's `pigui_description` string
- **Verified by:** `node test/pi-gui-page.test.js home`
