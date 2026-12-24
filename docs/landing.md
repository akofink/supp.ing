# The front door

The landing page is the old placeholder again: the wordmark, the saffron dot, one dry line. The difference is that the word is now drawn, not typed, and half of it has been served. Four glyphs are solid and alive, each with the name of a piece set into it, and each is the way in. The rest are outlines, and they say "Not served yet." when asked.

Page: `public/index.html`, one file, no assets. Add `?t=18:00` (any hour) to see the page at that time of day.

## What to try

- Watch it open. For a moment it is the old page: the whole word in outline over "Not served yet." Then four letters are served, one at a time, and the line becomes "Half served."
- Wait a few seconds more. The `u` tries another vowel, so the word reads sipp.ing, sopp.ing or sapp.ing for a moment. Now and then the first `p` dips into its wine, and one more `p` lands on the pile.
- Point at a solid letter, or tab to it, or hold a finger on it. The whole page cuts to that piece's colors and the letter does its turn for as long as you stay:
  - `u`, One Mouth: runs through the vowels.
  - first `p`, Sop: dips its descender in the wine and the stain climbs.
  - second `p`, Supp'd Full: the word has one more `p` than it needs, and then ten more.
  - `i`, Last Light: every letter throws a shadow, and the shadows lengthen.
  - `n`, The Long Spoon: a spoon grows out of the arch.
  - `g`, There and Back: it rides a sewn sea, and its name goes down one side and comes back up the other.
- Click, tap or press Enter to go in. Nothing needs a second press. A tap, which has no hover, holds the piece's colors for under half a second before it goes.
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
- The names are SVG text set into the stems (and into the bowl of wine), with a hidden text copy in each link for screen readers.
- The opening is CSS only and never blocks the links; the first pointer, key or finger ends it at once.

## Adding a piece

The joke is also the plan: eight glyphs, four served. To serve another, turn its `<button class="g no">` into an `<a class="g g-name" href="...">` with its name as a `<text class="nm">` in the letter and a `<span class="sr">` copy, give it a turn of its own in the style block, a line in `.line`, and a color rule beside the other four. The line under the word should then stop saying "Half served."

## Review so far

Two critics saw only screenshots and frame sequences, never the code.

- The first took the wine and the shadow for rendering mistakes, found the long shadows illegible, and thought "not served yet" printed under three letters turned a punchline into coming-soon labels. Hence the `p` stands in its wine, the shadows are short enough to read as the word, and the outlines carry no label.
- The second said the opening lands but the row of names under the word was a navigation bar, that phone visitors never see a letter's turn, that two saffron dots diluted the one signature mark, that the `i` left holes in "sipp.ing", and that the pile had stray edges. Hence the names are set into the letters, a tap gets one beat, the `i` has a cream dot by day and saffron only as a flame, the stand-in `i` has slabs, and the pile is plain plates.
- Not answered: the `u` shows no sign of being a mouth until it moves; by day the blue shadows can read as a reflection.

## Unfinished

- Judged from stills and scripted runs in a headless browser. The timing of the turns has not been watched on a real screen, and nothing has been tried on a real phone or with a screen reader.
- A tap waits 0.4 s (0.1 s with reduced motion) to show the colors before it goes. That is a deliberate delay, on touch only; remove the `click` handler near the end of the script to drop it.
- Sweeping a pointer along the word changes the whole page's color several times a second. It is the visitor's doing and there is no flashing otherwise, but it is abrupt.
- By candle, on a narrow screen, only the letters on the `i`'s own line throw shadows.
- The names in the letters use whatever geometric or plain sans the device has, squeezed to a fixed length, so they differ a little from one system to another. They read top to bottom, which asks for a tilted head.
- The `s` is drawn a little lighter than the other letters so that its counters stay open.

## Directions set aside

- **Footnote.** The placeholder untouched but for an asterisk, with the four pieces as fine print set larger than the text. One joke, told once, and a list in disguise.
- **Now serving.** A take-a-number counter: the display reads 4 and the visitor holds 5. The doors become tickets, which is a card grid again.
- **Waiting at the table.** A paper cloth to doodle on until the food comes. It would look like the two table pieces it leads to.

## Sources

The page makes no claim about the word's history and quotes nothing. The four titles and their one-line descriptions come from the pieces themselves.
