# Spec Delta

## Purpose

Defines what `npm test` checks for the whole site, so the pre-commit hook passes on a correct site and fails on a broken one.

## ADDED Requirements

### Requirement: The build test checks the pages that exist

`npm test` SHALL build the site and check that the English home page, the stylesheet, the pi-gui page and one built page for every article source file under `src/*/articles/` exist. It SHALL NOT require an article that has no source file. It SHALL also run the internal link check, the pi-gui page test and the pi-gui image test.

#### Scenario: The test suite passes on the current site

- **WHEN** `npm test` runs on a site with no article source files
- **THEN** it exits 0, after checking `en/index.html`, `css/style.css` and `en/pi-gui/index.html` in `_site/`, the internal links, the pi-gui page and the pi-gui images
- **Verified by:** `npm test`
