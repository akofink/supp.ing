# The Long Spoon

Supper for two at one pot. Hold, and the spoon comes to your mouth. While you are busy with it, your guest is busy too: a hand goes walking toward your bread. Let go and look up, and they stop, and make an excuse, and your spoon is a word longer than it was. The longer it is, the longer each mouthful takes, and the longer you are not looking. Doubt feeds itself.

Page: `site/p/long-spoon/`. The subject is company and risk: who you sup with.

## What to try

- Press anywhere on the table and hold. Watch the hand. Let go before it gets there.
- Do that every time. The table has to grow to keep up with the spoon, and the spoon spells something out as it goes. A silver knop is cast for each thing you caught them at.
- Do not let go at all. See what they were going to do with the bread, the glass, the napkin, and then the key.
- Press the guest and hold: the spoon goes to them. Let go half way and see how they take it.
- Press the creeping hand (or X) to rap it.
- When the spoon is as long as the table, try to eat. Then think who it does reach.
- There are four evenings. They all turn on the hat.

Keys: down arrow, or Space on the spoon, brings a mouthful; up arrow, or Space on the guest, offers one. A quick tap does the whole mouthful without holding, and a second tap looks up.

## The four evenings

- **On the step.** You never looked up, or only once. Everything they borrowed came back better, except the key. You have a teaspoon and their hat, and your hair has found the two holes in it.
- **Two bread rolls.** An ordinary supper, some doubt, the pot empties. Under the hat: rolls they had been meaning to offer.
- **Alone.** You try three times to feed yourself. They leave, and lift their hat to you, and it is too far to see. They have left a present, out of reach.
- **The hat off.** You feed them, they feed you, and then both at once. Horns, small ones, in knitted covers.

So the guest may well be the devil. The long spoon is good advice, and it costs you the only thing worth knowing.

## How it works

- Everything is drawn in code on one canvas: `ink.js` (shapes with a cut-paper edge, recut a few times a second), `guest.js` (the face is about two dozen numbers, a mood is a set of them), `room.js` (table, spoon, visitor), `side.js` (the shared meal: seen from the side on a wide screen, up the length of the table on a tall one), `ends.js` (doorstep, keepsake, pegs), `main.js` (the evening), `sound.js` (synthesized, off until asked for).
- One length drives the scene. Spoon, table, chairs, portraits, wall color and the guest's distance all follow it, in true one-point perspective, so each notch is a small dolly zoom.
- Two transparent buttons cover the table and the guest, so touch, pointer, keyboard and screen reader all use the same two controls.
- The thefts are otherwise only seen and heard, so each one is also put in words for screen readers as it starts, in a live region of its own.
- Letting go counts as looking up only if the guest was in the middle of something. Leaving the window does not count.
- The evenings already seen are kept in this browser only, to fill the pegs.
- Reduced motion: the same supper, played the same way, with no recut edges, shaking, bouncing or gliding zoom.
- With scripts off, the story is told in words.

## Review so far

- A critic who saw only screenshots thought the first frame showed them already feeding the guest, lost the guest's face at full length, could not read "devil" in play, and said the shared meal needed a picture of its own. Hence the spoon rests low in the pot, the guest is drawn larger than perspective allows as the table grows, the engraving stops short of the hand, and the meal is seen from the side. Also from that review: a sleeve that folds as it stretches, a peg for the hat, plainer endings, and a doubt that drops off the spoon when it is withdrawn.
- A tester who tried to break it found that a finger held through an ending could press "Another evening", that mashing stretched the spoon to full length in seconds, and that small screens hid the doorstep. All three are fixed.
- A second reviewer who played it found: no words for the first doubt after trust, and a script error with it; a blank page when browser storage was shut or held nonsense; a last line about bread nobody had passed; the engraving cut short on a phone; any finger lifting counting as the holding finger; captions over the hat. All fixed. Their larger point was that an obedient visitor never learns that letting go is a move, so "let go" now appears by the hand on the second theft until they have done it once, and the first time the spoon grows the page says why. The shared meal has its own tall staging and leads straight to the hat. Repeated tricks bring a new shadow or a new find, and the lonely evening ends one mouthful sooner.
- Not answered: the visitor is still a back of a head for most of the evening.

## Unfinished

- Judged from screenshots, frame sequences and scripted play in a headless browser. Nobody has played it on a real phone, with a screen reader, or for fun.
- The sounds have not been listened to.
- The words nearest the bowl of a full-length spoon are tiny in perspective; the keepsake at the end shows the line whole, in two lengths where the screen is narrow.
- A phone held sideways works, but the scene is small.

## Could grow into

- Other guests, with other habits and other hats.
- A guest who remembers how you treated them last time.
- Two players, one at each end.

## Sources checked

- The engraving: "Marry, he must have a long spoon that must eat with the devil." Dromio of Syracuse, *The Comedy of Errors*, 4.3: <https://shakespeare.mit.edu/comedy_errors/comedy_errors.4.3.html>, <https://www.folger.edu/explore/shakespeares-works/the-comedy-of-errors/read/4/3/>, <https://www.gutenberg.org/cache/epub/1504/pg1504.txt>. All three agree. The spoon leaves out "Marry,". Shakespeare's verb is eat, not sup.
- Read and not used: "I will leave him; I have no long spoon" (*The Tempest*, 2.2), and Chaucer's "Therfor bihoveth him a ful long spoon / That shal ete with a feend" (*The Squire's Tale*, 602-603, Skeat).
- Two people with spoons too long to feed themselves, who feed each other, is an old parable told in several traditions, of uncertain origin: <https://en.wikipedia.org/wiki/Allegory_of_the_long_spoons>. The page uses the situation and quotes nothing.
