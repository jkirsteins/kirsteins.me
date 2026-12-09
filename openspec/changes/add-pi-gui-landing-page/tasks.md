# Tasks

Read `design.md` first. It holds the copy, the selectors and every decision. Commit and push after each scenario that passes.

## 1. Site Test Baseline

- [ ] 1.1 In `test/build.test.js`, replace the `en/articles/hello-world/index.html` check with one check per `src/<lang>/articles/<slug>.md` file (expecting `<lang>/articles/<slug>/index.html` in `_site/`), as in design Decision 10. Verify: `node test/build.test.js` exits 0.

## 2. Image And Privacy Helpers

- [ ] 2.1 Add `scripts/webp-size.js` (`webpSize(buffer)` for `VP8 `, `VP8L` and `VP8X`, throws otherwise) and `test/pi-gui-images.test.js [dir]` (design Decisions 6 and 10). Verify: the test fails on an empty temporary folder and passes on a temporary folder holding the seven names as copies of a 2x WebP made with `cwebp` from any screenshot.
- [ ] 2.2 Add `scripts/personal-text.mjs` (`personalIdentity`, `findPersonalText`) and `test/pi-gui-capture.test.mjs` with the cases of the scenario "Text with the user's login name, home path or git identity is found". Verify: `node test/pi-gui-capture.test.mjs` exits 0, and exits 1 when `findPersonalText` is changed to compare with letter case.

## 3. Screenshot Capture

- [ ] 3.1 Write `scripts/capture-pi-gui.mjs` exactly as design Decision 7 describes, using the helpers from group 2, and add the `capture:pi-gui` npm script. Verify: the script exits 1 with a clear message when `PI_GUI_DIR` is unset.
- [ ] 3.2 Run `PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs` to write `src/img/pi-gui/`. Open each of the seven images and check that it shows what its alt text in Decision 6 says, with no cut-off card and no `/tmp` path. Fix the script and run again until all seven are right. Verify: `node test/pi-gui-images.test.js` exits 0, and the scenario check `rm -rf /tmp/pi-gui-capture-check && PI_GUI_DIR="$HOME/Projects/pi-gui" node scripts/capture-pi-gui.mjs --out /tmp/pi-gui-capture-check && node test/pi-gui-images.test.js /tmp/pi-gui-capture-check` exits 0.

## 4. The Page

- [ ] 4.1 Add `src/_data/piGui.json`, `src/_data/piGuiImages.js`, `src/_includes/layouts/pi-gui.njk`, `src/css/pi-gui.css` and `src/en/pi-gui/index.njk` with the copy from the "Page Copy" section of the design, word for word, and the `shot` macro from Decision 6. Add `en/pi-gui/index.html` to the checks in `test/build.test.js`.
- [ ] 4.2 Write `test/pi-gui-page.test.js` with the `content`, `layout` and `images` sections (Decision 10). Verify: `node test/pi-gui-page.test.js content`, `node test/pi-gui-page.test.js layout` and `node test/pi-gui-page.test.js images` exit 0, `node test/pi-gui-page.test.js nonsense` exits 1, and `layout` exits 1 when the layout's `data-layout` attribute is removed.

## 5. Home Page Links

- [ ] 5.1 Add `pigui_description` to `src/_data/i18n/en.json`, `lv.json` and `fr.json`, and the list item from Decision 5 as the last item of the project list in `src/en/index.njk`, `src/lv/index.njk` and `src/fr/index.njk`. Add the `home` section to `test/pi-gui-page.test.js`. Verify: `node test/pi-gui-page.test.js home` exits 0.

## 6. Integration And Docs

- [ ] 6.1 Set the `test` script in `package.json` as in Decision 10. Add to `README.md` a "pi-gui Page" section: where the page and its data file live, how to re-capture the screenshots (`PI_GUI_DIR=... npm run capture:pi-gui`), and the prerequisites from Decision 7. Add the pi-gui page and its seven images to the invariants in `TESTLOG.md`. Verify: `npm test` exits 0, `npx prettier --check .` exits 0, and `grep -rn "$(printf '\342\200\224')" src scripts test openspec/changes/add-pi-gui-landing-page` prints nothing.
