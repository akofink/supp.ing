# There and Back

An embroidered sea, and you are the hand behind the cloth. Push, and the wool rises in a swell, and the boat slides down the front of it with a word aboard. The letters stand in the boat on their own feet. Go gently and they all arrive; go hard and the vowels go over the bow. Whatever gets ashore is mended there in blue wool, always to a spelling somebody really used, and that spelling is sewn on the cloth they sup at.

Page: `site/p/there-and-back/`. The subject is the word's journey: two related words part, one goes to England and stays, the other goes by way of France, and they meet again looking exactly alike.

## What to try

- Press and hold the sea just behind the boat. Nearer is steeper and faster; further off is gentler. A press anywhere sends a real wave.
- Lose a letter, then slow down: it swims after you and climbs back in.
- On the way back the boat is empty. Raise a swell under a fish.
- On the last crossing a gull lands on a vowel, however fast you sail. Bounce it off, or let it eat. Stray letters climb in if you are slow enough, and change the spelling.
- Land, and sit through supper. What you caught is on the table.
- **Cross again**: there are ten spellings to land. Which one depends on speed, strays and the gull.
- **The back**: the wrong side of whatever is on the front, with the knots, and the history with its loose ends.

Keys: Space, Enter or an arrow on the sea, held, pushes the boat; the opposite arrow pushes it back; up arrow lifts it from below. A press while the story is being told hurries it. Escape turns the cloth face up. `?leg=2` and `?leg=3` start at a later crossing.

## How it works

- `thread.js`: the stitches (stem, satin, laid and couched work) and the linen. Everything on the cloth is made of them, once, into pictures at screen density.
- `letters.js`: two alphabets as strokes, so that they can be sewn, unpicked and sewn again. `pictures.js`: the boat, people, shores, beasts, sea and borders.
- `water.js`: the sea is one line of heights obeying the wave equation, plus weather. The boat floats on it, tilts with it and can leave it. `crew.js`: each letter rides, slides, falls, swims and climbs on its own. The `s` and the `p` never fall out.
- The sea is a single sewn strip drawn in narrow upright slices, each moved and sheared by the water, so the detail costs nothing extra per frame. On a machine that cannot keep up, the canvas gets coarser.
- `main.js`: the crossings, landings, input and drawing. `story.js`: every word the cloth says.
- Reduced motion: the same three crossings as still pictures. Each press moves the boat a stage: far behind it is a short safe stage that picks things up, close behind it is a long one that passes things by, and two of those running cost a letter. With keys, Space, Enter and the arrows are the gentle push and the up arrow is the hard one. There is no gull. All ten spellings can still be landed.
- With scripts off, the back of the cloth is the page.
- The spellings landed are kept in this browser only.

## The history, and where each claim comes from

The idea began as a chain, "sūpan, soper, sup, supper". That is not one line of descent, and the piece does not show it as one. English has two verbs *sup*. One is native; the other came from French, whose word is held to be Germanic in turn. So the piece has two cousins, not one traveler.

Read on December 24, 2026. NED is the New English Dictionary (the first edition of the Oxford), read at a public mirror; its century numbers are given as hundreds here.

| On the cloth | Support |
|---|---|
| `*sūpan`, a verb, reconstructed | [Wiktionary, Proto-West Germanic *sūpan](https://en.wiktionary.org/wiki/Reconstruction:Proto-West_Germanic/s%C5%ABpan), with Old English sūpan as its descendant |
| `*suppa`, soaked bread, reconstructed | [Trésor de la langue française, soupe](https://www.cnrtl.fr/etymologie/soupe): West Germanic *suppa, a slice of bread with broth poured on it |
| the noise of drinking | [Anatoly Liberman, Supper with an etymologist](https://blog.oup.com/2026/08/supper-with-an-etymologist/) |
| the bread word: West Germanic, Old Low Frankish or Germanic | Trésor, soupe; [French Wiktionary, soupe](https://fr.wiktionary.org/wiki/soupe); [Pfeifer, Suppe](https://www.dwds.de/wb/etymwb/Suppe) |
| cousins | [NED, sup v.1](https://wehd.com/91/Sup_v1.html) puts both on one root sūp-, by way of [sop](https://wehd.com/86/Sop_sb1.html). The exact relation of the Old English and Old French words "is not clear" there |
| settlers from the fifth century | [Wikipedia, Anglo-Saxon settlement of Britain](https://en.wikipedia.org/wiki/Anglo-Saxon_settlement_of_Britain) |
| `sūpan`, to sip | [Bosworth and Toller, súpan](https://bosworthtoller.com/29416). NED quotes it from about 897 |
| `supe`, then `sup` | NED, sup v.1: supe in the 1300s and 1400s, sup from the 1400s. NED lists them apart: supe, soup and soop with sūpan, suppe and sup with a sister verb `*suppan`, seen once in Northumbrian. So the cloth says "they say sup", not that the end wore off twice, and the back has it as a loose end |
| "a thousand years" | fifth century to the 1400s |
| "It was wet bread. Now it is the evening meal" | [Trésor, souper](https://www.cnrtl.fr/etymologie/souper): derived from soupe; the verb, "to take the evening meal", from the end of the 10th century |
| Late Latin suppa, about 500 | Trésor, soupe, citing a Latin Oribasius. One source |
| super in England, 1120s | [Anglo-Norman Dictionary, super](https://anglo-norman.net/entry/super_1): a text of 1121 to 1125, quoted from a manuscript of the first half of the 1300s |
| supper in English, about 1275 | [NED, supper](https://wehd.com/91/Supper_sb1.html), first quotation ("supere") |
| the ten spellings and their centuries | NED, supper, the two lists of forms, taken together. The lists also have sopeer, sopiere, soupier, suppair, sopar, sowper, souppar, suppare and seppear, which the piece does not use and says it does not |
| `sup`, to eat supper | [NED, sup v.2](https://wehd.com/91/Sup_v2.html): from Old French; soupe from about 1290, sup from the 1500s |
| supping porridge, kail and curds | [Dictionaries of the Scots Language, sup](https://dsl.ac.uk/entry/snd/sup), the verb |
| Welsh swper | [Geiriadur Prifysgol Cymru](https://geiriadur.ac.uk/gpc/servlet?func=entry&id=96638): Middle English, or directly Old French |
| Irish, Gaelic, Manx | Wiktionary ([suipéar](https://en.wiktionary.org/wiki/suip%C3%A9ar), [suipear](https://en.wiktionary.org/wiki/suipear), [shibber](https://en.wiktionary.org/wiki/shibber)) says Anglo-Norman; MacBain's Gaelic dictionary says English |
| the Bayeux Tapestry is an embroidery, wool on linen, nearly 70 meters | [Wikipedia](https://en.wikipedia.org/wiki/Bayeux_Tapestry) |

Not read, because they refused automated reading: the current Oxford, Merriam-Webster, Etymonline and the Middle English Dictionary. Their first dates may differ a little.

Liberties: the two crossings to England are real movements of people over centuries, shown as two boat trips from one shore. The return trip, the gull, the fish and the comet are play. `soppere` and `souppere` are not in the lists, so a boat that lands one of them is mended to `sopper` or `soupper`.

## Unfinished

- Tried in Chromium and WebKit without a graphics card, by scripted touch, pointer and keys. Not on a real phone, or with a screen reader, and nobody has listened to the sound.
