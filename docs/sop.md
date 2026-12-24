# Sop

A slice of bread set entirely in words hangs on a toasting fork over dark wine. Lower it and it soaks like paper: strokes swell, counters close, ink climbs the fibers and dries in ragged wine-dark stains, and older words come up where it is wet. Leave it in too long and the soaked end tears off and sinks. Every slice is set, soaked and torn differently.

Page: `site/p/sop/` (run `./serve`, open `http://127.0.0.1:8737/p/sop/`).

## What to try

- Drag the slice down, or tap it to dip and tap again to lift. Arrow keys, Page Up and Down, Home, End, space and Escape do the same.
- One short dip, then lift: the French words (`soper`, `souper`) are printed at the foot.
- Push it nearly all the way under and lift within a few seconds: the whole stack comes up, to `sūpan` in the crown.
- Once it is out of the wine, **keep this slice**. It leaves the fork for your shelf, and new bread comes down. Open the shelf to look, save one as a picture, or throw one out.
- Leave one in. It tears, and tears again, down to the crown and its old word. Leave that in too and it drops off the fork, which rises empty.
- After a tear, lift the slice and watch the wine: the letters that sank come together into a line from the lost part.
- Run the pointer through the wine to stir the letters.

## What changed in this round

- A long soak stays rose and claret bread, with the crumb showing, instead of going brown. Each older word now comes up whole, so none is cut in half.
- The shelf: up to 24 slices, kept in this browser only. Each can be saved as a 1200 by 1500 picture.
- Alphabet soup: letters come off into the wine and answer back after a tear.
- A hardware GPU now paints straight to the screen, slow frames no longer lower the resolution for good, and the next slice is set while the page is idle.
- The soaked bread drops off and the fork stays whole. Torn bread falls like something sodden: it splashes, then sinks, and the bare fork only rises past it.
- From a second review by a visitor who saw no code: the keep button holds still and is only offered for bread that has drunk, keeping and fresh bread move instead of cutting, captions follow what is on screen, and reduced motion and a phone held sideways are tidied.

## Changes from the starting idea

- Wine instead of an unnamed dark water: it stains in a way that can only be liquid, and Chaucer's sop is "in wyn".
- The older words are placed by height, so how deep you dare to dip decides how far back you read. `sūpan` moved to the crown, so the oldest word is the last to go.

## Could grow into

- Laying a wet slice on linen, so it leaves a print of itself.
- Broth, ale, milk: each liquid wicking and staining differently, with its own words.
- Opt-in sound: the drip, the small suck of bread leaving the surface.
- A clock: a paler wine at noon, lamplight at dusk.

## Unfinished

- Never tried on a real phone, or in Safari or Firefox. Frame rate on one desktop integrated GPU (Intel UHD 750 through WSL, headless Chromium) at 1440x900 and at phone size: median and 95th percentile 60 frames a second at full resolution, with one hitch of about 0.5 s at the first dip on desktop.
- From the review, not attempted: the lowest old word goes dark behind the line at the foot, so it is often first read after lifting; and the caption does not always name the largest word showing on the bread.
- Motion was looked at as frame sequences, not as video.
- The torn edge still reads a little digital, and the fallen piece is flat (no curl).
- A slice under the wine is dim.
- The waterline is a flat band with a meniscus, not a bowl or a surface with depth.
- With reduced motion the letters do not drift; they are placed and stay.
- Needs WebGL 2; without it, or without script, the page shows a reading version.

Next step: the two review items above, then try it on a real phone.

## How it works

Plain files, no build. `liquid.js` moves water, ink, tide lines and softening over a 150 by 165 grid; `type.js` sets the words into the loaf shape as distance fields, so soaking moves the true edge of each letter; `render.js` is one fragment shader; `shelf.js` keeps slices in IndexedDB; `soup.js` draws the letters on a second canvas.

## Screenshot check

`tools/slot node tools/shoot.mjs p/sop/ tmp/shots` (and `--reduced`) reports no problems. While the slice is moving, headless Chrome's software GPU logs "GPU stall due to ReadPixels" warnings, which the script ignores. Keep the shader to one call of the bread function for the held slice and one for the fallen piece: with more copies the software GPU loses the WebGL context mid-dip.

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
