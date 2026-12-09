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

The product page for the pi-gui fork is `src/en/pi-gui/index.njk`, built to `/en/pi-gui/`. It uses its own layout (`src/_includes/layouts/pi-gui.njk`) and stylesheet (`src/css/pi-gui.css`). The product name and repository links are in `src/_data/piGui.json`, so a rename starts there. The seven screenshots are in `src/img/pi-gui/`; `src/_data/piGuiImages.js` reads their sizes.

To capture the screenshots again, for example after a rename:

```bash
PI_GUI_DIR=/path/to/pi-gui npm run capture:pi-gui
```

Add `-- --out <dir>` to write somewhere other than `src/img/pi-gui/`. The script builds the checkout, launches it with a private profile and a demo project in a temporary folder, runs a real Spec task with a real model (about 5 minutes of your Claude plan), and writes the images only when all seven succeed. Prerequisites: the pi-gui checkout with installed dependencies, macOS, `pnpm`, `git`, `openspec`, `backlog`, `cwebp`, `dwebp` and `claude` on `PATH`, and a Claude Code login (`claude auth status`). It is not part of `npm test`.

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
