# Last Light

A supper table seen from above, where every shadow is a line of type. The sun on the visitor's own clock turns and stretches the shadows, so the page is only the right length to read at about six in the evening: supper is the one meal that is defined by its hour. After dark a candle casts a second set of lines, and each comes true at its own hour as the candle burns down. In the morning breakfast is laid across the table, and its lines read from the other chair.

Path: `site/p/wildcard/`. Add `?t=18:00` (any hour) to open the table at that time, and `?chair=other` or `?chair=mine` to choose the seat.

## What changed in the second round

- **Night.** The candle moved to the left of the table and six small things now stand in a fan to its right, one for each late hour: half past eight, nine, ten, eleven, midnight, one. On a phone the fan is within 30 degrees of level (the old lines ran at up to 75), the long lines are set in two rows, and the type is about as large as the six o'clock lines. Two of the lines are new: Richard III's nine o'clock supper, cast by an inkwell, and a Pepys entry past midnight, cast by a candle snuffer. The big things (jug, bowl, loaf) cast plain shadows that widen as they leave the flame and grow as it sinks, and the pool of light draws in. A line still waiting for its hour is faint.
- **One word all night.** Beside the empty bowl the moon has been setting a word since the candle was lit: a crushed pale mark at first, longer as the flame sinks, and whole when the candle goes out. It is the word the first round kept for the small hours, supperless. (A critic's suggestion.)
- **Noon.** Midday used to say nothing. A dinner bell now stands on the table from eleven to three, and its one word is written short enough to be the right length at noon: dinner. By mid-afternoon it has stretched out of reading, as the meal itself moved later.
- **Morning.** Breakfast has its own setting on the far side: a cup, a teaspoon, an egg, toast, marmalade. From the supper chair its lines are upside down. "the other chair" (or the C key) turns the table under the visitor until they lie level, and at eight they are a second poster the size of the six o'clock one. A visitor who arrives between seven and half past ten is shown to the breakfast chair.
- **Moving the light.** The sun sits at the edge of the table on the side the light comes from and can be dragged round it; the shadows always point away from it. Dragging on past sunset carries on into the night. The candle can be picked up and carried: every shadow swings away from it as it goes, and the one line nearest its true length shows, so that carrying the light is a way of reading out of turn. The strip, the keys and pulling the cloth all still work.
- **The table answers the hour.** Breakfast is laid at first light and cleared by eleven, when the supper things are set out. The coffee goes down, the egg is opened and eaten, the toast goes. Soup comes at five and is eaten by seven; the spoon is then laid on the cloth. Wine is poured before six, drunk down, poured again at ten and finished by one. The loaf is cut for supper and is a heel by midnight. The napkin is used, crumbs gather, an inkwell and a snuffer come out with the candle, and wax runs down the holder.

## What to try

- Open it and watch: the day runs by itself. It starts in mid-afternoon, the shadows lengthen into sentences within a few seconds, and it slows at six so that they can be read. Then the candle is lit and its lines take turns, the moon's word is left alone, the table turns to the breakfast chair at seven and back before ten, and the bell says its word at noon: about forty seconds a day. "pause" beside the strip (or the space bar, or p) stops it, and "play" carries on from wherever the table is. Moving the hour yourself also stops it; carrying the candle does not. With reduced motion it waits at six until asked to play. `?t=18:00` holds an hour, and `?play=0` shows the hour on your own clock, still.
- Open it and look: the page shows the hour on your clock. At midday the shadows are short and only the bell's word can be read; from mid-afternoon the others appear, lean and lengthen into sentences.
- Take hold of the sun at the edge of the table and drag it round to six in the evening. Everything levels out and reads as one text. Or use the strip at the bottom, or pull sideways anywhere on the cloth.
- Keep going. Past six the words stretch off the table, the light goes, and at a quarter past seven the candle is lit. Its lines come true one at a time: half past eight, nine, ten, eleven, midnight, one.
- Pick the candle up and carry it. Bring it close to a thing and its line shortens; set it to one side and the line swings. Double-click it, or press Enter with it focused, and it goes back to its place.
- Watch the pale mark beside the empty bowl through the night. After one the candle is out, and it is a word, until first light.
- Go round to the morning. At eight, breakfast is upside down across the table, and "the other chair" lights up. Press it.
- Stay in the other chair and go back to six in the evening: supper is now the upside-down one.
- Keys: left and right arrows move five minutes (with Shift, one minute), Page Up and Page Down an hour, Home or N returns to now, C changes chairs. Tab to the candle and the arrows carry it.
- "in plain light" lists every line with its source. It is also what the page shows with scripts off.

## How it works

- The table keeps an idealised day: an equinox at 45 degrees north, shifted an hour (sunrise at seven, sunset at seven, solar noon at one). Shadow direction and length are real solar geometry for that day. Each line of type is laid along its shadow and scaled only in length, so it is squashed at noon, true at six and stretched at sunset. A line too crushed to read is not drawn. The table is turned so the six o'clock shadows lie level with the stripes of the cloth.
- Eight in the morning is the mirror of six in the evening, but the two sets of shadows are not opposite: at the equinox they are 158.6 degrees apart. So the other chair is not straight across. Changing chairs turns the table by exactly that angle about its middle, which is why the cloth lies on the slant from there.
- The sun's place on the edge is its true bearing, and dragging it turns that bearing back into an hour, so one circuit of the table is one day.
- At night each thing in the fan has a height chosen so that its shadow from the flame equals the written length of its line at its hour, with the candle in its place. The flame's height falls fast at first and then slowly (a real candle burns evenly); this gives every line about an hour of growing before it is true. On a phone, where the rays lie close together, neighbouring things are hours apart, so two lines are never lit in the same place.
- With the candle in its place only whole lines are shown: one that has outgrown the table or its hour fades. Once it is carried, each line's length depends on how far the light is from its thing, and only the line nearest its written length is drawn.
- The moon's word is not real geometry: it lies level beside the bowl all night and only its length and strength change. The bell's word is real: it is the same sun, written for a shorter shadow.
- Reduced motion: the flame does not tremble, "back to now" and the candle's return jump instead of gliding, changing chairs is a short fade instead of a turn, and the clock is redrawn less often. Nothing else moves unless the visitor moves it.

## Short screens

The table above needs height: on a phone held sideways, a small phone or a low window its lines ran under the dial and the buttons. Those windows have a composition of their own (`SHORT` in `main.js`), not a smaller copy of the large one. `shapeOf` picks the shape:

| shape | when | what |
| --- | --- | --- |
| `wide` | the large table's last line would meet the dial (higher than 287px plus 0.44 of the width is safe), under 800px high | the dial folds round the left corner: buttons, clock and play down the side, one row with the strip and the credit along the bottom |
| `tall` | upright, and the phone table's last line would meet the dial (under 777px high, or 308px plus 1.32 of the width) | the buttons are the first row of the dial, under the table |
| `low` | as `wide`, but 800 to 1060px high (1440 by 900) | the large table, with the dial one row lower and the jug, bread, board, knife and toast nudged |
| the two older ones | everything else | unchanged |

- In `wide` and `tall` the table is only what the dial leaves, so no line, jug or candle can lie under the dial or a button.
- Each thing has two places, one for each chair, and slides from one to the other while the table turns (the lines fade in the middle of the turn). The sun's angles are the same; only the laying is not one rigid table any more. By candle each thing's height is worked out again from where it stands, so every line is still true at its hour from either chair.
- No line is set below 11px. Where a window is less long or less high than the design, the room left over goes between the things.
- A line that turns or stretches until it would cross the top edge or the dial lets go, as the candle's lines already did (in `low`, only at the dial). Past its hour a line still runs off the side of the table.
- "drag the sun" and "carry the candle" go to the nearest place that no thing or line takes, and are left out when there is none near.
- Where a candle line crosses the moon's word, the word waits.
- Positions were found by a search over every quarter hour of the day in both chairs, starting from a layout by hand, and then looked at.

## What it could grow into

- The real sun: day length by the date, so the readable hour drifts through the year and winter suppers are read by candle only.
- The moon as a light of its own: a full moon stands where the sun stood twelve hours before, so at six in the morning it would set the whole supper text once more, pale, for nobody.
- Night shadows that flare properly (letters growing as they leave the flame), and shadows that darken where they cross.
- More than one table: a farmhouse dinner at noon, a court supper at ten, a ball at one, each set in its own type.
- A print: the six o'clock and eight o'clock frames are close to a pair of posters already.

## Unfinished

- On a wide screen the candle lines are still one row each and the right half of the table is quiet until late; two-row lines there were considered and not built.
- On the phone each candle line is now a block of three rows, about half as large again as before, with its rows stepped around the neighbouring things, and only the line nearest its hour is drawn. The blocks still lean up to 30 degrees.
- While the day runs, a line is readable for two to three seconds; a slow reader will want to pause.
- Not tried on a real phone or with a screen reader. Touch dragging was exercised only as mouse events in a headless browser.
- The steepest night lines on a phone still run at 30 degrees (half past eight upward, ten downward). Carrying the candle level with a thing flattens its line.
- At night the type is stretched along its length only; a real candle shadow would also widen. Overlapping shadows do not darken where they cross.
- When the candle is carried the line is not refitted, so it can run under things or off the table, and it is often steep.
- Between two hours of the night there are minutes when no candle line is at full strength.
- The sheet in plain light gives two quotations with a little more of their sentence than the table shows, marked as such.
- From the other chair, the supper side's things show their undersides to nobody: they are simply seen from the far side, and their night lines read upside down. Nothing is set for the other chair after eleven in the morning.
- The first critic's "less app-like control" is only partly answered: the strip remains, as the keyboard and screen-reader route.
- A visitor in midwinter sees daylight on the table when it is dark outside: the table's day is fixed.

## Ideas considered and set aside

- **Least upper bound.** The mathematical `sup`: a bowl from which each sup takes half of what is left, so it is never emptied. Too close to the bowl pieces already under way, and dry.
- **One verb.** A text adventure through the word's history in which the only command is SUP. All writing, little to look at, and awkward on a phone.
- **Stitched crossing.** The word's journey from a Germanic hall to a French court and back, embroidered stitch by stitch as a tapestry. The figure drawing was too large a risk for a first prototype.
- **Into the dot.** An endless zoom into the dot of supp.ing: a bowl seen from above, alphabet soup, a smaller dot. A known trick, and another bowl.
- **The knock.** A door, and Revelation 3:20: something asks to come in and sup with you. Overlaps the pieces about company.
- **Dinner's drift.** A chart of dinner sliding from late morning to evening over five centuries and pushing supper off the end of the day. Overlaps the dinner-versus-supper comedy, and needs many more sources.
- **Carried candle.** A dark painted table that you light a patch at a time with one candle that burns down before you have seen it all. The painting was out of reach, and it is the dark glowing page everyone makes. (The second round lets the visitor carry this table's candle instead.)

The clock-driven still life comes from the original brief's "Supper-time" alternate; the shadows as type, the single readable hour, the candle's sequence and the other chair are this piece's own.

## Sources checked

Checked by a research pass against pages actually read, unless marked. The wording on the page is our own except for the two quotations.

- "Dinner started out as breakfast": <https://en.wiktionary.org/wiki/dinner> (Old French *disner*, originally "breakfast", from a Vulgar Latin verb "to break the fast").
- "Supper never left the evening": Webster 1828, "Supper: The evening meal", <https://webstersdictionary1828.com/Dictionary/Supper>; <https://blog.oup.com/2026/08/supper-with-an-etymologist/> ("since the thirteenth century"). The dating "mid-13c., the last meal of the day" is from etymonline, seen only as a search summary (the site refused a direct fetch) and is not stated on the page.
- "Some hear the drinking in it: sip, sop, sup": a suggestion, not a settled fact. Anatoly Liberman, "Supper with an etymologist" (link above), calls the group sound-imitative or sound-symbolic and also "of unknown origin"; the page says "some hear".
- "In Old English you would sūpan: sip, taste": <https://en.wiktionary.org/wiki/sup> (*sūpan*, "to sip, drink, taste").
- "Soup was the bread first: Late Latin suppa": <https://en.wiktionary.org/wiki/soup> (*suppa*, "sopped bread").
- "Old French made a meal of it: soper": <https://en.wiktionary.org/wiki/souper>.
- Webster: "The dinner of fashionable people would be the supper of rustics." Entry "Supper" (not "Dinner"), <https://webstersdictionary1828.com/Dictionary/Supper>.
- "Ten. Louis XIV sups.": Saint-Simon's memoirs, "At ten o'clock his supper was served", <https://www.gutenberg.org/cache/epub/3870/pg3870.txt>.
- The Comedy of Errors 4.3: "Marry, he must have a long spoon that must eat with the devil." <https://shakespeare.mit.edu/comedy_errors/full.html>. The page drops "Marry,".
- "One in the morning, 1791. A ball stops for supper.": Frances Bankes's ball at Kingston Hall, 19 December 1791, dancing from nine until seven "only stopping for supper at 1am", <http://www.regencyhistory.net/blog/frances-bankes-ball-kingston-lacy-1791> (a secondary source citing a National Trust guidebook); also <https://en.wikipedia.org/wiki/Supper>.
- "Supperless" appears only as a word on the table, with no date claimed.
- Richard III 5.3, Catesby: "It's supper-time, my lord; / It's nine o'clock." and the king: "I will not sup to-night. / Give me some ink and paper." <https://shakespeare.mit.edu/richardiii/full.html>. The table shows Catesby's two lines; the plain sheet gives both speeches. The first quarto reads "It is sixe of clocke, full supper time" instead (<https://internetshakespeare.uvic.ca/doc/R3_Q1/page/84/index.html>); the page does not use it.
- Pepys, 21 November 1664: "Home to my office awhile, it being past 12 at night; and so to supper and to bed." Wheatley's text, <https://www.gutenberg.org/cache/epub/4200/pg4200.txt>. The table shows it from "it being", after an ellipsis; the plain sheet gives the sentence whole.
- "Hope is a good breakfast, but it is a bad supper.": a saying of Francis Bacon's among the apophthegms added in the second edition of Rawley's *Resuscitatio* (1661), no. 36 in Spedding's *Works*, vol. 7: "hope is a good breakfast, but it is a bad supper", <https://archive.org/stream/worksoffrancisba07bacoiala/worksoffrancisba07bacoiala_djvu.txt>. The page capitalises the first word and credits it as printed in 1661, not as Bacon's own 1625 collection.
- "Breakfast: the night's fast, broken.": <https://en.wiktionary.org/wiki/breakfast> ("break + fast (literally, 'to end the nightly fast')"). No century is stated on the page; none was verified.
- "French kept the word twice: déjeuner, dîner.": <https://en.wiktionary.org/wiki/d%C3%AEner> ("Doublet of déjeuner", both from a Vulgar Latin verb "to break the fast") and <https://en.wiktionary.org/wiki/d%C3%A9jeuner> ("Doublet of dîner"). The Latin form is reconstructed, and the déjeuner entry gives it as one of two routes.
- "Sip while it is hot." and "Supper is ten hours off." are our own words; the second is true at eight on this table.
- Checked and not used: Ray's proverb "After dinner sit a while, after supper walk a mile", Keats's "supperless to bed they must retire" (The Eve of St. Agnes, stanza 6), Poor Richard's "Eat few Suppers, and you'll need few Medecines" (1742).

## Review so far

Round one: a critic who saw only screenshots understood the shadows-as-words idea from the first frame and asked for: no dead hours (hence the moon's word and a shorter gap before the candle), whole and unobstructed night lines (hence fewer of them, refitted), no blank slab shadows, less overprinting at six, plainer wording for two dictionary-like lines, and a less app-like control.

Round two: a second screenshot-only critic judged the phone clearly better than before, the morning met once the chair is changed, and the night good but thinner than six o'clock. It asked for: one line at a time when the candle is carried (done), something to read at noon (the bell), a large night word and lighter plain shadows (the moon's word growing all night; shadows lightened and shortened), fainter waiting lines (done), a more obvious chair button in the morning (it lights up), and several small collisions (nudged). Not done: the afternoon lines are still pale and slanted before five, and the cloth's stripes still run through the breakfast lines, only fainter.

A separate check of the page rules found keyboard and screen-reader faults, now fixed: arrow keys were taken from someone reading the open sheet, the candle's focus ring vanished in the dark, the clock was announced continuously, every shadow line was read out at once, and the sheet differed from the table in three places.

An independent reviewer who used the page as a visitor, without the source, found the carried candle broken: it slid under small things and could not be picked up again, and it could set two lines over each other. Now everything on the table is solid to the candle, a carried candle shows one line, a tap sends it back, it goes back when it goes out, and only a lit candle is carried. Also from that review: the soup goes down in the bowl instead of shrinking, a thing being cleared loses its shadow first so nothing shows through it, the new loaf and the new candle arrive unseen, the caption says sunrise where it meant sunrise, the chair button keeps to the corner on a wide screen so the afternoon's first line passes clear of it, and the early afternoon runs faster. Left as they are: the other chair at supper on a phone (it is the wrong chair then, and shows it), Home going to the present hour, and a phone held sideways, which had no layout of its own then (it has one now, see Short screens).
