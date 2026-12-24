# supp.ing

A website as a piece of art about "supping". It is live at <https://supp.ing>, which leads to the pieces chosen so far; the prototypes live in `site/`.

## Run it locally

```sh
./serve            # http://127.0.0.1:8737/ serves site/, where the prototypes live
```

It needs Python 3. There is no build step. `public/` holds the deployed site; open `public/index.html` directly to see it.

## Deployment

GitHub Actions publishes `public/`, and nothing else, to GitHub Pages when it changes on `main`. See the Hosting section of [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE). Third-party material keeps its own terms; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
