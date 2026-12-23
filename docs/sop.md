# Sop

A slice of bread set entirely in words hangs on a toasting fork over dark wine. Lower it and it soaks like paper: strokes swell, counters close, ink climbs the fibers and dries in ragged violet, and older words come up where it is wet. Leave it in too long and the soaked end tears off and sinks. Every slice is set, soaked and torn differently.

Page: `site/p/sop/` (run `./serve`, open `http://127.0.0.1:8737/p/sop/`).

## What to try

- Drag the slice down, or tap it to dip and tap again to lift. Arrow keys, space and Escape do the same.
- One short dip, then lift: the French words (`soper`, `souper`) are printed at the foot.
- Push it nearly all the way under and lift within a few seconds: the whole stack comes up, to `sūpan` near the top.
- Wait. It tears, and what is left can be dipped again.
- "fresh slice" for a new one.

## Changes from the starting idea

- Wine instead of an unnamed dark water: it stains in a way that can only be liquid, and Chaucer's sop is "in wyn".
- The older words are placed by height, so how deep you dare to dip decides how far back you read.

## Could grow into

- Keeping the print: save or hang the slice you made, a wall of them over an evening.
- The soaked end lying in the bowl with later ones, the bowl slowly filling with words.
- Broth, ale, milk: each liquid wicking and staining differently, with its own words.
- Opt-in sound: the drip, the small suck of bread leaving the surface.
- A clock: a paler wine at noon, lamplight at dusk.

## Unfinished

- Tuned by eye on a software renderer only. Frame rate and feel on a real GPU and a real phone are untested.
- The torn edge still reads a little digital, and the fallen piece is flat (no curl).
- A soaked slice gets very violet; the modern words are hard to read by the end.
- The waterline is a flat band with a meniscus, not a bowl or a surface with depth.
- At rest the page draws one still frame (no idle sway or shimmer). This keeps it quiet and cheap.
- Needs WebGL 2; without it, or without script, the page shows a reading version.

## How it works

Plain files, no build. `liquid.js` moves water, ink, tide lines and softening over a 150 by 165 grid; `type.js` sets the words into the loaf shape as distance fields, so soaking moves the true edge of each letter; `render.js` is one fragment shader.

## Screenshot check

`tools/slot node tools/shoot.mjs p/sop/ tmp/shots` reports no problems. While the slice is moving, headless Chrome's software GPU logs "GPU stall due to ReadPixels" driver warnings (a one-line WebGL clear logs the same), so a scenario run lists them. Frames at rest are read back without stalling.

## Sources checked

| On the page | Source |
| --- | --- |
| "Wel loved he by the morwe a sop in wyn." | Chaucer, General Prologue, line A 334, Skeat text: <https://www.gutenberg.org/cache/epub/22120/pg22120.txt> |
| `sūpan`: to sup, take liquid into the mouth | Bosworth-Toller: <https://bosworthtoller.com/29416> |
| `soupe`: a slice of bread with broth poured over it | CNRTL: <https://www.cnrtl.fr/etymologie/soupe> |
| `soper`, `souper`: to take the evening meal, from `soupe` | CNRTL: <https://www.cnrtl.fr/etymologie/souper> |
| English `supper` from French, 13th century | <https://blog.oup.com/2026/08/supper-with-an-etymologist/> |
| A sop: bread dipped or soaked in liquid | Bosworth-Toller `soppian`: <https://bosworthtoller.com/search?q=soppian>; Middle English Dictionary (search excerpt only, the site refused the fetch): <https://quod.lib.umich.edu/m/middle-english-dictionary/dictionary/MED41614> |

Left out as unverified: that Old French `soper` also meant to dip bread or soak. The height order of the older words is a design choice, not a dating.
