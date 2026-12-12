# Spec Delta

## Purpose

The product page for the user's fork of pi-gui on kirsteins.me. It leads with the fork's two main features, the built-in AI-native SDLC and epic workflows, maps the playbook's stages to them, shows each feature with a real screenshot, credits pi-gui and pi, and links to the source.

## ADDED Requirements

### Requirement: The page leads with the built-in SDLC and epic workflows

The site SHALL build an English page at `/en/pi-gui/` that takes the product name and repository links from `src/_data/piGui.json`. The hero SHALL point to two sections of equal rank, first the built-in AI-native SDLC, then epic workflows, each with three features. Later sections SHALL map the playbook's six stages, present the supporting features, credit pi-gui and pi, and say how to try the app. The page SHALL link to its sources and SHALL contain no em dash.

#### Scenario: The built page has the two lead sections, the stage map, the supporting features and the links

- **WHEN** the site is built
- **THEN** `_site/en/pi-gui/index.html` exists and has `lang="en"`
- **AND** only rendered content counts below: nothing inside a comment, `template`, `script`, `style`, `noscript` or `textarea`, inside an element with the `hidden` attribute, or inside an element whose inline style sets `display: none` or `visibility: hidden`
- **AND** its one rendered `h1` reads the `name` from `src/_data/piGui.json`
- **AND** its rendered `h2` headings are, in this order: "Code Is No Longer the Bottleneck", "An AI-Native SDLC, Built In", "Whole Epics, Run as Workflows", "The Playbook, Stage by Stage", "Also in the Fork", "Built on pi-gui and pi" and "Try It"
- **AND** the `h2` "An AI-Native SDLC, Built In" has `id="sdlc"`, the `h2` "Whole Epics, Run as Workflows" has `id="workflows"`, and before the first `h2` the page has a rendered link to `#sdlc` and, after it, one to `#workflows`
- **AND** the rendered `h3` headings between each `h2` and the next are, in order: under "An AI-Native SDLC, Built In": "Start Every Task as a Spec or a Plan", "Questions Arrive as Cards" and "You Approve the Contract"; under "Whole Epics, Run as Workflows": "One Approval Starts the Epic", "A Board Shows Every Subtask" and "Each Subtask Gets Its Own Lead"; under "The Playbook, Stage by Stage": "Plan", "Design", "Build", "Test", "Deploy" and "Maintain"; under "Also in the Fork": "Each Role Runs on Its Own Model", "The Backlog Lives in the App" and "MCP Servers Come Bundled"
- **AND** it has rendered links to `https://claude.com/resources/articles/the-ai-native-sdlc-playbook`, `https://github.com/minghinmatthewlam/pi-gui`, `https://github.com/earendil-works/pi` and the `repoUrl` from the data file
- **AND** neither the file nor any decoded text or attribute value in it contains the character U+2014
- **Verified by:** `node test/pi-gui-page.test.js content`

### Requirement: The page has its own layout and stylesheet

The page SHALL use its own layout and its own stylesheet `css/pi-gui.css`, and SHALL NOT load the site's editorial stylesheet `css/style.css` in any way. The editorial pages SHALL NOT load the page's stylesheet. The page's stylesheet SHALL hide nothing with `display: none` or `visibility: hidden`.

#### Scenario: Only the pi-gui page uses the pi-gui layout and stylesheet

- **WHEN** the site is built
- **THEN** `_site/css/pi-gui.css` exists, is not empty, and contains neither `display:none` nor `visibility:hidden` once spaces are removed and letters are lowercased
- **AND** `_site/en/pi-gui/index.html` has a rendered `body` with `data-layout="pi-gui"` and a rendered `link` whose `rel` includes `stylesheet` and whose `href`, resolved against the page's URL, has the path `/css/pi-gui.css`
- **AND** no stylesheet that `_site/en/pi-gui/index.html` references has the path `/css/style.css`, where a page references: the decoded `href` of every `link` anywhere in the parsed page (also inside `template`, `noscript` or hidden content) whose `rel` includes `stylesheet`, every `@import` inside any `style` element, and, followed again and again, every `@import` inside a referenced stylesheet that exists in `_site/`
- **AND** `_site/en/index.html`, `_site/lv/index.html` and `_site/fr/index.html` each have a rendered stylesheet `link` with the path `/css/style.css`, reference no stylesheet with the path `/css/pi-gui.css` by the same rule, and have no element anywhere with a `data-layout` attribute
- **Verified by:** `node test/pi-gui-page.test.js layout`

### Requirement: Each feature has a real 2x screenshot

The page SHALL show a hero screenshot and one screenshot for each of its eight illustrated features, all from `src/img/pi-gui/`, each placed after its feature heading. Every image SHALL have alt text and SHALL be shown at half its pixel size, so it is sharp at 2x. The folder SHALL hold no image the page does not use.

#### Scenario: Every screenshot exists, sits with its feature, has alt text and is shown at half its pixel size

- **WHEN** the site is built
- **THEN** the page's rendered images are exactly `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workflow-plan.webp`, `workflow-board.webp`, `workflow-leads.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** `hero.webp` comes before the first `h2`, and each other image is the first rendered image after its heading and before the next `h2` or `h3`: `task-kind.webp` after "Start Every Task as a Spec or a Plan", `question-card.webp` after "Questions Arrive as Cards", `design-approval.webp` after "You Approve the Contract", `workflow-plan.webp` after "One Approval Starts the Epic", `workflow-board.webp` after "A Board Shows Every Subtask", `workflow-leads.webp` after "Each Subtask Gets Its Own Lead", `backlog.webp` after "The Backlog Lives in the App" and `mcp-servers.webp` after "MCP Servers Come Bundled"
- **AND** each `src` points to an existing file in `_site/img/pi-gui/` and each `alt` is non-empty
- **AND** each `width` and `height` attribute is half of the WebP file's pixel width and height
- **AND** `src/img/pi-gui/` holds no other file
- **Verified by:** `node test/pi-gui-page.test.js images`

### Requirement: The home pages link to the page

The English, Latvian and French home pages SHALL each list the product in their project list, with a link to `/en/pi-gui/` whose text is the product name from `src/_data/piGui.json`, followed by a description from that language's i18n file.

#### Scenario: Each home page links to the page with the product name

- **WHEN** the site is built
- **THEN** each of `_site/en/index.html`, `_site/lv/index.html` and `_site/fr/index.html` has a rendered list item with a rendered link to `/en/pi-gui/` whose rendered text is the `name` from `src/_data/piGui.json`, and the item's rendered text contains that language's `pigui_description` string
- **Verified by:** `node test/pi-gui-page.test.js home`
