# supp.ing

A website as a piece of art about "supping". The repository is public: keep files and commit messages free of anything private. The live site shows no prototype until one is chosen.

Browser tooling setup: `npm i --prefix tmp/tooling playwright@1.66.1`.

## Layout

- `site/` is what `./serve` serves at `http://127.0.0.1:8737/`. `site/index.html` lists the prototypes.
- `site/p/<slug>/` is one prototype, self-contained. Only its owner edits it.
- `site/review/` holds review screenshots. `GUIDE.md` (and `site/guide.html`) help the reader react.
- `tools/shoot.mjs` screenshots a page at desktop and phone size; `tools/slot` limits how many browsers run at once. `tmp/` is ignored.

## Rules for every page

- Plain static files, no build step. No third-party requests at runtime, no trackers, no collected data.
- No sound unless the visitor starts it. Usable by keyboard. A real alternative for reduced motion (not a blank). A no-script reading route that still tells the word's story.
- Holds up at 390x844 and 1440x900. No scroll hijacking, no mandatory precision dragging.
- No invented etymology or quotations. Verify each quotation against a public-domain text and each fact against a source before it appears.
- Only fonts and assets whose license allows use; record each in `site/p/<slug>/LICENSES.md`.
- The site names no person or maker.
