# One Mouth

The word as a sound you perform: one giant mouth sits between an s and a p, you hold it, pull it open and let it snap, and every mouthful is set on the page letter by letter as you made it. The score can then be said back, seated as a table of mouths, kept as a poster, or sent to someone.

Path: `site/p/one-mouth/`.

## What to try

- Turn **sound on** first, then make a few mouthfuls. The s is air drawn past the teeth, the vowel is a buzzing voice whose resonances move with the lips, and the p shuts, holds its breath and peels open wetly.
- Press the lips and wait: the spoon comes in and the soup is drawn up, one s for each moment.
- Pull straight down for sup. Sideways one way widens to sip (or sap, further down), the other way purses to soup; all the way down is sop.
- Shake it while open for a slurp.
- On a phone, put a thumb on each corner of the lips.
- With keys (listed under "keys"): hold S, add I, A, O or U (O and U together for soup), let go. Arrows shape, R slurps, P snaps, Escape drops the mouthful or stops playback.
- **say it back**: the sound poem. The mouth performs each mouthful at the speed you made it, chewing once for every letter as it lights and sounds.
- **all at once**: each of the last twelve mouthfuls gets its own small mouth in its own color. They come in one after another, the short ones coming round again until the long ones are done, then all swallow together.
- **poster**: every mouthful set to fill one page, with a row of lip prints, one for each, in the widest shape that mouth took.
- **send**: a link that carries your mouthfuls. Whoever opens it gets "Someone sent you 7 mouthfuls.", and the letters appear only as the mouth says them. Then they can answer with their own, and their link carries only those.
- **swallow**: drinks the whole poem back into the mouth, last letter first, with a gulp. **bring it back up** undoes it until you start the next mouthful.
- Hold one vowel far too long, and watch the word run on over several lines.

## How it works

- `voice.js` is the whole sound, in plain arithmetic: a glottal pulse through moving formants, breath, an s made of filtered noise with spit in it, and a p made of silence, small clicks and a hollow pop. The same code plays live (in an audio worklet), replays a mouthful, and can be rendered and measured outside a browser.
- A mouthful is stored as timings and mouth shapes, never as audio. The words, the playback, the poster and the link are all made from that.
- The link holds those shapes after the `#`, which browsers do not send to any server. It takes the last forty mouthfuls. Anything that is not a well-formed list of shapes is ignored.

## What it could grow into

- Two people at one screen, answering each other, or a longer correspondence by link.
- Tempo and rests: a whole bowl performed as one piece of music.
- Other words of the same shape, or the mouth changing with the century of the word.
- A printed edition: the poster at real paper sizes.

## Unfinished

- Nobody has listened to the sound yet. It was rendered and measured: the five vowels' first two resonances land within a few percent of their targets, the s sits mostly between 3 and 10 kHz about 10 dB under the vowels, the lips are silent before the release, and nothing clips. Whether it sounds like a mouth is for ears to judge.
- Not tried on a real touch screen, a real phone, Safari, Firefox or with a screen reader. Two-thumb input is tested with synthetic touch only.
- The vowel is read from two numbers (jaw and spread), so it is a cartoon of phonetics, not a model of it.
- A link opened in the same tab replaces the score there.
- On a phone a wide-open mouth covers part of the big s and p.
- The soup still climbs from the spoon over the lower lip to the teeth, as no liquid would.
- A score you have not sent is lost on reload; nothing is stored on the device.

## Sources checked

Checked for the no-script text (the only factual claims on the page). The wording there is our own.

- <https://en.wiktionary.org/wiki/sup>, <https://bosworthtoller.com/29416>: Old English *sūpan*, to sip, drink or taste.
- <https://blog.oup.com/2026/08/supper-with-an-etymologist/>, <https://en.wiktionary.org/wiki/sip>, <https://en.wiktionary.org/wiki/Reconstruction:Proto-Germanic/s%C5%ABpan%C4%85>: how sip, sop, sup and soup relate, and how far the sound-imitation idea is only a suggestion.
- <https://en.wiktionary.org/wiki/soup>, <https://en.wiktionary.org/wiki/souper>: the Germanic word passing through Late Latin into French.
- <https://www.etymonline.com/word/supper>: supper from Old French *soper* (read through a search summary; the site refused a direct fetch).
