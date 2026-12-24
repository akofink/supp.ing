# supp.ing

A website as a piece of art about "supping". The repository is public: keep files and commit messages free of anything private. The live site shows the pieces the owner has chosen.

Browser tooling setup: `npm i --prefix tmp/tooling playwright@1.66.1`.

## Layout

- `site/` is what `./serve` serves at `http://127.0.0.1:8737/`. `site/index.html` lists the prototypes.
- `site/p/<slug>/` is one prototype, self-contained. Only its owner edits it.
- `public/` is the live site: its landing page, and a copy of each chosen piece made by `tools/publish` from `site/p/`. Edit the piece in `site/p/`, then run `tools/publish`.
- `site/review/` holds review screenshots. `site/guide.html` helps the reader react.
- `tools/shoot.mjs` screenshots a page at desktop and phone size; `tools/slot` limits how many browsers run at once. `tmp/` is ignored.

## Hosting

- https://supp.ing is served by GitHub Pages from `public/` only. `site/` is never deployed. `www.supp.ing` redirects to the apex.
- A push to `main` that changes `public/` (or the workflow) deploys through `.github/workflows/pages.yml`. It can also be run by hand: `gh workflow run pages.yml`.
- DNS is at Cloudflare, with the web records proxied, SSL/TLS mode Full and Always Use HTTPS on. Keep the mode off Full (strict) unless GitHub's certificate renewal behind the proxy is known to work, and never use Flexible. Cloudflare Web Analytics stays off: the site has no tracker.
- Cloudflare does not cache the HTML, so a deploy shows within about 10 minutes (GitHub's `max-age=600`). Other assets can stay in a visitor's browser for 4 hours, so give a changed asset a new file name.
- Roll back with `git revert <commit>` and push.
- To take the site down, delete the Pages site and its web DNS records together, so that no record is left pointing at GitHub. Do not touch the mail records.
- A prototype goes live only when the repository owner chooses it. Add it to `tools/publish`; updates to chosen pieces publish as they are accepted.
- `SHOOT_ROOT=public tools/slot node tools/shoot.mjs <path> <out-dir>` checks a live page before pushing.

## Rules for every page

- Plain static files, no build step. No third-party requests at runtime, no trackers, no collected data.
- No sound unless the visitor starts it. Usable by keyboard. A real alternative for reduced motion (not a blank). A no-script reading route that still tells the word's story.
- Holds up at 390x844 and 1440x900. No scroll hijacking, no mandatory precision dragging.
- No invented etymology or quotations. Verify each quotation against a public-domain text and each fact against a source before it appears.
- Only fonts and assets whose license allows use; record each in `site/p/<slug>/LICENSES.md`.
- A link that leaves supp.ing opens in a new tab: `target="_blank"`, `rel="noopener"`, and inside the link `<span class="sr"> (opens in a new tab)</span>`, visually hidden so the look does not change. Links within supp.ing stay in the same tab. `tools/check-links` fails otherwise (run by `tools/publish` and before each deploy), and `tools/shoot.mjs` reports links that scripts make.
- The site credits its owner by name, as `LICENSE` has it, with a subtle footer linking this repository. It names no one else, gives no contact detail and says nothing about how it was made.
