// Last light: a supper table seen from above, whose shadows are lines of type.
// The sun turns and stretches them; they are their written length at six in the evening,
// and once more at eight in the morning for whoever sits in the other chair.
// After dark a candle casts a second set, which come true one by one as it burns down.

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const RAD = Math.PI / 180;
const wrap = (t) => ((t % 24) + 24) % 24;

// ---------- the table's day (an equinox at 45 degrees north, on summer time) ----------
const LAT = 45 * RAD, NOON = 13, TRUE_AT = 18, SUNRISE = 7, SUNSET = 19;
const LIT = 19.25, OUT = 25.1, WICK = 0.08;      // candle lit 7:15 pm, out just after 1 am
const BURN = Math.log(1 / WICK) / (OUT - LIT);   // the flame sinks fast at first, then slowly

function sunAt(t) {
  const H = (t - NOON) * 15 * RAD;
  const el = Math.asin(Math.cos(LAT) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT));   // from south, west positive
  return { el, az };
}
const TRUE = sunAt(TRUE_AT);
const COT_TRUE = 1 / Math.tan(TRUE.el);
const OTHER = 2 * TRUE.az / RAD;                 // how far round the table the morning reader sits
const sunDeg = (t) => (TRUE.az - sunAt(t).az) / RAD;
function dayAt(t) {
  const { el } = sunAt(t);
  if (el <= 0.002) return { up: 0, deg: 0, len: 0, el: 0 };
  return { up: smooth(0.2 * RAD, 4.5 * RAD, el), deg: sunDeg(t), len: 1 / Math.tan(el) / COT_TRUE, el };
}
// the hour at which the sun stands in a given direction (the day turned back into time)
function hourOfDeg(deg) {
  const az = TRUE.az - deg * RAD;
  return wrap(NOON + Math.atan2(Math.sin(az) * Math.sin(LAT), Math.cos(az)) / RAD / 15);
}
const afterNoon = (t) => (t < 12 ? t + 24 : t);
const flameHeight = (hour) => Math.exp(-BURN * (hour - LIT));
function candleAt(t) {
  const n = afterNoon(t);
  if (n < LIT || n >= OUT) return { on: 0, h: 1, burnt: n >= OUT ? 1 - smooth(27.6, 28.4, n) : 0 };   // a new candle is set out in the dark, about four
  return { on: Math.min(smooth(0, 0.07, n - LIT), smooth(0, 0.05, OUT - n)), h: flameHeight(n), burnt: (n - LIT) / (OUT - LIT) };
}
// 1 between two hours (which may straddle midnight), fading in and out
function within(t, from, to, f = 0.15) {
  const span = wrap(to - from) || 24, x = wrap(t - from);
  return x > span ? 0 : Math.min(smooth(0, f, x), 1 - smooth(span - f, span, x));
}

// colour of the light, multiplied over everything
const TINT = [[0, '#ffffff'], [6.6, '#ffffff'], [7.05, '#f8b9ad'], [7.6, '#ffe3cf'], [8.6, '#fff3e6'], [10.5, '#ffffff'],
  [15.5, '#ffffff'], [17, '#fff3d6'], [18, '#ffe2ae'], [18.6, '#ffc59a'], [18.95, '#f2a59c'], [19.3, '#d9b3c9'], [19.8, '#ffffff'], [24, '#ffffff']];
const NIGHT = '#1a2052', DARK = '#0b0e36';
const INK = [[0, '#0b0e36'], [6.9, '#3a2c9a'], [8, '#3440c4'], [10, '#2c3ec8'], [15.5, '#2c3ec8'], [17.2, '#2c3ee0'], [18, '#2836e0'], [19, '#3a2ad0'], [19.5, '#0b0e36'], [24, '#0b0e36']];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function ramp(stops, t) {
  let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++;
  const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
  const k = clamp((t - t0) / (t1 - t0)), a = hex(c0), b = hex(c1);
  return a.map((v, j) => Math.round(lerp(v, b[j], k)));
}

// ---------- what is on the table ----------
// d: desktop design (1440 x 900), p: phone design (390 x 844). x, y where the shadow leaves the thing;
// r its radius; fs the height of its day shadow; nfs of its night shadow. at: the hour its night line is true.
// set: when it is on the table. Breakfast things are placed as seen from the other chair.
// cast: how tall a thing with no night line stands, as a share of the new candle's flame.
const SETS = {
  always: () => 1,
  breakfast: (t) => within(t, 6.55, 10.75),
  supper: (t) => within(t, 10.7, 6.6),
  inbowl: (t) => within(t, 10.7, 19.05),
  dessert: (t) => within(t, 19, 6.6),
  midday: (t) => within(t, 10.9, 15.3),
};
const THINGS = [
  { id: 'napkin', kind: 'napkin', set: 'supper', d: { x: 66, y: 300, r: 74 }, p: { x: 44, y: 214, r: 38 } },
  { id: 'board', kind: 'board', set: 'supper', d: { x: 205, y: 700, r: 100 }, p: { x: 76, y: 572, r: 50 } },
  { id: 'jug', kind: 'jug', set: 'always', cast: 0.05, d: { x: 236, y: 100, r: 58, fs: 92 }, p: { x: 50, y: 92, r: 32, fs: 26 }, day: 'Dinner started out as breakfast.' },
  { id: 'bowl', kind: 'bowl', set: 'supper', cast: 0.035, d: { x: 186, y: 292, r: 108, fs: 224 }, p: { x: 108, y: 216, r: 58, fs: 140 }, day: 'sup' },
  { id: 'spoon', kind: 'spoon', set: 'inbowl', d: { x: 288, y: 208, r: 8, fs: 32, rot: 143, len: 150 }, p: { x: 152, y: 140, r: 4, fs: 15, rot: 143, len: 76 },
    day: 'Some hear the drinking in it: sip, sop, sup.' },
  { id: 'candle', kind: 'candle', set: 'always', d: { x: 300, y: 522, r: 42, fs: 33 }, p: { x: 38, y: 404, r: 22, fs: 15 },
    day: 'In Old English you would sūpan: sip, taste.' },
  { id: 'bread', kind: 'bread', set: 'supper', cast: 0.045, d: { x: 236, y: 694, r: 68, fs: 130 }, p: { x: 90, y: 568, r: 36, fs: 76 }, day: 'sop' },
  { id: 'knife', kind: 'knife', set: 'supper', d: { x: 690, y: 754, r: 6, fs: 32, rot: 184, len: 180 }, p: { x: 150, y: 672, r: 3, fs: 15, rot: 184, len: 96 },
    day: 'Soup was the bread first: Late Latin suppa.' },
  // the fan: six things to the right of the candle, one for each late hour. On the phone, where the rays
  // lie close, neighbours are hours apart, so that two lines are never lit in the same place.
  { id: 'pepper', kind: 'pepper', set: 'supper', d: { x: 594, y: 372, r: 22, fs: 48, nfs: 42 }, p: { x: 149, y: 340, r: 11, fs: 17, nfs: 38 },
    day: 'Old French made a meal of it: soper.', at: 20.5,
    night: { d: ['The dinner of fashionable people would be the supper of rustics.'], p: ['The dinner of fashionable', 'people would be the', 'supper of rustics.'], wide: ['The dinner of fashionable people', 'would be the supper of rustics.'], tall: ['The dinner of fashionable', 'people would be the', 'supper of rustics.'] } },
  { id: 'ink', kind: 'ink', set: 'dessert', d: { x: 633, y: 412, r: 22, nfs: 42 }, p: { x: 165, y: 417, r: 11, nfs: 38 }, at: 21,
    night: { d: ['It’s supper-time, my lord; It’s nine o’clock.'], p: ['It’s supper-time,', 'my lord;', 'It’s nine o’clock.'], wide: ['It’s supper-time, my lord;', 'It’s nine o’clock.'], tall: ['It’s supper-time,', 'my lord;', 'It’s nine o’clock.'] } },
  { id: 'glass', kind: 'glass', set: 'supper', d: { x: 631, y: 466, r: 30, fs: 54, nfs: 46 }, p: { x: 149, y: 468, r: 15, fs: 20, nfs: 44 },
    day: 'Supper never left the evening.', at: 22, night: { d: ['Ten. Louis XIV sups.'], p: ['Ten.', 'Louis XIV sups.'], wide: ['Ten. Louis XIV sups.'], tall: ['Ten. Louis XIV sups.'] } },
  { id: 'spoon2', kind: 'spoon', set: 'dessert', d: { x: 690, y: 524, r: 8, nfs: 42, rot: 180.5, len: 150 }, p: { x: 190, y: 388, r: 4, nfs: 38, rot: 174, len: 56 }, at: 23,
    night: { d: ['He must have a long spoon that must eat with the devil.'], p: ['He must have a long', 'spoon that must eat', 'with the devil.'], wide: ['He must have a long spoon', 'that must eat with the devil.'], tall: ['He must have a long', 'spoon that must eat', 'with the devil.'] } },
  { id: 'snuffer', kind: 'snuffer', set: 'dessert', d: { x: 632, y: 574, r: 20, nfs: 42 }, p: { x: 160, y: 444, r: 11, nfs: 38 }, at: 24,
    night: { d: ['… it being past 12 at night; and so to supper and to bed.'], p: ['… it being past 12', 'at night; and so', 'to supper and to bed.'], wide: ['… it being past 12 at night;', 'and so to supper and to bed.'], tall: ['… it being past 12', 'at night; and so', 'to supper and to bed.'] } },
  { id: 'salt', kind: 'salt', set: 'supper', d: { x: 614, y: 624, r: 22, fs: 60, nfs: 42 }, p: { x: 160, y: 364, r: 11, fs: 19, nfs: 38 },
    day: 'Sup while it is legible.', at: 25,
    night: { d: ['One in the morning, 1791. A ball stops for supper.'], p: ['One in the morning,', '1791. A ball stops', 'for supper.'], wide: ['One in the morning, 1791.', 'A ball stops for supper.'], tall: ['One in the morning,', '1791. A ball stops', 'for supper.'] } },
  { id: 'crumb1', kind: 'crumb', set: 'supper', from: 17, d: { x: 930, y: 690, r: 5, fs: 20 }, p: { x: 330, y: 541, r: 3, fs: 16 }, day: 'sip' },
  { id: 'crumb2', kind: 'crumb', set: 'supper', from: 17.4, d: { x: 1130, y: 716, r: 4, fs: 18 }, p: { x: 318, y: 640, r: 2.5, fs: 15 }, day: 'soup' },
  { id: 'crumb3', kind: 'crumb', set: 'supper', from: 18.6, d: { x: 120, y: 764, r: 4 }, p: { x: 238, y: 704, r: 2.5 } },
  { id: 'crumb4', kind: 'crumb', set: 'supper', from: 20.5, d: { x: 392, y: 634, r: 4 }, p: { x: 150, y: 524, r: 2.5 } },
  { id: 'crumb5', kind: 'crumb', set: 'supper', from: 22.5, d: { x: 96, y: 610, r: 3.5 }, p: { x: 26, y: 510, r: 2.2 } },
  { id: 'crumb6', kind: 'crumb', set: 'supper', from: 23.6, d: { x: 452, y: 742, r: 5 }, p: { x: 190, y: 600, r: 3 } },
  // the dinner bell stands out only in the middle of the day, and its one word is the right length at noon
  { id: 'bell', kind: 'bell', set: 'midday', trueLen: 0.19, d: { x: 1010, y: 660, r: 26, fs: 170 }, p: { x: 262, y: 624, r: 15, fs: 92 }, day: 'dinner' },
  // breakfast, laid on the far side
  { id: 'napkin2', kind: 'napkin', set: 'breakfast', d: { x: 150, y: 346, r: 70 }, p: { x: 40, y: 150, r: 36 } },
  { id: 'cup', kind: 'cup', set: 'breakfast', d: { x: 262, y: 334, r: 96, fs: 252 }, p: { x: 92, y: 160, r: 48, fs: 150 }, day: 'sip' },
  { id: 'teaspoon', kind: 'spoon', set: 'breakfast', d: { x: 372, y: 190, r: 6, fs: 54, rot: 150, len: 120 }, p: { x: 146, y: 86, r: 3, fs: 22, rot: 150, len: 58 }, day: 'Sip while it is hot.' },
  { id: 'egg', kind: 'egg', set: 'breakfast', d: { x: 690, y: 236, r: 36, fs: 40 }, p: { x: 62, y: 316, r: 22, fs: 19 }, day: 'Hope is a good breakfast, but it is a bad supper.' },
  { id: 'toast', kind: 'toast', set: 'breakfast', d: { x: 700, y: 386, r: 70, fs: 50 }, p: { x: 76, y: 440, r: 44, fs: 22 }, day: 'Breakfast: the night’s fast, broken.' },
  { id: 'jar', kind: 'jar', set: 'breakfast', d: { x: 330, y: 566, r: 40, fs: 44 }, p: { x: 116, y: 548, r: 22, fs: 18 }, day: 'French kept the word twice: déjeuner, dîner.' },
  { id: 'crumb7', kind: 'crumb', set: 'breakfast', from: 6.6, d: { x: 610, y: 684, r: 5, fs: 56 }, p: { x: 126, y: 640, r: 3, fs: 24 }, day: 'Supper is ten hours off.' },
];

// ---------- short screens ----------
// A window without the height for the table above has the same things laid afresh for it, not made smaller.
// `wide` is a phone on its side or a low window: the dial folds round the corner of the table and the buttons go
// with it. `tall` is a small phone upright. Neither has a button on the cloth. Each thing has two places,
// a from the supper chair and b from the breakfast one, both as seen from that chair; it is moved from one to the
// other while the table turns. on: it keeps to another thing, o away from it as its own chair sees it.
const SHORT = {
  wide: { w: 732, h: 350, things: {
    jug: { a: [137, 61], b: [319, 51], r: 24, fs: 33 },
    bowl: { a: [104, 140], b: [641, 144], r: 50, fs: 104 },
    spoon: { on: 'bowl', o: [48, -40], r: 4, fs: 15.5, len: 68 },
    candle: { a: [76, 220], b: [708, 188], r: 18, fs: 15.5 },
    bread: { a: [115, 278], b: [590, 45], r: 31, fs: 62 },
    knife: { a: [512, 263], b: [456, 124], r: 3, fs: 15.5, len: 80 },
    pepper: { a: [420, 142], b: [301, 112], r: 11, fs: 26, nfs: 26 },
    glass: { a: [398, 109], b: [408, 114], r: 14, fs: 30, nfs: 30 },
    salt: { a: [487, 231], b: [366, 189], r: 11, fs: 32, nfs: 26 },
    ink: { a: [408, 199], b: [378, 224], r: 11, nfs: 27 },
    spoon2: { a: [430, 171], b: [332, 162], r: 4, nfs: 26, len: 70 },
    snuffer: { a: [402, 280], b: [332, 265], r: 10, nfs: 24 },
    bell: { a: [295, 313], b: [147, 120], r: 13, fs: 92 },
    crumb1: { a: [598, 200], b: [190, 272], r: 2.5, fs: 16 },
    crumb2: { a: [640, 318], b: [380, 301], r: 2.2, fs: 16 },
    cup: { a: [650, 271], b: [91, 170], r: 46, fs: 112 },
    teaspoon: { on: 'cup', o: [50, -64], r: 3, fs: 25, len: 56 },
    egg: { a: [395, 223], b: [427, 135], r: 18, fs: 19 },
    toast: { a: [318, 248], b: [370, 171], r: 33, fs: 24 },
    jar: { a: [641, 140], b: [90, 254], r: 19, fs: 18 },
    crumb7: { a: [330, 327], b: [425, 309], r: 2.5, fs: 26 },
    napkin: { on: 'bowl', o: [-52, 4], r: 34 },
    board: { on: 'bread', o: [-14, 3], r: 45 },
    napkin2: { on: 'cup', o: [-52, 6], r: 34 },
    crumb3: { on: 'bread', o: [-46, 20], r: 2 },
    crumb4: { on: 'bread', o: [64, -8], r: 2.2 },
    crumb5: { on: 'candle', o: [34, 14], r: 2 },
    crumb6: { on: 'bowl', o: [70, 30], r: 2.4 },
  } },
  tall: { w: 320, h: 400, things: {
    jug: { a: [36, 55], b: [277, 95], r: 23, fs: 24 },
    bowl: { a: [104, 132], b: [276, 243], r: 42, fs: 100 },
    spoon: { on: 'bowl', o: [34, -54], r: 3, fs: 13, len: 56 },
    candle: { a: [47, 243], b: [275, 157], r: 17, fs: 13 },
    bread: { a: [67, 336], b: [285, 338], r: 27, fs: 54 },
    knife: { a: [94, 290], b: [176, 70], r: 2.5, fs: 13, len: 70 },
    pepper: { a: [150, 196], b: [162, 219], r: 9, fs: 16, nfs: 25 },
    glass: { a: [120, 265], b: [182, 99], r: 12, fs: 19, nfs: 28 },
    salt: { a: [164, 217], b: [147, 181], r: 9, fs: 18, nfs: 25 },
    ink: { a: [188, 232], b: [148, 127], r: 9, nfs: 25 },
    spoon2: { a: [182, 254], b: [140, 158], r: 4, nfs: 25, len: 44 },
    snuffer: { a: [176, 302], b: [178, 248], r: 9, nfs: 23 },
    bell: { a: [191, 357], b: [100, 46], r: 12, fs: 62 },
    crumb1: { a: [266, 342], b: [220, 30], r: 2.4, fs: 14 },
    crumb2: { a: [232, 323], b: [256, 194], r: 2, fs: 14 },
    cup: { a: [263, 357], b: [42, 77], r: 40, fs: 104 },
    teaspoon: { on: 'cup', o: [40, -52], r: 3, fs: 18, len: 48 },
    egg: { a: [260, 174], b: [32, 333], r: 18, fs: 16 },
    toast: { a: [203, 201], b: [103, 279], r: 32, fs: 18 },
    jar: { a: [266, 88], b: [75, 210], r: 18, fs: 15.5 },
    crumb7: { a: [139, 391], b: [61, 368], r: 2.4, fs: 17 },
    napkin: { on: 'bowl', o: [-46, -2], r: 28 },
    board: { on: 'bread', o: [-11, 3], r: 38 },
    napkin2: { on: 'cup', o: [-42, -6], r: 29 },
    crumb3: { on: 'bread', o: [-38, 18], r: 1.8 },
    crumb4: { on: 'bread', o: [54, -10], r: 2 },
    crumb5: { on: 'candle', o: [30, 12], r: 1.8 },
    crumb6: { on: 'bowl', o: [58, 28], r: 2.2 },
  } },
};
// `low` is the large table on a screen a little too low for it (1440 x 900): these few things move up, the jug down.
const LOW = { jug: { x: 262, y: 141, r: 52, fs: 75 }, board: { y: 686 }, bread: { y: 680 }, knife: { y: 738 }, toast: { x: 680 } };
const MIN_TYPE = 11;                             // no line is set smaller than this on a short screen, in CSS pixels
// Only where the large table, or the phone's, would run under the dial. The two limits are where the foot of its
// knife line meets the dial, which is about as high on every screen.
function shapeOf(w, h) {
  if (w / h < 0.82) return h < Math.min(777, 308 + 1.323 * w) ? 'tall' : 'phone';
  if (h > 1060 || h > 287 + 0.4417 * w) return 'desk';
  return h < 800 ? 'wide' : 'low';
}

// Each drawing is made at radius 1 (or length 1) and scaled. `lit` parts are turned to face the light (+x).
const dots = (list, r, fill) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const SLICE = '<path d="M-.5-.42Q-.56-.64-.3-.6H.3Q.56-.64.5-.42V.5H-.5Z" fill="#b9772c"/><path d="M-.41-.38Q-.44-.52-.27-.51H.27Q.44-.52.41-.38V.41H-.41Z" fill="#e6b869"/>';
const DRAW = {
  napkin: () => ({ fixed: `<g class="n0" transform="rotate(-7)"><rect x="-.57" y="-.95" width="1.24" height="2" fill="#aeb4d6" opacity=".55"/><rect x="-.62" y="-1" width="1.24" height="2" fill="#fbfaf6" stroke="#b9bfdd" stroke-width=".014"/>
    ${[-.46, -.38, .38, .46].map((x) => `<rect x="${x - .022}" y="-1" width=".044" height="2" fill="#d8432e" opacity=".8"/>`).join('')}
    <path d="M-.62 .52H.62" stroke="#aeb4d6" stroke-width=".03"/><path d="M-.62 .55H.62" stroke="#fff" stroke-width=".02"/></g>
    <g class="n1" transform="rotate(-18) translate(-.1 .1)"><path d="M-.62-.7L-.1-.98L.3-.72L.7-.86L.82-.2L.6.28L.84.84L.2.74L-.2.98L-.66.6L-.86.1L-.6-.24Z" fill="#aeb4d6" opacity=".55" transform="translate(.05 .05)"/>
    <path d="M-.62-.7L-.1-.98L.3-.72L.7-.86L.82-.2L.6.28L.84.84L.2.74L-.2.98L-.66.6L-.86.1L-.6-.24Z" fill="#fbfaf6" stroke="#b9bfdd" stroke-width=".014"/>
    <path d="M-.1-.98L.05-.3L.6.28M.05-.3L-.6-.24M.05-.3L.3-.72M-.2.98L.1.3L.84.84M.1.3L-.86.1" fill="none" stroke="#c5cae2" stroke-width=".028"/>
    <path d="M-.5-.62L-.02-.86M-.44-.52L.02-.76M.5.36L.74.76M.4.42L.62.8" stroke="#d8432e" stroke-width=".04" opacity=".8"/></g>` }),
  board: () => ({ fixed: `<g transform="rotate(8)"><rect x="-1" y="-.7" width="2.18" height="1.4" rx=".12" fill="#d3a465"/>
    <path d="M-.9-.42H1.1M-.9-.1H1.1M-.9.22H1.1M-.9.5H1.1" stroke="#bf8d4d" stroke-width=".022" stroke-dasharray=".5 .08 .9 .12"/>
    <circle cx="1" cy="0" r=".07" fill="#f6f3ea"/></g>` }),
  jug: () => ({
    fixed: `<g transform="rotate(200)"><rect x=".8" y="-.15" width=".62" height=".3" rx=".14" fill="#1f5f45"/>
      <path d="M-.82-.34L-1.24 0L-.82.34Z" fill="#2e7d5a" stroke="#1f5f45" stroke-width=".05" stroke-linejoin="round"/></g>
      <circle r="1" fill="#2e7d5a"/><circle r=".7" fill="#14382b"/><circle class="water" r=".62" fill="#3d6f8f"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#c8f0d6" stroke-width=".09" stroke-linecap="round" opacity=".75"/>
      <path d="M-.5-.69A.85.85 0 0 0-.5.69" fill="none" stroke="#123526" stroke-width=".12" stroke-linecap="round" opacity=".5"/>
      <circle class="shade" r=".62" fill="#14382b" opacity=".55"/>`, shade: 0.62 }),
  glass: () => ({
    fixed: `<circle r="1" fill="#dbe9f0" stroke="#93b3c7" stroke-width=".07"/><circle r=".3" fill="none" stroke="#b7cfdc" stroke-width=".05"/><circle class="wine" r=".76" fill="#8a1538"/>`,
    lit: `<circle class="shade" r=".76" fill="#4d0a20" opacity=".7"/><path d="M-.62-.62A.88.88 0 0 0-.62.62" fill="none" stroke="#fff" stroke-width=".08" stroke-linecap="round" opacity=".9"/>`, shade: 0.76 }),
  bowl: () => ({
    fixed: `<circle r="1" fill="#fbfaf5"/><circle r=".965" fill="none" stroke="#1f2a7a" stroke-width=".07"/>
      <circle r=".86" fill="#fbfaf5"/><circle r=".52" fill="none" stroke="#dfdccf" stroke-width=".012"/>`,
    top: `<clipPath id="soup-level"><circle class="level" r=".7"/></clipPath><g class="soup" clip-path="url(#soup-level)"><circle r=".7" fill="#eeb33b"/><circle class="edge" r=".7" fill="none" stroke="#d8962a" stroke-width=".03"/>
      ${[[-.3, -.2, 20], [.1, .34, -50], [-.42, .22, 70], [.3, -.36, 10], [-.05, -.48, -30], [.44, .1, 60], [-.2, .5, 0]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width=".1" height=".035" rx=".017" fill="#3f8a3a" transform="rotate(${a} ${x} ${y})"/>`).join('')}
      ${[[-.12, .1], [.22, -.08], [-.38, -.42], [.05, -.28], [.36, .38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".075" fill="#e5702a"/><circle cx="${x}" cy="${y}" r=".035" fill="#f08c45"/>`).join('')}
      <path d="M-.5-.3A.6.6 0 0 1-.1-.58" fill="none" stroke="#fff3c9" stroke-width=".04" stroke-linecap="round" opacity=".8"/></g>`,
    lit: `<circle class="shade" r=".86" fill="#bfc3dc" opacity=".8"/>`, shade: 0.86 }),
  spoon: (o) => ({ fixed: `<g transform="rotate(${o.rot})"><path d="M0-.035L.62-.05L.66.05L0 .035Z" fill="#c3cad1"/><ellipse cx=".82" cy="0" rx=".2" ry=".125" fill="#c3cad1"/>
      <ellipse cx=".835" cy=".01" rx=".15" ry=".085" fill="#9aa5b0"/><path d="M.7-.05Q.8-.1 .92-.06" fill="none" stroke="#f4f6f8" stroke-width=".02" stroke-linecap="round"/><path d="M.03 0H.6" stroke="#eef1f4" stroke-width=".018"/></g>`, long: true }),
  candle: () => ({
    fixed: `<circle class="reach" r="1.7" fill="#000" opacity="0"/>
      <g transform="rotate(140)"><circle cx="1.12" r=".3" fill="none" stroke="#1f2a7a" stroke-width=".16"/></g>
      <circle r="1" fill="#1f2a7a"/><circle r=".9" fill="none" stroke="#fbfaf5" stroke-width=".035"/><circle r=".52" fill="#18205f"/>
      <g class="drips" fill="#f4ebcf">${dots([[.5, .22], [-.26, .52], [-.5, -.24], [.1, -.56]], .13, '#f4ebcf')}<circle cx=".66" cy=".3" r=".08"/><circle cx="-.36" cy=".7" r=".07"/></g>
      <circle class="wax" r=".38" fill="#f4ebcf" stroke="#d6c898" stroke-width=".04"/><circle r=".2" fill="#eadfb8"/><circle r=".055" fill="#2a2a2a"/>`,
    lit: `<path d="M.55-.76A.94.94 0 0 1 .55.76" fill="none" stroke="#8fa0ff" stroke-width=".06" stroke-linecap="round" opacity=".6"/>` }),
  bread: () => ({
    fixed: `<g clip-path="url(#clip-loaf)"><ellipse rx="1" ry=".93" fill="#a9661f"/><ellipse rx=".86" ry=".79" fill="#c0803a"/>
      <path d="M-.5-.38Q-.05-.62.5-.3Q0-.42-.5-.38ZM-.62.02Q-.02-.24.62.06Q0-.06-.62.02ZM-.48.42Q0 .16.5.44Q0 .32-.48.42Z" fill="#f0dfb6"/>
      ${dots([[-.7, -.3], [.66, -.4], [.74, .3], [-.3, .66], [.2, -.7], [-.72, .34]], .03, '#f3e6c4')}</g>
      <ellipse class="face" rx=".045" ry=".8" fill="#f3e6c2"/>
      <g class="slice" transform="translate(-1.5 .52) rotate(-24)"><ellipse rx=".5" ry=".34" fill="#a9661f"/><ellipse rx=".42" ry=".27" fill="#f3e6c2"/>
      ${dots([[-.14, -.05], [.12, .08], [.2, -.1]], .035, '#e2d1a4')}</g>`,
    clip: '<clipPath id="clip-loaf"><rect class="cut" x="-1.1" y="-1.1" width="2.2" height="2.2"/></clipPath>' }),
  knife: (o) => ({ fixed: `<g transform="rotate(${o.rot})"><path d="M.36-.045H.98Q1.02 0 .98.03L.36.045Z" fill="#cfd6dc"/><path d="M.38.03H.96" stroke="#f2f5f7" stroke-width=".012"/>
      <rect x="0" y="-.05" width=".38" height=".1" rx=".04" fill="#23263a"/><circle cx=".1" cy="0" r=".014" fill="#c9a24a"/><circle cx=".26" cy="0" r=".014" fill="#c9a24a"/></g>`, long: true }),
  pepper: () => ({ fixed: `<circle r="1" fill="#33271f"/><circle r=".72" fill="#c5cdd5" stroke="#8f9ba6" stroke-width=".06"/>${dots([[0, -.3], [-.26, .16], [.26, .16]], .09, '#48525c')}`,
    lit: `<path d="M.42-.5A.66.66 0 0 1 .42.5" fill="none" stroke="#fff" stroke-width=".09" stroke-linecap="round" opacity=".8"/>` }),
  salt: () => ({ fixed: `<circle r="1" fill="#fdfdfb" stroke="#bcc6cf" stroke-width=".07"/><circle r=".72" fill="#c5cdd5" stroke="#8f9ba6" stroke-width=".06"/>${dots([[0, 0], [0, -.36], [.34, -.11], [.21, .29], [-.21, .29], [-.34, -.11]], .075, '#48525c')}`,
    lit: `<path d="M.42-.5A.66.66 0 0 1 .42.5" fill="none" stroke="#fff" stroke-width=".09" stroke-linecap="round" opacity=".8"/>` }),
  crumb: () => ({ fixed: `<path d="M-1-.2L-.2-1L.9-.5L1 .5L.1 1L-.8.6Z" fill="#b9772c"/><circle cx="2.6" cy="1.4" r=".5" fill="#c98a3e"/>` }),
  ink: () => ({
    fixed: `<g transform="rotate(166)"><path d="M.3 0L3.5-.04" stroke="#d9d3bd" stroke-width=".08" stroke-linecap="round"/><path d="M1.3-.02Q2.4-.7 3.6-.08Q2.5.5 1.3.03Z" fill="#fbfaf5"/><path d="M1.3 0L3.6-.08M1.9-.3L2.1 0M2.5-.38L2.7-.02M2.2.26L2.4 0" stroke="#cfc9b4" stroke-width=".04" fill="none"/></g>
      <circle r="1" fill="#2b2f4a"/><circle r=".78" fill="none" stroke="#5a618f" stroke-width=".06"/><circle r=".46" fill="#080a24"/><circle cx="-.12" cy="-.12" r=".1" fill="#3440c4"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#8fa0ff" stroke-width=".08" stroke-linecap="round" opacity=".7"/>` }),
  bell: () => ({
    fixed: `<circle r="1" fill="#9a6f1f"/><circle r=".88" fill="#c99a3a"/><circle r=".5" fill="none" stroke="#a87b22" stroke-width=".06"/><circle r=".2" fill="#33271f"/><circle r=".1" fill="#e0b85a"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#f6e2a6" stroke-width=".1" stroke-linecap="round" opacity=".9"/>` }),
  snuffer: () => ({
    fixed: `<g transform="rotate(152)"><rect x=".7" y="-.1" width="1.7" height=".2" rx=".1" fill="#9a6f1f"/><circle cx="2.56" r=".28" fill="none" stroke="#9a6f1f" stroke-width=".15"/></g>
      <circle r="1" fill="#b8892e"/><circle r=".68" fill="#c99a3a"/><circle r=".3" fill="#e0b85a"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#f6e2a6" stroke-width=".09" stroke-linecap="round" opacity=".85"/>` }),
  cup: () => ({
    fixed: `<circle r="1" fill="#fbfaf5"/><circle r=".94" fill="none" stroke="#d8432e" stroke-width=".05"/><circle r=".72" fill="none" stroke="#e6e2d4" stroke-width=".02"/>
      <g transform="rotate(48)"><rect x=".5" y="-.1" width=".44" height=".2" rx=".1" fill="#fbfaf5" stroke="#cfcab8" stroke-width=".03"/></g>
      <circle r=".62" fill="#fbfaf5" stroke="#cfcab8" stroke-width=".035"/><circle r=".3" fill="none" stroke="#e6e2d4" stroke-width=".02"/>`,
    top: `<g class="coffee"><circle r=".53" fill="#3a2214"/><circle r=".53" fill="none" stroke="#5c3b22" stroke-width=".05"/><path d="M-.36-.22A.42.42 0 0 1-.06-.42" fill="none" stroke="#c9a57c" stroke-width=".04" stroke-linecap="round" opacity=".8"/></g>`,
    lit: `<circle class="shade" r=".6" fill="#bfc3dc" opacity=".8"/>`, shade: 0.6 }),
  egg: () => ({
    fixed: `<circle r="1" fill="#fbfaf5"/><circle r=".93" fill="none" stroke="#1f2a7a" stroke-width=".08"/><circle r=".72" fill="#e3dfd0"/>`,
    top: `<g class="egg0"><circle r=".66" fill="#e3c79a"/><circle cx="-.18" cy="-.2" r=".22" fill="#f1dfbc" opacity=".8"/></g>
      <g class="egg1"><circle r=".66" fill="#e3c79a"/><circle r=".55" fill="#fdfcf6"/><circle cx=".04" cy=".03" r=".28" fill="#f2b233"/><circle cx="-.05" cy="-.06" r=".08" fill="#f9d77a"/></g>
      <g class="egg2"><circle r=".66" fill="#e3c79a"/><circle r=".55" fill="#bfae90"/><path d="M-.5.05L-.3-.2L-.1.1L.12-.18L.32.1L.5-.1" stroke="#e3c79a" fill="none" stroke-width=".07"/></g>` }),
  toast: () => ({
    fixed: `<circle r="1" fill="#fbfaf5"/><circle r=".94" fill="none" stroke="#d8432e" stroke-width=".04"/><circle r=".68" fill="none" stroke="#e6e2d4" stroke-width=".02"/>`,
    top: `<g class="tc">${dots([[-.3, .2], [.25, -.3], [.4, .3], [-.1, -.4], [0, .1], [-.45, -.15]], .04, '#b9772c')}</g>
      <g class="t2" transform="rotate(-20) translate(.14 .12)">${SLICE}</g><g class="t1" transform="rotate(12) translate(-.12 -.1)">${SLICE}</g>` }),
  jar: () => ({
    fixed: `<g transform="translate(-1.5 1.3)"><circle r=".98" fill="#c9402e"/><circle r=".8" fill="none" stroke="#e36a55" stroke-width=".07"/></g>
      <circle r="1" fill="#dfe9ec" stroke="#9fb6c2" stroke-width=".07"/><circle r=".8" fill="#e8871e"/>
      <path d="M-.4-.2q.15-.2.3 0M.1.3q.15-.2.3 0M.15-.4q.15-.2.3 0M-.45.3q.15-.2.3 0" fill="none" stroke="#f6c36a" stroke-width=".06" stroke-linecap="round"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#fff" stroke-width=".08" stroke-linecap="round" opacity=".8"/>` }),
};

// ---------- build ----------
const svg = $('#table');
const el = (name, attrs = {}, parent = svg) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; };
const defs = el('defs');
defs.innerHTML = '<filter id="sunlight" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/></filter>';
const sunMatrix = defs.querySelector('feColorMatrix');
const world = el('g', { id: 'world' });             // the table, which turns under the visitor
const cloth = el('rect', { fill: '#f6f3ea' }, world);
const weave = el('g', { id: 'weave' }, world);
const sunTint = el('rect', { id: 'suntint' }, world);
const gShadows = el('g', { id: 'shadows', 'aria-hidden': 'true' }, world);
const gThings = el('g', { id: 'things', filter: 'url(#sunlight)' }, world);
const gLight = el('g', { id: 'light' }, world);
const tint = el('path', { 'fill-rule': 'evenodd' }, gLight);
const ring2 = el('path', { 'fill-rule': 'evenodd', fill: '#8d5f7c' }, gLight);
const ring = el('path', { 'fill-rule': 'evenodd', fill: '#dba56a' }, gLight);
const pool = el('circle', { fill: '#ffe6a6' }, gLight);
const flame = el('g', { id: 'flame' }, world);
flame.innerHTML = '<circle r="1" fill="#ff9d2e"/><circle r=".62" fill="#fff4bf"/>';
const focusRing = el('g', { id: 'focusring' }, world);
focusRing.innerHTML = '<circle r="1.5" fill="none" stroke="#0b0e36" stroke-width=".2"/><circle r="1.5" fill="none" stroke="#fff8dc" stroke-width=".1" stroke-dasharray=".3 .22"/>';
const gMoon = el('g', { id: 'moon', fill: '#a9b1ff', 'aria-hidden': 'true' }, world);
const moonText = el('text', {}, gMoon);
moonText.textContent = 'supperless';
// the sun rides the edge of the table, on the side the light comes from
const orb = el('g', { id: 'orb' });
orb.innerHTML = '<circle class="hold" r="0" fill-opacity="0"/><circle class="halo" r="1.75"/><circle class="halo" r="1.38"/><circle class="disc" r="1"/>';
const hint = el('text', { id: 'hint', 'aria-hidden': 'true' });
orb.setAttribute('aria-hidden', 'true');

for (const o of THINGS) {
  const art = DRAW[o.kind](o.d);
  o.art = art;
  o.here = o.from === undefined ? SETS[o.set] : o.set === 'breakfast' ? (t) => within(t, o.from, 10.75) : (t) => within(t, o.from, 6.6);
  if (o.cast) o.hull = el('path', { fill: DARK }, gShadows);
  if (o.day || o.night || o.kind === 'crumb') {
    o.root = art.long ? null : el('circle', {}, gShadows);
    if (o.day) { o.dayText = el('text', {}, gShadows); o.dayText.textContent = o.day; }
    if (o.night) o.nightG = el('g', { fill: DARK }, gShadows);
  }
  o.g = el('g', { class: `thing ${o.kind}`, id: `thing-${o.id}` }, gThings);
  if (art.shade) el('clipPath', { id: `clip-${o.id}` }, defs).innerHTML = `<circle r="${art.shade}"/>`;
  if (art.clip) defs.insertAdjacentHTML('beforeend', art.clip);
  o.g.innerHTML = `<g class="fixed">${art.fixed}</g>${art.lit ? `<g ${art.shade ? `clip-path="url(#clip-${o.id})"` : ''}><g class="lit">${art.lit}</g></g>` : ''}${art.top ? `<g>${art.top}</g>` : ''}`;
  o.lits = [...o.g.querySelectorAll('.lit')];
  o.shade = o.g.querySelector('.shade');
  o.part = (s) => o.g.querySelector(s) || defs.querySelector(s);
}
const byId = Object.fromEntries(THINGS.map((o) => [o.id, o]));
const candle = byId.candle, bowl = byId.bowl;
candle.g.setAttribute('tabindex', '0');
candle.g.setAttribute('role', 'button');
candle.g.setAttribute('aria-label', 'The candle. When it is lit, arrow keys carry it across the table; Enter sets it back in its place.');
const part = (id, s) => byId[id].part(s);
const P = { soup: part('bowl', '.soup'), level: part('bowl', '.level'), edge: part('bowl', '.edge'), wine: part('glass', '.wine'), wineShade: byId.glass.shade, cut: part('bread', '.cut'), face: part('bread', '.face'), slice: part('bread', '.slice'),
  drips: part('candle', '.drips'), wax: part('candle', '.wax'), coffee: part('cup', '.coffee'), egg: [0, 1, 2].map((i) => part('egg', `.egg${i}`)),
  t1: part('toast', '.t1'), t2: part('toast', '.t2'), tc: part('toast', '.tc'), n0: part('napkin', '.n0'), n1: part('napkin', '.n1'), m0: part('napkin2', '.n0'), m1: part('napkin2', '.n1') };

// ---------- where everything is ----------
let W = 0, H = 0, S = 1, phone = false, moon = null, floor = 0;
let shape = '', short = null, box = { x: 0, y: 0 };   // short: the composition for a short screen, when there is one
let ax = 1, ay = 1, ox = 0, oy = 0;            // room left over on a short screen is put between the things
const C = { x: 0, y: 0 };                      // the middle of the table, which it turns about
const view = { deg: 0 };                       // 0 from the supper chair, OTHER from the breakfast chair
const solids = [];
const carry = { x: 0, y: 0 };                  // how far the candle has been carried from its place, in design units
const turn = (x, y, deg) => { const a = deg * RAD, dx = x - C.x, dy = y - C.y; return [C.x + dx * Math.cos(a) - dy * Math.sin(a), C.y + dx * Math.sin(a) + dy * Math.cos(a)]; };
// how far a line can run from (x0, y0) along (c, n) on the table before it leaves the visitor's view
function roomAlong(x0, y0, c, n, deg = view.deg) {
  const [sx, sy] = turn(x0, y0, deg), a = deg * RAD, sc = c * Math.cos(a) - n * Math.sin(a), sn = c * Math.sin(a) + n * Math.cos(a), m = 12 * S;
  return Math.min(sc > 1e-6 ? (W - m - sx) / sc : sc < -1e-6 ? (m - sx) / sc : 1e6, sn > 1e-6 ? (floor - m - sy) / sn : sn < -1e-6 ? (m - sy) / sn : 1e6);
}
function layout() {
  W = innerWidth; H = innerHeight;
  shape = shapeOf(W, H); short = SHORT[shape] || null;
  document.documentElement.classList.remove('wide', 'tall', 'low');
  if (short || shape === 'low') document.documentElement.classList.add(shape);
  box = { x: 0, y: 0 };
  if (short) { box = svg.getBoundingClientRect(); W = box.width; H = box.height; }   // the table is what the dial leaves
  phone = shape === 'phone' || shape === 'tall';
  const D = short || (phone ? { w: 390, h: 844 } : { w: 1440, h: 900 });
  S = Math.min(W / D.w, H / D.h);
  ax = short ? clamp(W / (D.w * S), 1, 1.3) : 1; ay = short ? clamp(H / (D.h * S), 1, 1.3) : 1;
  ox = phone || short ? (W - D.w * S * ax) / 2 : Math.max(0, (W - D.w * S) * 0.3); oy = (H - D.h * S * ay) / 2;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  floor = short ? H : H - $('#dial').offsetHeight;
  C.x = W / 2; C.y = floor / 2;
  const far = Math.hypot(W, H);
  for (const r of [cloth, sunTint]) { r.setAttribute('x', C.x - far); r.setAttribute('y', C.y - far); r.setAttribute('width', far * 2); r.setAttribute('height', far * 2); }
  let lines = '';
  const Z = shape === 'wide' ? S * 0.5 : S, gap = (phone ? 104 : 132) * Z, w = Math.max(1.2, 2.2 * Z);
  for (let y = oy % gap + gap * 0.42 - Math.ceil((far - C.y) / gap + 1) * gap; y < C.y + far; y += gap) lines += `<rect y="${y}" width="${far * 2}" height="${w}"/><rect y="${y + w * 2.6}" width="${far * 2}" height="${w}"/><rect y="${y + w * 7}" width="${far * 2}" height="${w * 0.5}"/>`;
  // type is measured unturned and unstretched, so that a resized window is laid out exactly as a fresh one
  for (const n of [world, moonText, ...THINGS.flatMap((o) => [o.dayText, o.nightG])]) n?.removeAttribute('transform');
  weave.innerHTML = `<g fill="#d8432e" opacity=".5" transform="translate(${C.x - far} 0)">${lines}</g>`;
  for (const o of THINGS) {
    const k = kOf(o), type = (v) => (v ? Math.max(v * S, short ? MIN_TYPE : 0) : 0);
    Object.assign(o, { r: k.r * S, fs: type(k.fs), nfs: type(k.nfs), turned: o.set === 'breakfast' ? -OTHER : 0 });
    o.size = o.art.long ? k.len * S : o.r;
    o.gap = o.art.long ? 0 : o.r * 0.28 + Math.max(3, o.fs * (o.kind === 'crumb' ? 0.22 : 0.1));
    if (o.dayText) { o.dayText.setAttribute('font-size', o.fs); o.dayText.setAttribute('dy', o.fs * 0.35); o.dayLen = o.dayText.getComputedTextLength(); }
    if (o.root) o.root.setAttribute('r', o.r);
    if (o.nightG) {
      // the night line, in as many rows as this shape of table has room for
      o.nightG.textContent = '';
      const rows = o.night[short ? shape : phone ? 'p' : 'd'];
      o.texts = rows.map((s) => { const tx = el('text', { 'font-size': o.nfs }, o.nightG); tx.textContent = s; return tx; });
      o.lens = o.texts.map((tx) => tx.getComputedTextLength());
    }
  }
  // on a short screen the candle and the sun are held by a wider ring than is drawn, and the candle's lies uppermost
  candle.part('.reach').setAttribute('r', short ? Math.max(1.7, 24 / candle.r) : 1.7);
  candle.bbox = null;
  if (Boolean(short) !== (candle.g === gThings.lastChild)) gThings.insertBefore(candle.g, short ? null : byId.bread.g);
  orb.firstChild.setAttribute('r', short ? 2.2 : 0);
  helped = left = null;
  const mbase = bowl.fs * (phone ? 0.62 : 0.5);
  moonText.setAttribute('font-size', mbase);
  moon = { base: mbase, full: moonText.getComputedTextLength(), lean: phone ? -4 : 2 };
  settle();
  hint.setAttribute('font-size', (phone ? 17 : 19) * Math.max(S, 0.85) * (shape === 'wide' ? 0.9 : 1));
}
// the measure of a thing on this shape of table
const kOf = (o) => (short ? short.things[o.id] : phone ? o.p : shape === 'low' ? { ...o.d, ...LOW[o.id] } : o.d);
// where a thing stands on the table, seen from one chair (0 supper, 1 breakfast), on a short screen
function placeFrom(id, seat) {
  const k = short.things[id];
  if (!k.on) { const [x, y] = seat ? k.b : k.a; return [ox + x * S * ax, oy + y * S * ay]; }
  const own = byId[id].set === 'breakfast' ? 1 : 0, a = (seat - own) * OTHER * RAD, [x, y] = placeFrom(k.on, seat), [dx, dy] = k.o;
  return [x + (dx * Math.cos(a) - dy * Math.sin(a)) * S, y + (dx * Math.sin(a) + dy * Math.cos(a)) * S];
}
// set everything in its place. On a short screen that depends on the chair, so it is done again as the table turns.
function settle() {
  for (const o of THINGS) {
    let x, y;
    if (short) {
      const one = turn(...placeFrom(o.id, 0), 0), two = turn(...placeFrom(o.id, 1), -OTHER), e = view.deg / OTHER;
      x = lerp(one[0], two[0], e); y = lerp(one[1], two[1], e);
    } else {
      // breakfast things are placed as the other chair sees them, then turned back onto the table
      const k = kOf(o);
      [x, y] = o.set === 'breakfast' ? turn(ox + k.x * S, oy + k.y * S, -OTHER) : [ox + k.x * S, oy + k.y * S];
    }
    Object.assign(o, { hx: x, hy: y, x, y });
    o.g.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${o.turned}) scale(${o.size})`);
  }
  // things pass one another as they change places, so the lines are let go in the middle of the turn
  setOp(gShadows, short ? 1 - 0.9 * Math.sin(Math.PI * clamp(view.deg / OTHER)) : 1);
  // what stands on the table, as circles (a long thing is a row of them)
  solids.length = 0;
  for (const o of THINGS) {
    if (o.kind === 'crumb' || o.kind.startsWith('napkin')) continue;
    if (!o.bbox) { const shown = o.g.style.display; o.g.style.display = ''; o.bbox = o.g.getBBox(); o.g.style.display = shown; }   // a thing that is put away still has a size
    const b = o.bbox, w = b.width * o.size, h = b.height * o.size;
    const r = Math.min(w, h) / 2, count = Math.max(1, Math.ceil(Math.max(w, h) / Math.max(2 * r, 1))), span = Math.max(w, h) / 2 - r;
    for (let j = 0; j < count; j++) {
      const f = count > 1 ? j / (count - 1) * 2 - 1 : 0;
      const lx = (b.x + b.width / 2) * o.size + (w >= h ? f * span : 0), ly = (b.y + b.height / 2) * o.size + (w >= h ? 0 : f * span);
      const a = o.turned * RAD;
      solids.push({ o, x: o.x + lx * Math.cos(a) - ly * Math.sin(a), y: o.y + lx * Math.sin(a) + ly * Math.cos(a), r });
    }
  }
  const blocks = solids.filter((b) => ['always', 'supper', 'dessert'].includes(b.o.set));
  for (const o of THINGS) {
    if (!o.nightG) { o.tall = o.cast || 0.2; continue; }
    // the night line is shrunk until it fits between the thing and the edge of the table
    const { texts, lens } = o, rows = texts;
    const dist = Math.hypot(o.x - candle.hx, o.y - candle.hy), away = Math.atan2(o.y - candle.hy, o.x - candle.hx);
    o.npad = o.art.long ? o.r : o.r * 1.28 + Math.max(3, o.nfs * 0.1);
    const c = Math.cos(away), n = Math.sin(away);
    const room = Math.max(roomAlong(o.x + c * o.npad, o.y + n * o.npad, c, n, short ? view.deg : 0), 40);
    const rowY = (i, size) => (i - (rows.length - 1) / 2) * size * 1.04;
    // A block of rows is wider than its thing, so each row starts beyond whatever stands in its way.
    const inWay = rows.length > 1 ? blocks.filter((b) => b.o !== o).map((b) => ({ u: (b.x - o.x) * c + (b.y - o.y) * n, v: (b.y - o.y) * c - (b.x - o.x) * n, r: b.r })).sort((a, b) => a.u - b.u) : [];
    const indent = (i, size) => { let s0 = o.npad; for (const b of inWay) if (Math.abs(b.v - rowY(i, size)) < size * 0.43 + b.r && b.u + b.r > s0 - 2 && b.u - b.r < s0 + lens[i] * size / o.nfs * 0.4) s0 = b.u + b.r + size * 0.12; return s0 - o.npad; };
    let size = o.nfs, ins = rows.map(() => 0);
    for (let pass = 0; pass < 5; pass++) {
      ins = rows.map((_, i) => indent(i, size));
      const fit = Math.min(...rows.map((_, i) => (room - ins[i]) * 0.92 / (lens[i] * size / o.nfs)));
      if (fit >= 1) break;
      size *= Math.max(fit, 0.6);
    }
    texts.forEach((tx, i) => { tx.setAttribute('font-size', size); tx.setAttribute('x', ins[i]); tx.setAttribute('y', rowY(i, size)); tx.setAttribute('dy', size * 0.35); });
    o.nightLen = Math.max(...rows.map((_, i) => ins[i] + lens[i] * size / o.nfs));
    // the height that makes this thing's night line its written length at its hour, with the candle in its place
    o.tall = o.nightLen * flameHeight(o.at) / (dist + o.npad + o.nightLen);
  }
  place();
  const msize = moon.base * Math.min(1, (W - (short ? placeFrom('bowl', 0)[0] : bowl.x) - bowl.r * 1.5 - 16 * S) / moon.full);
  moonText.setAttribute('font-size', msize); moonText.setAttribute('dy', msize * 0.35);
  Object.assign(moon, { len: moon.full * msize / moon.base, x: bowl.x, y: bowl.y, r: bowl.r, pad: bowl.r * 1.28 + msize * 0.1 });
}
// put the candle where it has been carried to, keeping it on the part of the table that can be seen
function place() {
  const m = candle.r * 1.1;
  let wx = candle.hx + carry.x * S, wy = candle.hy + carry.y * S;
  if (carry.x || carry.y) {
    // the candle is a thing among things: it stops at their edges, and at the edge of what can be seen
    const t = tableHours();
    for (let pass = 0; pass < 4; pass++) {
      for (const b of solids) {
        if (b.o === candle || b.o.here(t) < 0.3) continue;
        const dx = wx - b.x, dy = wy - b.y, d = Math.hypot(dx, dy), least = b.r + candle.r * 1.02;
        if (d < least) { wx = b.x + (d > 0.01 ? dx / d : 1) * least; wy = b.y + (d > 0.01 ? dy / d : 0) * least; }
      }
      const [sx, sy] = turn(wx, wy, view.deg);
      [wx, wy] = turn(clamp(sx, m, W - m), clamp(sy, m + (short ? 0 : 44), floor - m), -view.deg);
    }
  }
  candle.x = wx; candle.y = wy;
  candle.g.setAttribute('transform', `translate(${candle.x} ${candle.y}) scale(${candle.size})`);
  focusRing.setAttribute('transform', `translate(${candle.x} ${candle.y}) scale(${candle.size})`);
}

// the shadow of a round thing under a near light: the thing, its larger far end, and the wedge between
function hullPath(x1, y1, r1, x2, y2, r2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d < 0.5) return '';
  const base = Math.atan2(y2 - y1, x2 - x1), a = Math.acos(clamp((r1 - r2) / d, -1, 1));
  const pt = (x, y, r, s) => `${x + r * Math.cos(base + s * a)} ${y + r * Math.sin(base + s * a)}`;
  return `M${pt(x1, y1, r1, 1)}L${pt(x2, y2, r2, 1)}A${r2} ${r2} 0 ${a > Math.PI / 2 ? 1 : 0} 0 ${pt(x2, y2, r2, -1)}L${pt(x1, y1, r1, -1)}A${r1} ${r1} 0 ${a < Math.PI / 2 ? 1 : 0} 0 ${pt(x1, y1, r1, 1)}Z`;
}

// ---------- the table answers the hour ----------
const setOp = (node, v) => { node.setAttribute('opacity', v); };
function dress(t, cd) {
  const n = afterNoon(t);
  // soup is served at five and eaten by seven
  setOp(P.soup, Math.min(smooth(16.9, 17, t), 1 - smooth(18.8, 19, t)));
  // it goes down in the bowl: the surface draws in, and what was floating beyond it has been eaten
  const level = lerp(0.7, 0.2, smooth(18.05, 18.95, t));
  P.level.setAttribute('r', level + 0.015); P.edge.setAttribute('r', level);
  // wine is poured before supper, drunk down, poured again at ten and finished by one
  const wine = n < 17.6 ? 0 : n < 17.8 ? (n - 17.6) / 0.2 : n < 21.9 ? lerp(1, 0.25, (n - 17.8) / 4.1) : n < 22 ? lerp(0.25, 1, (n - 21.9) / 0.1) : n < 25 ? lerp(1, 0, (n - 22) / 3) : 0;
  const poured = `scale(${0.45 + 0.55 * wine})`;
  P.wine.setAttribute('transform', poured); setOp(P.wine, wine > 0.01 ? 1 : 0);
  P.wineShade.parentNode.setAttribute('transform', poured); P.wineShade.parentNode.setAttribute('opacity', wine > 0.01 ? 1 : 0);
  // the loaf is cut for supper and is a heel by midnight
  const cut = t >= 9 && t < 17 ? 1.1 : lerp(1.02, -0.55, smooth(17, 24.5, n) ** 0.8);   // a new loaf comes while the table is laid for breakfast
  P.cut.setAttribute('width', cut + 1.1);
  P.face.setAttribute('cx', cut); P.face.setAttribute('ry', 0.86 * Math.sqrt(Math.max(1 - cut * cut, 0))); setOp(P.face, cut < 1 ? 1 : 0);
  setOp(P.slice, within(t, 17.1, 21.2, 0.1));
  // wax runs down the candle as it burns
  setOp(P.drips, smooth(0.12, 0.7, cd.burnt));
  P.wax.setAttribute('r', lerp(0.38, 0.47, cd.burnt));
  // the napkin is used
  const used = within(t, 18.15, 6.6, 0.08);
  setOp(P.n0, 1 - used); setOp(P.n1, used);
  // breakfast: the coffee goes down, the egg is opened and eaten, the toast goes
  const coffee = 1 - smooth(7.3, 10.2, t);
  P.coffee.setAttribute('transform', `scale(${0.5 + 0.5 * coffee})`); setOp(P.coffee, coffee > 0.04 ? 1 : 0);
  const egg = t < 7.7 ? 0 : t < 9.1 ? 1 : 2;
  P.egg.forEach((g, i) => setOp(g, i === egg ? 1 : 0));
  setOp(P.t1, 1 - smooth(9.3, 9.4, t)); setOp(P.t2, 1 - smooth(8.3, 8.4, t)); setOp(P.tc, smooth(8.3, 8.5, t));
  const used2 = smooth(8.9, 9, t);
  setOp(P.m0, 1 - used2); setOp(P.m1, used2);
}

// ---------- draw one moment ----------
// On a short screen the word of help goes to the nearest place to the sun or the candle that nothing stands on and no
// line crosses, and stays there while it can. With no such place near, it is left out.
let helped = null, left = null;   // left: a place it has just jumped away from
const helpSteps = [];
for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) helpSteps.push([x * 11, y * 9]);
helpSteps.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
function clearSpot(said, x0, y0, t, sun) {
  const fs = +hint.getAttribute('font-size'), w = fs * (said === 'drag the sun' ? 4.1 : 4.9), h = fs * 0.8, z = Math.max(S, 0.8);
  const round = solids.filter((b) => b.o.here(t) > 0.05).map((b) => [...turn(b.x, b.y, view.deg), b.r + 3]);
  for (const o of THINGS) if (o.kind.startsWith('napkin') && o.here(t) > 0.05) round.push([...turn(o.x, o.y, view.deg), o.r * 1.1]);
  round.push(sun);
  // each line as it lies on the screen: where it starts, its direction, how far it runs and half its height
  const laid = drawn.map((l) => { const a = (l.deg + view.deg) * RAD; return [...turn(l.o.x, l.o.y, view.deg), Math.cos(a), Math.sin(a), l.from - 5, l.to + 5, l.tall / 2 + 4]; });
  const free = (cx, cy) => {
    if (cx < w / 2 + 5 || cx > W - w / 2 - 5 || cy < h / 2 + 4 || cy > floor - h / 2 - 4) return false;
    for (const [bx, by, br] of round) if (Math.hypot(Math.max(Math.abs(bx - cx) - w / 2, 0), Math.max(Math.abs(by - cy) - h / 2, 0)) < br) return false;
    for (const [lx, ly, c, n, from, to, half] of laid) for (let i = 0; i <= 8; i++) for (let j = -1; j <= 1; j++) {
      const dx = cx + (i / 8 - 0.5) * w - lx, dy = cy + j * h / 2 - ly, u = dx * c + dy * n;
      if (u > from && u < to && Math.abs(dy * c - dx * n) < half) return false;
    }
    return true;
  };
  // It stays put while its place is free, until the sun has gone well beyond where it was when the place was taken.
  // A place it has jumped from is not taken again for a second, so it cannot flip back.
  if (!(helped && helped[0] === said && Math.hypot(helped[1] - x0, helped[2] - y0) < helped[3] && free(helped[1], helped[2]))) {
    const now = performance.now(), near = (p, x, y) => Math.hypot(p[1] - x, p[2] - y) < 20;
    const step = helpSteps.find(([dx, dy]) => { const x = x0 + dx * z, y = y0 + dy * z; return !(left && now < left[3] && near(left, x, y)) && free(x, y); });
    const next = step ? [said, x0 + step[0] * z, y0 + step[1] * z, Math.max(110, Math.hypot(...step) + 60) * z] : null;
    if (helped && !(next && near(helped, next[1], next[2]))) left = [said, helped[1], helped[2], now + 1000];
    helped = next;
  }
  return helped && [said, helped[1], helped[2] + fs * 0.35];
}
const drawn = [];                              // the lines to be seen at this moment
const note = (o, deg, from, to, tall, seen) => { if (short && seen > 0.06) drawn.push({ o, deg, from, to, tall, seen }); };
// On a table this low a line that has turned or stretched until it would run under the dial lets go, as the candle's
// lines do. On a short one the top edge counts too. Past its hour a line may still run off the end of the table.
function clear(o, deg, from, to, tall, bell) {
  const at = (view.deg + deg) * RAD, [sx, sy] = turn(o.x, o.y, view.deg);
  const half = tall / 2 * Math.abs(Math.cos(at)), ends = [sy + Math.sin(at) * from, sy + Math.sin(at) * to], end = sx + Math.cos(at) * to;
  const under = Math.max(...ends) + half - floor, over = short ? half - Math.min(...ends) : -1e6;
  const beside = short && bell ? Math.max(-end, end - W) + tall / 2 : -1e6;   // the bell's word is over before it is cut
  return 1 - smooth(-3, 0, Math.max(under, over, beside));
}
let flick = 0, chair = 0;
const tried = { sun: false, candle: false };
function render(t) {
  const day = dayAt(t), cd = candleAt(t);
  const ink = `rgb(${ramp(INK, t)})`, wobble = cd.on && !reduce.matches ? flick : 0;
  const cx = candle.x + wobble * 1.4 * S, cy = candle.y - wobble * S, alone = phone || short, carried = Math.hypot(carry.x, carry.y) > 3;
  world.setAttribute('transform', `rotate(${view.deg} ${C.x} ${C.y})`);
  weave.setAttribute('opacity', lerp(1, 0.62, view.deg / OTHER));
  dress(t, cd);
  drawn.length = 0;
  // how near each night line is to its written length (1 is true), and the nearest of them
  const nearness = (k) => 1 - clamp(Math.abs(Math.log(Math.max(k, 1e-3))) / Math.LN2);
  let best = 0, bestOf = null;
  if ((carried || alone) && cd.on > 0) for (const o of THINGS) if (o.nightG && o.here(t) > 0.5 && cd.h - o.tall > 0.004) { const v = nearness((Math.hypot(o.x - candle.x, o.y - candle.y) + o.npad) * o.tall / (cd.h - o.tall) / o.nightLen); if (v > best) { best = v; bestOf = o; } }
  for (const o of THINGS) {
    const here = o.here(t);
    o.g.style.display = here > 0.001 ? '' : 'none';
    setOp(o.g, here);
    const away = Math.atan2(o.y - candle.y, o.x - candle.x) / RAD, dist = Math.hypot(o.x - candle.x, o.y - candle.y);
    // which way the light comes from, for the lit side of each thing
    const toSun = 180 - day.deg, toCandle = away + 180;
    const light = (cd.on > 0.5 ? toCandle : toSun) - o.turned;
    for (const l of o.lits) l.setAttribute('transform', `rotate(${o === candle && cd.on > 0.5 ? 0 : light})`);
    if (o.shade) {
      const low = cd.on > 0.5 ? 0.5 : 1 - clamp(day.el / (55 * RAD));
      o.shade.setAttribute('opacity', day.up > 0.05 || cd.on > 0.5 ? 0.8 : 0);
      o.shade.setAttribute('transform', `translate(${(1.72 - 0.95 * low) * o.art.shade} 0)`);
    }
    if (!o.root && !o.dayText && !o.nightG && !o.hull) continue;
    // by the sun
    const far = clamp(1 - (day.len - 5) / 12);
    const solid = smooth(0.55, 1, here);   // a thing being put away loses its shadow first, so nothing shows through it
    const a = day.up * 0.88 * (0.35 + 0.65 * far) * solid, hug = clamp(day.len * 1.6);
    if (o.dayText) {
      o.dayText.setAttribute('fill', ink);
      // a line too crushed to read is left out, and so is one cast the wrong way that would leave the table
      const rel = day.len / (o.trueLen || 1);
      let shown = smooth(0.26, 0.42, rel) * (o.trueLen ? 1 - smooth(1.7, 2.6, rel) : 1);
      const c = Math.cos(day.deg * RAD), n = -Math.sin(day.deg * RAD);
      if (c < 0 && o.set !== 'breakfast') shown *= 1 - smooth(1, 1.08, day.len * o.dayLen / Math.max(roomAlong(o.x + c * (o.r + o.gap), o.y + n * (o.r + o.gap), c, n), 1));
      if (short || shape === 'low') shown *= clear(o, -day.deg, o.r + o.gap * hug, o.r + o.gap * hug + o.dayLen * rel, o.fs * 0.92, o.trueLen);
      o.dayText.setAttribute('opacity', a * shown);
      note(o, -day.deg, o.r + o.gap * hug, o.r + o.gap * hug + o.dayLen * rel, o.fs * 1.05, a * shown);
      o.dayText.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${-day.deg}) translate(${o.r + o.gap * hug} 0) scale(${Math.max(rel, 0.001)} 1)`);
    }
    // by the candle
    let reach = 0, na = 0, grow = 1;
    if (cd.on > 0 && o !== candle) {
      const gapH = cd.h - o.tall;
      grow = gapH > 0.004 ? cd.h / gapH : 250;
      reach = Math.min((dist + (o.npad ?? 0)) * (grow - 1), 1e5);
      na = cd.on * 0.9 * solid;
    }
    const nd = wobble ? Math.atan2(o.y - cy, o.x - cx) / RAD : away;
    if (o.nightG) {
      const k = reach / o.nightLen, c = Math.cos(nd * RAD), n = Math.sin(nd * RAD), near = nearness(k);
      const room = Math.max(roomAlong(o.x + c * o.npad, o.y + n * o.npad, c, n), 1);
      // In its place the candle shows only whole lines: one that has outgrown the table or its hour lets go,
      // and one still waiting for its hour is faint. Carried, it shows the line nearest its true length, alone.
      const whole = carried ? (o === bestOf ? smooth(0, 0.3, near) : 0)
        : smooth(0.26, 0.42, k) * (1 - smooth(1.04, 1.14, reach / room)) * (1 - smooth(1.3, 1.8, k)) * lerp(0.55, 1, smooth(0.6, 0.97, k))
          * (alone && best > 0 ? lerp(1, smooth(0.55, 0.9, near / best), smooth(0.35, 0.8, best)) : 1);   // where the blocks overlap (on phones and short screens), so the nearest to true is shown alone
      const held = !carried && (short || shape === 'low') ? clear(o, nd, o.npad, o.npad + reach, o.texts.length * +o.texts[0].getAttribute('font-size') * 1.04) : 1;
      setOp(o.nightG, na * whole * held);
      note(o, nd, o.npad, o.npad + reach, o.texts.length * +o.texts[0].getAttribute('font-size') * 1.04, na * whole * held);
      o.nightG.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${nd}) translate(${o.npad} 0) scale(${Math.max(Math.min(k, 60), 0.001)} 1)`);
    }
    if (o.hull) {
      const g = Math.min(grow, 40);
      setOp(o.hull, na * 0.5);
      o.hull.setAttribute('d', na > 0 ? hullPath(o.x, o.y, o.r, cx + (o.x - cx) * g, cy + (o.y - cy) * g, o.r * g) : '');
    }
    if (o.root) {
      // the solid foot of the shadow, where it leaves the thing
      const byDay = a > 0.01, off = byDay ? o.r * 0.28 * hug : Math.min(o.r * 0.28, reach);
      const dir = (byDay ? -day.deg : nd) * RAD;
      o.root.setAttribute('cx', o.x + Math.cos(dir) * off); o.root.setAttribute('cy', o.y + Math.sin(dir) * off);
      o.root.setAttribute('fill', byDay ? ink : DARK);
      o.root.setAttribute('opacity', byDay ? a : o.hull ? 0 : na);
    }
  }
  // All evening the moon has been setting one word beside the empty bowl. The candle outshines it:
  // it is a crushed mark at first, longer as the flame sinks, and whole when the candle goes out.
  const n = afterNoon(t), grown = n >= LIT ? smooth(LIT + 0.3, OUT, n) : 0;
  const moonUp = n < LIT ? 0 : n < OUT ? lerp(0.15, 0.8, grown) * smooth(LIT + 0.3, LIT + 0.8, n) : Math.min(lerp(0.8, 1, smooth(OUT, OUT + 0.5, n)), 1 - smooth(29.9, 30.6, n));
  const md = lerp(moon.lean, moon.lean - (short ? 7 : 14), clamp((n - OUT) / (30.6 - OUT)));
  moonText.setAttribute('transform', `translate(${moon.x} ${moon.y}) rotate(${md}) translate(${moon.pad} 0) scale(${lerp(0.2, 1, grown ** 1.3)} 1)`);
  const moonLen = moon.len * lerp(0.2, 1, grown ** 1.3), moonTall = bowl.fs * 0.6;
  let outshone = 0;                              // on a short screen a candle line that crosses the moon's word puts it out
  for (const l of drawn) for (let i = 0; i <= 8; i++) {
    const u = moon.pad + moonLen * i / 8, x = moon.x + u * Math.cos(md * RAD) - l.o.x, y = moon.y + u * Math.sin(md * RAD) - l.o.y, c = Math.cos(l.deg * RAD), n = Math.sin(l.deg * RAD);
    if (x * c + y * n > l.from && x * c + y * n < l.to && Math.abs(y * c - x * n) < (l.tall + moonTall * 0.7) / 2) outshone = Math.max(outshone, l.seen);
  }
  const moonSeen = moonUp * 0.42 * bowl.here(t) * (1 - outshone);
  gMoon.setAttribute('opacity', moonSeen);
  note(bowl, md, moon.pad, moon.pad + moonLen, moonTall, moonSeen);

  // the light itself
  const R1 = (shape === 'wide' ? 570 : shape === 'tall' ? 320 : phone ? 330 : 700) * S * (0.52 + 0.48 * cd.h) * cd.on * (1 + wobble * 0.01);
  const R2 = R1 * 1.5, R3 = R1 * 2.05, far = Math.hypot(W, H);
  const circle = (r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const sunCol = ramp(TINT, t), dark = Math.max(1 - smooth(6.3, 7.05, t), smooth(18.95, 19.7, t));
  sunTint.setAttribute('fill', `rgb(${sunCol})`);
  sunMatrix.setAttribute('values', `${sunCol[0] / 255} 0 0 0 0 0 ${sunCol[1] / 255} 0 0 0 0 0 ${sunCol[2] / 255} 0 0 0 0 0 1 0`);
  tint.setAttribute('fill', NIGHT); tint.setAttribute('opacity', dark);
  tint.setAttribute('d', `M${C.x - far} ${C.y - far}h${far * 2}v${far * 2}h${-far * 2}Z${R3 > 1 ? circle(R3) : ''}`);
  ring2.setAttribute('d', R3 > 1 ? circle(R3) + circle(R2) : '');
  ring.setAttribute('d', R2 > 1 ? circle(R2) + circle(R1) : '');
  pool.setAttribute('cx', cx); pool.setAttribute('cy', cy); pool.setAttribute('r', Math.max(R1, 0));
  flame.setAttribute('transform', `translate(${candle.x} ${candle.y}) scale(${candle.r * 0.2 * cd.on * (1 + wobble * 0.08)})`);
  flame.setAttribute('opacity', cd.on > 0 ? 1 : 0);

  // the sun, at the edge the light comes from
  const R0 = short ? 20 * clamp(S, 0.95, 1.4) : (phone ? 21 : 26) * Math.max(S, 0.8), at = (180 - sunDeg(t) + view.deg) * RAD, ux = Math.cos(at), uy = Math.sin(at);
  const e = short ? R0 * 0.4 : 0, top = short ? e : 50, reachEdge = Math.min(ux > 1e-6 ? (W - e - C.x) / ux : ux < -1e-6 ? (e - C.x) / ux : 1e6, uy > 1e-6 ? (floor - e - C.y) / uy : uy < -1e-6 ? (top - C.y) / uy : 1e6);
  const sx = C.x + ux * reachEdge, sy = C.y + uy * reachEdge, upNow = day.up;
  orb.setAttribute('transform', `translate(${sx} ${sy}) scale(${R0})`);
  setOp(orb, upNow); orb.style.display = upNow > 0.02 ? '' : 'none';
  orb.style.setProperty('--sun', t > 17.3 ? '#ff8a2e' : t < 7.8 ? '#ff9d6a' : '#ffd23e');
  // one word of help, until the light has been moved
  let said = '', hx = 0, hy = 0, anchor = 'middle';
  if (short) {
    const [kx, ky] = turn(candle.x, candle.y, view.deg), sun = !tried.sun && upNow > 0.6;
    if (sun || (!tried.candle && cd.on > 0.9)) {
      const spot = clearSpot(sun ? 'drag the sun' : 'carry the candle', sun ? sx : kx, sun ? sy : ky, t, upNow > 0.02 ? [sx, sy, R0 * 1.15] : [0, 0, -99]);
      if (spot) [said, hx, hy] = spot;
    }
  }
  else if (!tried.sun && upNow > 0.6) {
    // by the sun, in whichever place is furthest from the things on the table
    const side = Math.abs(sx - C.x) > W / 2 - R0, into = sx < C.x ? 'start' : 'end', edge = sx < C.x ? 8 : W - 8, wide = R0 * 3.4;
    const spots = side ? [[edge, sy - R0 * 2.1, into], [edge, sy + R0 * 2.7, into], [sx + (sx < C.x ? 1.7 : -1.7) * R0, sy + R0 * 0.3, into]]
      : [[sx + R0 * 1.5, sy + (sy < C.y ? 1 : -0.35) * R0, 'start'], [sx - R0 * 1.5, sy + (sy < C.y ? 1 : -0.35) * R0, 'end']];
    const laid = THINGS.filter((o) => o.here(t) > 0.5).map((o) => [...turn(o.x, o.y, view.deg), o.r]);
    const clear = ([x, y, a]) => Math.min(...laid.map(([tx, ty, r]) => Math.hypot(tx - x - (a === 'start' ? wide / 2 : -wide / 2), (ty - y) * 1.6) - r));
    said = 'drag the sun'; [hx, hy, anchor] = spots.reduce((a, b) => (clear(b) > clear(a) ? b : a));
  }
  else if (!tried.candle && cd.on > 0.9) {
    const [kx, ky] = turn(candle.x, candle.y, view.deg);
    said = 'carry the candle'; hx = kx - candle.r * 0.9; hy = ky + candle.r * 1.9 + R0 * 0.5; anchor = hx < W / 2 ? 'start' : 'end';
  }
  if (hint.textContent !== said) hint.textContent = said;
  hint.setAttribute('x', clamp(hx, 8, W - 8)); hint.setAttribute('y', clamp(hy, short ? 0 : 64, floor - (short ? 0 : 10))); hint.setAttribute('text-anchor', anchor);
}

// ---------- the hour ----------
const sunInput = $('#sun'), nowBtn = $('#now'), clockEl = $('#clock'), mottoEl = $('#motto'), chairBtn = $('#chair');
const realHours = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
let offset = 0;                      // table time minus the visitor's clock, in hours
const query = new URLSearchParams(location.search), asked = query.get('t');
if (asked) { const [h, m] = asked.split(':').map(Number); if (h >= 0 && h < 24) offset = h + (m || 0) / 60 - realHours(); }
const tableHours = () => wrap(realHours() + offset);
const stripMinutes = (t) => { const m = Math.round(t * 60); return m < 240 ? m + 1440 : m; };

function clockText(t) {
  const m = Math.round(t * 60) % 1440, h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`;
}
function mottoText(t) {
  const n = afterNoon(t), across = ' It reads from the other chair.';
  if (n >= LIT && n < OUT) return n < 20.2 ? 'The candle is lit.' : n < 24.6 ? 'By candle. The lines take turns.' : 'The candle is low.';
  if (t >= SUNSET && n < LIT) return 'Between lights.';
  if (t < SUNRISE - 0.5) return 'By the moon. Sunrise at seven.';
  if (t < SUNRISE) return 'First light.';
  if (t < 10.5) return chair ? (t < 7.6 ? 'Breakfast is laid.' : t < 8.5 ? 'Breakfast.' : 'Breakfast, going cold.') : `Morning.${across}`;
  if (t >= 18.4) return 'Last light.';
  if (t >= 17.6) return chair ? `Supper.${across}` : 'Supper.';
  const left = Math.round((TRUE_AT - t) * 60), h = Math.floor(left / 60), m = left % 60;
  const wait = `Supper in ${h ? `${h} h ` : ''}${m} min.`;
  return t < 14.5 ? `Dinner’s light. It says very little. ${wait}` : t < 16.75 ? `Lengthening. ${wait}` : `Long enough to make out. ${wait}`;
}

const STRIP = [[4, '#0a0d2c'], [6.4, '#0a0d2c'], [7, '#f08a7a'], [8, '#ffd66b'], [13, '#fff3b0'], [17, '#ffd66b'], [18, '#ff9a3d'], [19, '#e0507a'], [19.25, '#5560b0'], [19.6, '#3a4288'], [25, '#3a4288'], [25.2, '#0a0d2c'], [28, '#0a0d2c']];
document.documentElement.style.setProperty('--strip', `linear-gradient(90deg, ${STRIP.map(([h, c]) => `${c} ${((h - 4) / 24 * 100).toFixed(2)}%`).join(', ')})`);

let lastMotto = '', dragging = false, grab = null;
function show() {
  if (!moon) return;   // not laid out yet
  const t = tableHours();
  render(t);
  if (document.activeElement !== sunInput || !dragging) sunInput.value = stripMinutes(t);
  const c = clockText(t), m = mottoText(t);
  if (clockEl.textContent !== c) clockEl.textContent = c;
  if (m !== lastMotto) { mottoEl.textContent = m; lastMotto = m; }
  sunInput.setAttribute('aria-valuetext', `${c}. ${m}`);
  const cd = candleAt(t), dark = t < SUNRISE - 0.4 || t >= SUNSET + 0.25;
  // a candle that has gone out, or been left somewhere by day, is set back in its place
  if ((carry.x || carry.y) && !cd.on && !goingHome && grab?.kind !== 'candle') { if (reduce.matches) { carry.x = carry.y = 0; place(); render(t); } else setBack(); }
  const root = document.documentElement.style;
  root.setProperty('--ink', dark ? '#f3e9c8' : '#1c2468');
  root.setProperty('--paper', dark ? '#141a45' : '#f6f3ea');
  root.setProperty('--orb', cd.on ? '#ffb53a' : dark ? '#c9d0f2' : t > 17.3 ? '#ff8a2e' : '#ffd23e');
  chairBtn.classList.toggle('call', chair ? t >= 15.5 && t < SUNSET : t >= SUNRISE + 0.2 && t < 10.5);
  const away = Math.abs(offset) > 1 / 60;
  nowBtn.hidden = !away;
  if (away) nowBtn.textContent = `back to ${clockText(realHours())}`;
}

sunInput.addEventListener('input', () => { setPlaying(false); offset = sunInput.value / 60 - realHours(); show(); });
sunInput.addEventListener('pointerdown', () => { dragging = true; });
addEventListener('pointerup', () => { dragging = false; });
const nudge = (minutes) => { setPlaying(false); offset += minutes / 60; show(); };
const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', (e) => {
  const sheet = $('#plain');
  if (e.key === 'Escape') { if (sheet.open) { sheet.open = false; sheet.querySelector('summary').focus(); } return; }
  if (sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest?.('.candle')) {
    // carrying the candle by keyboard
    const by = candleAt(tableHours()).on ? ARROWS[e.key] : null;   // only a lit candle is carried
    if (by) { e.preventDefault(); carryBy(by[0] * (e.shiftKey ? 4 : 16), by[1] * (e.shiftKey ? 4 : 16)); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setBack(); return; }
  }
  const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
  if (step) { e.preventDefault(); nudge(e.shiftKey ? Math.sign(step) : step); }
  else if (e.key === 'Home' || e.key === 'n') { e.preventDefault(); goNow(); }
  else if ((e.key === ' ' || e.key === 'p') && !e.target.closest?.('button, summary, input, [role="button"]')) { e.preventDefault(); cancelAnimationFrame(sweep); setPlaying(!playing); }
  else if (e.key === 'c' && !e.target.closest?.('button, summary, input')) sit(1 - chair);
});

// ---------- moving the light ----------
// The sun is dragged round the edge of the table, the candle is carried across it,
// and pulling sideways anywhere else on the cloth turns the day.
function carryBy(dx, dy) {   // in screen pixels of the design
  const a = -view.deg * RAD;
  carry.x += dx * Math.cos(a) - dy * Math.sin(a); carry.y += dx * Math.sin(a) + dy * Math.cos(a);
  tried.candle = true; place(); keepCarry(); show();
}
// remember only where the candle really is, so that it cannot be carried out of sight
function keepCarry() { carry.x = (candle.x - candle.hx) / S; carry.y = (candle.y - candle.hy) / S; }
let homing = 0, goingHome = false;
function setBack() {
  cancelAnimationFrame(homing);
  if (reduce.matches) { carry.x = carry.y = 0; place(); show(); return; }
  goingHome = true;
  const from = { ...carry }, start = performance.now();
  const step = (now) => { const k = clamp((now - start) / 500), e = 1 - k * k * (3 - 2 * k); carry.x = from.x * e; carry.y = from.y * e; if (k >= 1) goingHome = false; place(); show(); if (k < 1) homing = requestAnimationFrame(step); };
  homing = requestAnimationFrame(step);
}
svg.addEventListener('pointerdown', (e) => {
  let on = e.target.closest?.('#orb, .candle');
  if (on && on !== orb && !candleAt(tableHours()).on) on = null;   // only a lit candle is carried
  cancelAnimationFrame(sweep); if (on && on !== orb) { cancelAnimationFrame(homing); goingHome = false; }
  if (!on || on === orb) setPlaying(false);   // taking hold of the day stops it; carrying the candle does not
  if (on === orb) { grab = { kind: 'sun' }; tried.sun = true; }
  else if (on) { const [wx, wy] = turn(e.clientX - box.x, e.clientY - box.y, -view.deg); grab = { kind: 'candle', dx: candle.x - wx, dy: candle.y - wy, sx: e.clientX, sy: e.clientY, moved: false }; }
  else grab = { kind: 'pull', x: e.clientX, offset };
  svg.setPointerCapture(e.pointerId);
  svg.classList.toggle('holding', grab.kind !== 'pull');
});
svg.addEventListener('pointermove', (e) => {
  if (!grab) return;
  if (grab.kind === 'pull') offset = grab.offset + (e.clientX - grab.x) / Math.max(W, 600) * 9;
  else if (grab.kind === 'sun') {
    // the sun is wherever on the edge the pointer points; the hour follows
    const at = Math.atan2(e.clientY - box.y - C.y, e.clientX - box.x - C.x) / RAD;
    offset = hourOfDeg(180 + view.deg - at) - realHours();
  } else {
    if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 5) grab.moved = true;
    if (!grab.moved) return;
    const [wx, wy] = turn(e.clientX - box.x, e.clientY - box.y, -view.deg);
    carry.x = (wx + grab.dx - candle.hx) / S; carry.y = (wy + grab.dy - candle.hy) / S;
    if (Math.hypot(carry.x, carry.y) > 6) tried.candle = true;
    place(); keepCarry();
  }
  show();
});
const drop = () => {
  // a tap on a candle that has been carried sends it back to its place
  if (grab?.kind === 'candle' && !grab.moved && (carry.x || carry.y)) setBack();
  grab = null; svg.classList.remove('holding');
};
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
const ringed = () => { focusRing.style.display = candle.g.matches(':focus-visible') ? '' : 'none'; };
candle.g.addEventListener('focus', ringed); candle.g.addEventListener('blur', ringed); ringed();

let sweep = 0;
function goNow() {
  cancelAnimationFrame(sweep); setPlaying(false);
  if (reduce.matches) { offset = 0; show(); return; }
  // go back the short way round the clock
  const from = ((offset + 12) % 24 + 24) % 24 - 12, start = performance.now();
  const step = (now) => { const k = clamp((now - start) / 900); offset = from * (1 - k * k * (3 - 2 * k)); show(); if (k < 1) sweep = requestAnimationFrame(step); };
  sweep = requestAnimationFrame(step);
}
nowBtn.addEventListener('click', () => { sunInput.focus(); goNow(); });
// while the sheet is open nothing behind it can be reached
$('#plain').addEventListener('toggle', (e) => { for (const n of [svg, $('#dial'), chairBtn, $('#back')]) n.inert = e.target.open; document.body.classList.toggle('reading', e.target.open); });

// ---------- the other chair ----------
// The morning shadows fall the other way, so they are read from across the table.
// Changing chairs turns the table under the visitor until the morning lines lie level.
let turning = 0, turnBusy = false;
function sit(n, at = performance.now()) {
  chair = n;
  chairBtn.setAttribute('aria-pressed', String(Boolean(n)));
  cancelAnimationFrame(turning);
  const to = n ? OTHER : 0, from = view.deg;
  const land = () => { view.deg = to; turnBusy = false; if (short) settle(); else place(); keepCarry(); show(); };
  turnBusy = true;
  if (at === 0) { land(); return; }
  if (reduce.matches) {   // no turning: the table fades out and comes back from the other side
    svg.style.opacity = 0;
    setTimeout(() => { land(); svg.style.opacity = 1; }, 180);
    return;
  }
  const step = (now) => {
    const k = clamp((now - at) / 1300), e = k * k * (3 - 2 * k);
    view.deg = lerp(from, to, e); if (short) settle(); else place(); show();
    if (k < 1) turning = requestAnimationFrame(step); else land();
  };
  turning = requestAnimationFrame(step);
}
chairBtn.addEventListener('click', () => sit(1 - chair));

// ---------- the day runs by itself ----------
// Table hours per second, by the hour: quick through the wordless middle of the day and the small hours,
// and slowing wherever there is something to read (most of all at six) so that it can be read.
const DWELL = [[18, 0.45, 0.03], [8, 0.3, 0.1], [20.5, 0.2, 0.05], [21, 0.2, 0.05], [22, 0.2, 0.05], [23, 0.2, 0.05], [24, 0.2, 0.05], [25, 0.2, 0.05], [12.5, 0.6, 0.35]];
function pace(t) {
  const n = afterNoon(t);
  let v = 0.75 + 0.95 * smooth(9.3, 10.3, t) * (1 - smooth(14.3, 15.3, t)) + 1.1 * smooth(13.1, 13.6, t) * (1 - smooth(14.5, 15.3, t)) + 1.45 * smooth(25.3, 25.9, n) * (1 - smooth(29.7, 30.4, n));
  for (const [at, wide, least] of DWELL) { const d = Math.abs(((t - at + 36) % 24) - 12); if (d < wide) v *= lerp(least, 1, smooth(0, 1, d / wide)); }
  return v;
}
const morning = (t) => (t >= 6.9 && t < 9.9 ? 1 : 0);
let shownTo = 0;
const playBtn = $('#play'), live = mottoEl;
let playing = false, lastFrame = 0;
function setPlaying(on) {
  playing = on; lastFrame = 0;
  playBtn.textContent = on ? 'pause' : 'play';
  playBtn.setAttribute('aria-label', on ? 'Pause the day' : 'Let the day run');
  playBtn.classList.toggle('on', on);
  live.setAttribute('aria-live', on ? 'off' : 'polite');   // a running clock is not read out
}
playBtn.addEventListener('click', () => { cancelAnimationFrame(sweep); setPlaying(!playing); });

// ---------- start ----------
$('#plain').open = false;
chairBtn.hidden = false;
await document.fonts.load('40px "League Gothic"', 'sūpan').catch(() => {});
layout();
// Unless an hour was asked for, the day starts in mid-afternoon and runs, so that supper comes within seconds.
// With reduced motion it waits at six instead. ?play=0 keeps the visitor's own hour, still, as before.
{ const want = query.get('play');
  if (!asked && want !== '0') offset = (reduce.matches && want !== '1' ? TRUE_AT : 15 + 2 / 3) - realHours();
  playBtn.hidden = false;
  setPlaying(want ? want === '1' : !asked && !reduce.matches); }
// in the morning the visitor is shown to the breakfast chair
{ const seat = query.get('chair'); shownTo = morning(tableHours()); if (seat ? seat === 'other' : shownTo) sit(1, 0); }
show();
let resizeTimer = 0;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { layout(); show(); }, 60); });
setInterval(() => { if (!grab && !dragging && !playing) show(); }, reduce.matches ? 20000 : 1000);
// the flame trembles
let nextFlick = 0;
function tremble(now) {
  if (!reduce.matches && candleAt(tableHours()).on && now > nextFlick && grab?.kind !== 'candle') { flick = Math.random() * 2 - 1; nextFlick = now + 90 + Math.random() * 160; if (!playing) show(); }
  if (playing && !document.hidden) {   // a hidden tab stops the clock, and a long gap is not made up
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
    lastFrame = now;
    if (dt) { offset += pace(tableHours()) * (turnBusy ? 0.35 : 1) * dt; show(); }   // the day waits a little while the table turns
    // as the day runs, the visitor is shown round to whichever chair can read it
    const seat = morning(tableHours());
    if (seat !== shownTo) { shownTo = seat; if (chair !== seat) sit(seat); }
  } else lastFrame = 0;
  requestAnimationFrame(tremble);
}
requestAnimationFrame(tremble);
