# Developing the LFHS Academic Hub

## Editing the app script
The app's JavaScript lives in **`js/src/`**, split by feature (`01-app-core.js`, `02-planner-focus.js`, ...). The browser loads the
single built file **`js/app.js`**, so after editing anything in `js/src/` run:

    node scripts/build-js.mjs

`node scripts/build-js.mjs --check` fails if `js/app.js` is stale; CI and `tests/bundle.test.mjs` run it. Do not edit `js/app.js` by hand.

Why one built file instead of several `<script>` tags: the app is one classic script whose function declarations are hoisted and
whose start-up code runs fetches and timers that call functions from every section. Separate files would let those callbacks fire
before a later file had loaded.

The first-visit hero is its own file, `js/hero.js` (edit it directly).

## Checks
    node --test tests/*.test.mjs       # unit tests (language/OCR tests need tesseract + reportlab/Pillow; CI installs them)
    node scripts/build-js.mjs --check  # bundle is up to date

## Service worker
`sw.js` precaches the app shell (bump `CACHE_NAME` whenever a precached file changes). Scripts, styles and data under `/js`, `/styles`,
`/lib` and `/data` are network-first, so a new `index.html` is never paired with an old script; offline they come from the cache.
