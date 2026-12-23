# The front door

The landing page is the old placeholder again: the wordmark, the saffron dot, one dry line. The difference is that the word is now drawn, not typed, and half of it has been served. Four glyphs are solid and alive, and each is the way into a piece. The rest are outlines with no name under them, and they say "Not served yet." when asked.

Page: `public/index.html`, one file, no assets. Add `?t=18:00` (any hour) to see the page at that time of day.

## What to try

- Wait a few seconds. The `u` tries another vowel, so the word reads sipp.ing, sopp.ing or sapp.ing for a moment. Now and then the first `p` dips into its wine, and one more `p` lands on the pile.
- Point at a solid letter, or tab to it, or hold a finger on it. The whole page cuts to that piece's colors and the letter does its turn for as long as you stay:
  - `u`, One Mouth: runs through the vowels.
  - first `p`, Sop: dips its descender in the wine and the stain climbs.
  - second `p`, Supp'd Full: the word has one more `p` than it needs, and then ten more.
  - `i`, Last Light: every letter throws a shadow.
- Click, tap or press Enter to go in. Nothing needs a second press.
- Point at an outlined letter, then press it. It shakes its head, and the line under the word answers a little differently each time. Press the dot.
- Come back at another hour. By day the `i` is a gnomon and its shadow follows your clock: it leans left in the morning, is shortest at one and longest at dusk. From a quarter past seven until seven in the morning its dot is a flame, and the letters beside it throw their shadows away from it.
- Left and right arrows walk along the word.

## How it works

- The letters are built from stems, rings and half rings in inline SVG (`<defs>` at the top of the page), a hundred units to the x-height. There is no font file. All sizes hang off one CSS length, `--u`.
- Each glyph is a real link or a real button in reading order, so the word works with scripts off; only the clock, the changing refusals and the held-finger state need script.
- The color cuts are CSS only: `body:has(.g-sop:hover)` and friends reset five custom properties. They are hard cuts on purpose.
- Shadows are the glyphs again, flipped about the baseline, stretched and skewed, and drawn in a layer behind every letter.
- Reduced motion: nothing moves by itself. A pointed-at letter shows a still of its turn (the `u` becomes an `o`, the `p` sits in the wine, the pile is simply there).
- On a narrow screen the word breaks at the dot: `supp` over `.ing`, set flush right.
- Only the served letters have a name under them, all on one rail below the shadows.

## Adding a piece

The joke is also the plan: eight glyphs, four served. To serve another, turn its `<button class="g no">` into an `<a class="g g-name" href="...">` with a `<span class="cap">` name, give it a turn of its own in the style block, a line in `.line`, and a color rule beside the other four. The line under the word should then stop saying "Half served."

## Review so far

A critic who saw only screenshots read the word as the way in and liked the filled and outlined letters, the color cuts and the pile of `p`s. They took the first version's wine and shadow for rendering mistakes, found the long shadows illegible under a line that says "Legible at six.", and thought "not served yet" printed under three letters turned a punchline into coming-soon labels. Hence the `p` now stands in its wine, the shadows are short enough to read as the word, the names sit on one rail in a plainer face, the outlines carry no label, and the phone has a stepped lockup. Not answered: the `u` shows no sign of being a mouth until it moves.

## Unfinished

- Judged from stills and scripted runs in a headless browser. The timing of the turns has not been watched on a real screen, and nothing has been tried on a real phone or with a screen reader.
- A finger gets the color cut only while it is held down; a quick tap goes straight in.
- Sweeping a pointer along the word changes the whole page's color several times a second. It is the visitor's doing and there is no flashing otherwise, but it is abrupt.
- By candle, on a narrow screen, only the letters on the `i`'s own line throw shadows.
- The names under the letters use whatever geometric or plain sans the device has, so they differ a little from one system to another.
- The `s` is drawn a little lighter than the other letters so that its counters stay open.

## Directions set aside

- **Footnote.** The placeholder untouched but for an asterisk, with the four pieces as fine print set larger than the text. One joke, told once, and a list in disguise.
- **Now serving.** A take-a-number counter: the display reads 4 and the visitor holds 5. The doors become tickets, which is a card grid again.
- **Waiting at the table.** A paper cloth to doodle on until the food comes. It would look like the two table pieces it leads to.

## Sources

The page makes no claim about the word's history and quotes nothing. The four titles and their one-line descriptions come from the pieces themselves.
