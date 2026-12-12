# pi-gui-landing-page Specification

## Purpose

The product page for the user's fork of pi-gui on kirsteins.me. It leads with the fork's two main features, the built-in AI-native SDLC and epic workflows, maps the playbook's stages to them, shows each feature with a real screenshot, credits pi-gui and pi, and links to the source. Until the launch, the page is unlisted.

## Requirements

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

The page SHALL use its own layout and its own stylesheet `css/pi-gui.css`, and SHALL NOT load the site's editorial stylesheet `css/style.css`. The editorial pages SHALL NOT load the page's stylesheet. To make this checkable without a browser, the pages SHALL use only allowlisted HTML, one stylesheet link each, and stylesheets that load no other stylesheet except the site's Google Fonts import. The page's stylesheet SHALL hide nothing.

#### Scenario: Only the pi-gui page uses the pi-gui layout and stylesheet

- **WHEN** the site is built
- **THEN** `_site/css/pi-gui.css` exists and is not empty, contains no backslash, has `@` only where `@media` follows directly and a space or `(` comes next, and contains neither `display:none` nor `visibility:hidden` once spaces are removed and letters are lowercased
- **AND** `_site/css/style.css` contains no backslash; each of its lines that contains `@import` is exactly `@import url("https://fonts.googleapis.com/`, then text with no `"`, then `");`; and on every other line `@` appears only where `@media` follows directly and a space or `(` comes next
- **AND** in each of `_site/en/pi-gui/index.html`, `_site/en/index.html`, `_site/lv/index.html` and `_site/fr/index.html`, parsed as HTML with `template` content included, every element is one of `html`, `head`, `meta`, `title`, `link`, `body`, `header`, `nav`, `div`, `a`, `main`, `section`, `article`, `p`, `h1`, `h2`, `h3`, `strong`, `em`, `span`, `ul`, `li`, `img`, `pre`, `code`, `footer` and `br`
- **AND** in those pages no element has an attribute other than `class` and `id`, except: `lang` on `html`; `charset`, `name` and `content` on `meta`; `rel` and `href` on `link`; `data-layout` on `body`; `href`, `rel` and `target` on `a`; and `src`, `alt`, `width`, `height`, `loading` and `decoding` on `img`
- **AND** each of those pages has exactly one `link` element; on the pi-gui page its attributes are exactly `rel="stylesheet"` and `href="/css/pi-gui.css"`, and on each home page exactly `rel="stylesheet"` and `href="/css/style.css"`
- **AND** the pi-gui page's `body` has `data-layout="pi-gui"`, and no element of a home page has a `data-layout` attribute
- **AND** the test's self-check rejects pages with a second stylesheet link, a `style`, `noscript`, `template`, `script`, `base`, `svg`, `picture` or `iframe` element, or a `style`, `srcset` or `http-equiv` attribute, and stylesheets with an `@import` other than the Google Fonts one, a backslash, or an `@` not followed by `media`
- **Verified by:** `node test/pi-gui-page.test.js layout`

### Requirement: Each feature has a real 2x screenshot

The page SHALL show a hero screenshot and one screenshot for each of its eight illustrated features, all from `src/img/pi-gui/`, each placed after its feature heading. Every image SHALL have alt text and SHALL be shown at half its pixel size, so it is sharp at 2x. The folder SHALL hold no image the page does not use.

#### Scenario: Every screenshot exists, sits with its feature, has alt text and is shown at half its pixel size

- **WHEN** the site is built
- **THEN** the page's rendered images are exactly `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workflow-plan.webp`, `workflow-board.webp`, `workflow-leads.webp`, `backlog.webp` and `mcp-servers.webp`
- **AND** `hero.webp` comes before the first `h2`, and each other image is the first rendered image after its heading and before the next `h2` or `h3`: `task-kind.webp` after "Start Every Task as a Spec or a Plan", `question-card.webp` after "Questions Arrive as Cards", `design-approval.webp` after "You Approve the Contract", `workflow-plan.webp` after "One Approval Starts the Epic", `workflow-board.webp` after "A Board Shows Every Subtask", `workflow-leads.webp` after "Each Subtask Gets Its Own Lead", `backlog.webp` after "The Backlog Lives in the App" and `mcp-servers.webp` after "MCP Servers Come Bundled"
- **AND** each `src` attribute is exactly `/img/pi-gui/` followed by the image's file name, that file exists in `_site/img/pi-gui/`, the page has no `base` element, and each `alt` is non-empty
- **AND** each `width` and `height` attribute is half of the WebP file's pixel width and height
- **AND** `src/img/pi-gui/` holds no other file
- **Verified by:** `node test/pi-gui-page.test.js images`

### Requirement: The page is unlisted

The page SHALL be reachable at `/en/pi-gui/` but listed nowhere: no other built page SHALL link to it, the build SHALL produce no sitemap, feed, `robots.txt` or other listing file, and the page SHALL ask search engines not to index it. No other page SHALL carry that request.

#### Scenario: Nothing links to the page and only the page asks not to be indexed

- **WHEN** the site is built
- **THEN** every file in `_site/` ends in `.html`, `.css`, `.webp` or `.png`, or is the file `CNAME`
- **AND** no HTML file in `_site/` other than `_site/en/pi-gui/index.html` contains the text `/en/pi-gui`, ignoring letter case, and none has an `a` element, parsed as HTML with `template` content included, whose decoded `href`, resolved against that file's URL on `https://kirsteins.me`, has a path that starts with `/en/pi-gui`
- **AND** `_site/en/pi-gui/index.html` has exactly one `meta` element whose `name` is `robots`, ignoring letter case, and its `content` is exactly `noindex`
- **AND** no other HTML file in `_site/` has a `meta` element whose `name` is `robots`, ignoring letter case
- **Verified by:** `node test/pi-gui-page.test.js unlisted`
