# kirsteins.me

Personal website built with [Eleventy](https://www.11ty.dev/). Minimal, warm editorial design with i18n support.

## Setup

```bash
npm install
```

## Development

```bash
npm run dev
```

Opens a local server with hot reload at `http://localhost:8080`.

## Build

```bash
npm run build
```

Output goes to `_site/`.

## Lint & Format

```bash
npm run lint          # ESLint
npm run format        # Prettier (write)
npm run format:check  # Prettier (check only)
```

## Test

```bash
npm test
```

Runs a build verification test — ensures the site builds and all expected pages exist.

`npm test` needs `dwebp` (libwebp) to decode the images; on macOS, `brew install webp`.

## pi-gui Page

The product page for the pi-gui fork is `src/en/pi-gui/index.njk`, built to `/en/pi-gui/`. It uses its own layout (`src/_includes/layouts/pi-gui.njk`) and stylesheet (`src/css/pi-gui.css`). The product name and repository links are in `src/_data/piGui.json`, so a rename starts there. The nine screenshots are in `src/img/pi-gui/`; `src/_data/piGuiImages.js` reads their sizes. The page is published unlisted: nothing links to it and it asks search engines not to index it. The launch pass adds the home page links.

To capture the screenshots again, for example after a rename:

```bash
PI_GUI_DIR=/path/to/pi-gui npm run capture:pi-gui
```

Add `-- --out <dir>` to write somewhere other than `src/img/pi-gui/`. The script runs `pnpm install --frozen-lockfile` and the build in the checkout, then launches the app with private profiles and a demo project in a temporary folder. With a real model it runs a Spec task until its design waits for approval, then an epic workflow until a subtask's design waits for approval. It writes the images only when all nine succeed. One run costs about 1% of the Claude plan's 7-day limit. Prerequisites: a pi-gui checkout, macOS, `pnpm`, `git`, `cwebp`, `dwebp` and `claude` on `PATH`, and a Claude Code login (`claude auth status`). The app's bundled `openspec` and `backlog` set up the demo. It is not part of `npm test`.

## Project Structure

```
src/
  _data/
    i18n/en.json      # UI strings (English)
    site.js            # Global site data
  _includes/
    layouts/
      base.njk         # Base HTML layout
      article.njk      # Article page layout
  en/                  # English content
    articles/          # Markdown articles
    projects/          # Projects page
    index.njk          # Home page
  css/
    style.css          # All styles
eleventy.config.js     # Eleventy configuration
```

## Adding a new language

1. Create `src/{lang}/` directory with a `{lang}.json` containing `{"locale": "xx", "lang": "xx"}`
2. Add a translation file at `src/_data/i18n/{lang}.json`
3. Add the language code to `site.languages` in `src/_data/site.js`
4. Mirror the content structure from `src/en/`
