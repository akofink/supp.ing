# Not Yet

A bowl of soup, seen from above on an enamel sign, served just now and too hot.
The only skill is waiting: it cools in real time while someone's note surfaces in the broth, and it ends in one sip.

Page: `site/p/not-yet/` (with `./serve` running, http://127.0.0.1:8737/p/not-yet/).

## What to try

- Just watch. The first word arrives in about 5 seconds, the first sentence by 20, and the bowl is safe to sip at about 3 minutes 6 seconds.
- Sip early (SIP, the spoon, the soup, or the S key). The last words sink and the rim keeps a chip, even across bowls.
- Hold BLOW (or B). One lungful buys about two seconds and gives a peek at the next word.
- Switch tabs and come back; the tab title says when it is ready.
- Come back after 12 minutes: a skin, and two words of the last line change. After 8 hours it is a new bowl.
- Shortcuts for review: `?age=100` (cooling), `?age=200` (ready), `?age=900` (cold) look ahead without saving anything. `?fresh` starts over and clears the chips.

## Choices made while building

- The headline is the sign's voice, split by the bowl: NOT / YET, TOO / SOON, NOW / SIP, TOO / LATE, and after the sip SUPP / ING, where the bowl is the dot.
- "Restraint" is priced in time and in damage to the sign, not in a score.
- After the sip the note is replaced by the cook's question, "Good?", or for a cold bowl "Still yours."

## Could grow into

- A different note each evening, so there is a reason to come back to the table.
- A second place setting that fills while you wait.
- Opt-in sound: the stove ticking, one slurp.
- Chips that accumulate into the sign's history.

## Unfinished

- Judged from stills and automated runs in software rendering. The motion (churn, bubbles, steam, words rising) has not been watched on a real screen or phone, and frame rate and battery on a mid-range phone are unmeasured.
- Without WebGL the soup is flat colour with no motion or skin texture.
- Screen reader behaviour is untested with a real screen reader.
- Very short landscape screens are tight.
- Whether three minutes is too long is the open question. All timings are one table at the top of `not-yet.js`.

## Sources checked

The only factual claims on the page are about the word "sup" (shown after the sip, and in the no-script version).

- Old English *sūpan*, to sip, drink, taste: https://en.wiktionary.org/wiki/supan, https://en.wiktionary.org/wiki/sup, https://bosworthtoller.com/29416
- French *soupe* from a related Germanic noun, and English *supper* from Old French: https://en.wiktionary.org/wiki/soupe, https://en.wiktionary.org/wiki/souper, https://en.wiktionary.org/wiki/supper, https://www.cnrtl.fr/etymologie/soupe, https://blog.oup.com/2026/08/supper-with-an-etymologist/

The poem is original; the page quotes nothing. Font license: `site/p/not-yet/LICENSES.md`.
