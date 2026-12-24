import { WOOL, tint, linen, sprite, reseed, rnd } from './thread.js?v=037b1c7f';
import * as P from './pictures.js?v=037b1c7f';
import { inscribe, measure, wrap } from './letters.js?v=037b1c7f';
import { Water, Boat } from './water.js?v=037b1c7f';
import { Letter, makeWord, setDensity, wordWidth, needle, spell } from './crew.js?v=037b1c7f';
import { story } from './story.js?v=037b1c7f';
import { sound } from './sound.js?v=037b1c7f';

const LEN = 3600, HAUL = 152; // the width of the sea, and how far off the beach the boat grounds
const $ = (id) => document.getElementById(id);
const view = $('view'), g = view.getContext('2d', { alpha: false });
const seaBtn = $('sea'), live = $('live');
const stillness = matchMedia('(prefers-reduced-motion: reduce)');
let still = stillness.matches;

/* ---------- the loom: sizes and sewn pictures ---------- */
export const peek = () => ({ boat, cam, S, W, H, seaY, top, foot, dir, leg, sailing, crew: spell(crew), modes: crew.map((l) => l.mode).join(), hold: hold.length, text: titulus.text, scene: document.body.dataset.scene });
let W, H, S, K, mast, top, foot, seaY, depth, vis, linenPat, pics = {}, dpr;
function measureUp() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  top = Math.round(Math.max(46, Math.min(64, H * 0.075))); foot = Math.round(Math.max(34, Math.min(56, H * 0.062)));
  const strip = H - top - foot;
  S = Math.min(W / 520, strip / 372, 2.1);
  seaY = Math.round(top + strip * (H > W ? 0.55 : 0.63)); depth = (H - foot - seaY) / S + 70 + (H < 700 ? 190 : 60); vis = W / S; K = S * dpr;
  mast = Math.max(140, Math.min(250, (seaY - top) / S - (H > W ? 96 : H < 500 ? 84 : 74)));
  document.documentElement.style.setProperty('--top', `${top}px`); document.documentElement.style.setProperty('--foot', `${foot}px`);
  setDensity(K); pics = {};
  resolve();
  plain = [...document.querySelectorAll('nav > *')].map((e) => e.getBoundingClientRect()).map((r) => (r.left < W / 2 ? [0, r.right + 8] : [r.left - 8, W - r.left + 8]));
  glyphs.clear(); titulus.reset();
  dirty = true;
}
// The canvas may be coarser than the screen on a machine that cannot keep up. What is sewn stays as it is.
let fine = 1, res = 1;
function resolve() {
  res = Math.max(0.6, dpr * fine); view.width = Math.round(W * res); view.height = Math.round(H * res);
  linenPat = g.createPattern(linen(220, res), 'repeat');
}
let pace = 0, paced = 0;
function keepUp(dt) {
  if (dt > 0.2 || fine < 0.5) return;
  pace += dt; paced++; const mean = pace / paced;
  if (paced < (mean > 0.05 ? 12 : 50)) return;
  pace = paced = 0;
  if (mean > 0.025 && res > 0.6) { fine *= mean > 0.05 ? 0.5 : 0.72; resolve(); }
}
const make = {
  sea: () => sprite(960, depth, 0, 8, K, (c) => P.sea(c, 960, depth), false),
  boat: () => sprite(340, 150, 170, 95, K, P.boat),
  sail: () => sprite(260, mast + 40, 130, mast + 16, K, (c) => P.sail(c, mast)),
  man: () => sprite(150, 190, 90, 135, K, P.steersman),
  hut: () => shore(P.hutShore), tower: () => shore(P.towerShore), hall: () => shore(P.hallShore),
  whale: () => sprite(420, 150, 220, 64, K, P.whale), comet: () => sprite(160, 90, 125, 45, K, P.comet), star: () => sprite(26, 26, 13, 13, K, P.star),
  gullUp: () => sprite(70, 80, 32, 44, K, (c) => P.gull(c, true)), gullDown: () => sprite(70, 80, 32, 44, K, (c) => P.gull(c, false)),
  fish: () => sprite(84, 40, 46, 20, K, (c) => P.fish(c)), fish2: () => sprite(84, 40, 46, 20, K, (c) => P.fish(c, WOOL.sage, WOOL.red)), fish3: () => sprite(84, 40, 46, 20, K, (c) => P.fish(c, WOOL.gold, WOOL.blue)),
  loaf: () => sprite(64, 40, 32, 22, K, P.loaf), cask: () => sprite(60, 50, 30, 25, K, P.cask), cheese: () => sprite(64, 40, 32, 22, K, P.cheese), onion: () => sprite(50, 56, 25, 34, K, P.onion),
  bowl: () => sprite(60, 60, 30, 42, K, P.bowl), candle: () => sprite(36, 80, 18, 68, K, P.candle), table: () => sprite(360, 110, 180, 80, K, P.table),
  norman: () => sprite(110, 170, 45, 130, K, (c) => { reseed(9); P.person(c, 0, 0, { tunic: WOOL.blue, hose: WOOL.gold, hair: WOOL.ink, arms: [{ d: 'M-6,-76Q-18,-64 -6,-56' }, { d: 'M8,-76Q20,-72 32,-80', point: true }] }); }),
  cook: () => sprite(110, 170, 45, 130, K, (c) => { reseed(12); P.person(c, 0, 0, { tunic: WOOL.sage, hose: WOOL.red, hair: WOOL.red, arms: [{ d: 'M-6,-76Q-20,-70 -26,-84' }, { d: 'M8,-76Q16,-62 6,-55' }] }); }),
  edge: () => sprite(720, top / S, 0, 0, K, (c) => P.border(c, top / S, false)),
  hem: () => sprite(720, foot / S, 0, 0, K, (c) => P.border(c, foot / S, true)),
};
const shore = (f) => sprite(1240, depth + 200, 210, 200, K, (c) => f(c, 1030, depth));
const pic = (n) => (pics[n] ??= make[n]());

/* ---------- the inscription ---------- */
const glyphs = new Map();
const titulus = {
  text: '', shown: 0, lines: [], size: 20, need: null,
  reset() { this.lay(); this.shown = 1e9; },
  say(text, quiet) {
    if (text === this.text) return;
    this.text = text; this.shown = still ? 1e9 : 0; this.lay(); dirty = true;
    if (!quiet) live.textContent = text.replaceAll('_', '');
  },
  lay() {
    if (!W) return;
    const room = seaY - top - mast * S - 12, wide = W - (W < 700 ? 34 : 120);
    let z = Math.min(46, Math.max(15, W / 13.5, H > W ? 0 : 20));
    for (; z > 11; z -= 0.5) { this.lines = wrap(this.text, z, wide); if (this.lines.length * z * 1.62 <= room - 10 && this.lines.every((l) => measure(l, z) <= wide)) break; }
    for (let n = this.lines.length, w = wide; n > 1 && w > wide * 0.4;) { w -= 6; const l = wrap(this.text, z, w); if (l.length > n || l.some((o) => measure(o, z) > w)) break; this.lines = l; } // no widows
    this.size = z; this.total = this.lines.reduce((n, l) => n + l.length, 0);
    this.room = room;
  },
  draw(dt) {
    if (!this.text) return;
    const { size: z } = this, sew = this.shown < this.total;
    if (sew) { const a = Math.floor(this.shown); this.shown += dt * 34; if (Math.floor(this.shown) > a && a % 2) sound.stitch(); dirty = true; }
    let n = 0, y = top + z * 1.62 + Math.max(0, Math.min(34, (this.room - this.lines.length * z * 1.62) / 2.4)) + (H > W ? 2 : 6 - z * 0.2), gold = false;
    for (const line of this.lines) {
      let x = (W - measure(line.replaceAll('_', ''), z)) / 2;
      for (const ch of line) {
        if (ch === '_') { gold = !gold; n++; continue; }
        const w = measure(ch, z) + 4.6 * z / 20;
        if (n < this.shown && ch !== ' ') glyph(ch, dusk > 0.45 ? (gold ? 'gold' : 'bone') : gold ? 'red' : 'ink', z).at(g, x, y);
        else if (n - this.shown < 1 && n >= this.shown && !still) needle(g, x + 2, y - z * 0.4, gold ? 'red' : 'ink');
        x += w; n++;
      }
      y += z * 1.62;
    }
  },
};
function glyph(ch, wool, z) {
  const key = ch + wool + z;
  if (!glyphs.has(key)) glyphs.set(key, sprite(z * 1.6, z * 2, z * 0.25, z * 1.5, dpr, (c) => { reseed(ch.charCodeAt(0)); inscribe(c, ch, 0, 0, z, () => WOOL[wool]); }));
  return glyphs.get(key);
}

/* ---------- what is where ---------- */
const water = new Water(LEN), boat = new Boat();
let pushed = false;
let dir = 1, leg = 0, sailing = false, cam = 0, camTo = null, now = 0, dirty = true, dusk = 0, duskTo = 0, seaNote = '';
let crew = [], left = 'hut', right = 'hut';
let folk = []; // words on land: { ls, x, y, q, right }
let flot = []; // things in the water
let trip = { lost: 0, gull: 0, stray: 0 };
let hold = []; // what the boat has caught
let trace = [[], [], []]; // where the boat has been, one thread for each crossing
let billow = 0, rise = 0, riseTo = 0; // rise: the scene moves up to make room under the table
let gull = null, whale = null, comet = null, supper = null, sparks = [];
const cx = () => camTo ?? (leg === 0 && !pushed ? 62 : null) ?? boat.x - dir * vis * 0.05;
const groundY = (x) => { const d = Math.min(x, LEN - x) * -1; return d > 85 ? 0 : d > -40 ? 6 + (85 - d) * 0.16 : 26; };
const seated = (dirn) => (dirn > 0 ? [-84, 106] : [-106, 84]);

function slots() {
  const [a, b] = seated(dir), all = crew.filter((l) => l.mode !== 'sea' && !l.gone && l.mode !== 'beak'), w = all.reduce((n, l) => n + l.w, 0);
  const q = Math.min(0.86, (b - a) / w);
  let x = (a + b) / 2 - (w * q) / 2;
  const m = new Map();
  for (const l of all) { m.set(l, x + (l.w * q) / 2); x += l.w * q; }
  return { m, q };
}

/* ---------- time: things wait for a while, or for the visitor ---------- */
let waits = [];
const beat = (ms) => new Promise((ok) => waits.push({ at: now + ms / 1000, ok }));
const until = (f) => new Promise((ok) => waits.push({ f, ok }));
let hurry = false;
function clock() {
  const go = waits.filter((w) => (w.f ? w.f() : now >= w.at || hurry)); hurry = false;
  if (go.length) { dirty = true; waits = waits.filter((w) => !go.includes(w)); go.forEach((w) => w.ok()); }
}
let run = 0; // starting a crossing abandons whatever was being told
const tale = async (f) => { const mine = ++run; waits = []; await f(() => { if (mine !== run) throw 0; }).catch((e) => { if (e !== 0) throw e; }); };

/* ---------- unpicking and sewing ---------- */
const busy = new Set();
const tween = (ms, f) => (still ? (f(1), dirty = true, Promise.resolve()) : new Promise((ok) => { const t = { t: 0, ms, f, ok }; busy.add(t); }));
async function resew(l, ch, wool, room = 1) {
  if (l.sewn > 0) await tween(420, (k) => { l.sewn = 1 - k; });
  l.ch = ch; l.wool = wool;
  await tween(620, (k) => { l.sewn = k; l.room = Math.max(l.room, Math.min(1, k * 1.6)) * room; });
}
async function unpick(word, l) {
  await tween(420, (k) => { l.sewn = 1 - k; });
  await tween(200, (k) => { l.room = 1 - k; });
  word.ls = word.ls.filter((o) => o !== l);
}
async function sew(word, i, ch, wool) {
  const next = word.ls[i], prev = word.ls[i - 1], l = new Letter(ch, wool, next ? next.x : (prev?.x ?? word.x) + 30, word.y);
  l.sewn = 0; l.room = 0; l.q = word.q; word.ls.splice(i, 0, l);
  await tween(200, (k) => { l.room = k; });
  await tween(620, (k) => { l.sewn = k; });
  return l;
}
// Change one spelling into another, a letter at a time, keeping what it can.
async function respell(word, to, wool, ok) {
  const a = word.ls.map((l) => l.ch), b = [...to], n = a.length, m = b.length;
  const d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  let i = 0, j = 0, at = 0;
  while (i < n || j < m) {
    ok();
    if (i < n && j < m && a[i] === b[j]) { i++; j++; at++; continue; }
    const cut = i < n && (j >= m || d[i + 1][j] >= d[i][j + 1]), swap = i < n && j < m && d[i + 1][j + 1] === d[i][j];
    if (swap) { await resew(word.ls[at], b[j], wool); i++; j++; at++; } else if (cut) { await unpick(word, word.ls[at]); i++; } else { await sew(word, at, b[j], wool); j++; at++; }
  }
}

/* ---------- on land ---------- */
function layFolk(dt) {
  for (const w of folk) {
    const total = w.ls.reduce((n, l) => n + l.w, 0) * w.q; let x = w.x - total / 2;
    for (const l of w.ls) { const tx = x + (l.w * w.q) / 2; x += l.w * w.q; if (still || dt === 0) { l.x = tx; l.y = w.y; l.q = w.q; l.rot = 0; l.step = 0; l.lift = 0; l.busy = false; } else if (!l.wait) l.walk(dt, tx, w.seated ? w.y : groundY(l.x) + w.y, w.q); }
  }
}
const settled = (w) => () => w.ls.every((l) => !l.busy && Math.abs(l.vx) < 1e9);
async function ashore(x, ok) {
  const word = { ls: [], x, y: 0, q: 0.86 };
  folk.push(word);
  const all = crew; crew = []; word.ls = all; all.forEach((l) => { l.mode = 'walk'; l.rot = 0; l.wait = true; });
  for (const l of dir > 0 ? [...all].reverse() : all) { ok(); l.wait = false; sound.climb(); await beat(170); }
  await beat(900); ok();
  return word;
}

/* ---------- the crossings ---------- */
function setOff(n) {
  leg = n; dir = n === 1 ? -1 : 1; sailing = true; camTo = null; seaNote = ''; gull = null; whale = null; trace[n] = [boat.x];
  seaBtn.setAttribute('aria-label', (still ? story.press : story.push)[n]); document.body.dataset.scene = `sea${n}`;
  water.rough = [4.5, 7, 9.5][n];
}
function arrive() {
  sailing = false; hands.clear(); document.body.dataset.scene = `land${leg}`;
  for (const l of crew) if (l.mode === 'sea' && l.wild) l.gone = true;
  crew = crew.filter((l) => !l.gone); flot = flot.filter((f) => f.kind !== 'letter');
  if (gull && gull.mode !== 'done') { // it does not come ashore: it leaves, with whatever it has
    if (gull.mode === 'take') { gull.l.gone = true; crew = crew.filter((l) => l !== gull.l); } else { gull.mode = 'off'; gull.t = 0; }
  }
  tale([landOne, landTwo, landThree][leg]);
}
const push = (line) => titulus.say(line);

function begin() {
  pushed = false;
  left = 'hut'; right = 'hut'; dusk = duskTo = 0; supper = null; hold = []; trace = [[], [], []]; flot = []; comet = null; sparks = [];
  Object.assign(boat, { x: HAUL + 22, y: 0, vx: 0, vy: 0, rot: 0 }); water.calm();
  crew = makeWord(story.first, 'red'); dir = 1; crew.forEach((l) => { l.mode = 'deck'; });
  folk = [{ ls: makeWord(story.cousin, 'red'), x: -106, y: 0, q: 0.64, stay: true }]; layFolk(0);
  setOff(0); titulus.say(story.open, true); cam = cx();
  setTimeout(() => { if (titulus.text === story.open) live.textContent = story.open; }, 900); // a live region is only heard when it changes
}
async function landOne(ok, short) {
  titulus.say(story.ashore1); const w = await ashore(LEN + 190, ok); w.home = true;
  camTo = LEN + 40;
  await beat(1500); ok();
  if (!short) for (const s of story.wear) { titulus.say(s.say); await respell(w, s.to, 'blue', ok); await beat(s.hold ?? 1900); ok(); }
  left = 'tower'; folk = folk.filter((o) => !o.stay);
  folk.push({ ls: makeWord(story.french, ['red', 'gold', 'red', 'gold', 'gold']), x: -180, y: 0, q: 0.86, other: true }); layFolk(0);
  flot = [['loaf', 2950], ['fish', 2650, 1], ['onion', 2330], ['fish2', 2020, 1], ['cheese', 1700], ['fish3', 1360, 1], ['cask', 960], ['fish', 620, 1]].map(([kind, x, swim]) => ({ kind, x, swim, y: 0, vx: 0, vy: 0, mode: 'sea', t: Math.random() * 6 }));
  setOff(1); titulus.say(story.leave1);
}
async function landTwo(ok) {
  camTo = -40; const w = folk.find((o) => o.other);
  titulus.say(story.ashore2); await beat(3200); ok();
  titulus.say(story.french2); await beat(3000); ok();
  right = 'hall'; const home = folk.find((o) => o.home); if (home) { home.x = LEN + 360; } layFolk(0);
  dir = 1; comet = { x: 900 };
  for (const l of [...w.ls].reverse()) { ok(); w.ls = w.ls.filter((o) => o !== l); folk = folk.map((o) => o); l.mode = 'climb'; l.t = 0; l.from = [l.x, l.y]; crew.unshift(l); if (still) l.mode = 'deck'; sound.climb(); await beat(190); }
  folk = folk.filter((o) => !o.other);
  await beat(300); ok(); board3();
}
function board3() {
  trip = { lost: 0, gull: 0, stray: 0 }; strain = 0;
  flot = [['u', 740], ['p', 1300], ['e', 1980], ['u', 2400], ['p', 2960]].map(([kind, x]) => { const l = new Letter(kind, 'blue', x, 0); l.mode = 'sea'; l.wild = true; return { kind: 'letter', l }; });
  setOff(2); titulus.say(story.leave2);
}
async function landThree(ok) {
  camTo = LEN + 60; const landed = spell(crew), as = story.hear(landed);
  titulus.say(story.ashore3(landed)); const w = await ashore(LEN + 150, ok); w.traveller = true;
  await beat(900); ok();
  await beat(700); ok();
  titulus.say(as.form === landed ? story.wrote(as.form) : story.mend(as.form)); if (as.form !== landed) await respell(w, as.form, 'blue', ok);
  const again = kept.includes(as.form); keep(as.form); trip.form = as.form; trip.again = again; trip.sewn = w.ls.map((l) => [l.ch, l.wool]); await beat(3000); ok();
  titulus.say(story.settle); await respell(w, 'supper', 'blue', ok); await beat(1800); ok();
  const home = folk.find((o) => o.home);
  camTo = LEN + 250; titulus.say(story.meet); await beat(2600); ok();
  titulus.say(story.verb); for (const l of w.ls.slice(3).reverse()) { ok(); await unpick(w, l); } await beat(2200); ok();
  // and so to table
  duskTo = 1; const tx = LEN + 330; camTo = tx; titulus.say(story.table);
  supper = { x: tx, up: 0, sewn: trip.sewn }; await tween(900, (k) => { supper.up = k; });
  for (const [o, x] of [[w, tx - 80], [home, tx + 80]]) { o.x = x; o.y = -26; o.q = 0.95; o.seated = true; }
  await beat(2600); ok();
  titulus.say(story.last); sound.spoon(); document.body.dataset.scene = 'end'; await beat(900); ok();
  $('after').hidden = false; shown = performance.now(); tally(); lift(); if (document.activeElement === seaBtn) $('after').focus({ preventScroll: true });
}
// Whoever was hurrying the story along may still be pressing when the buttons arrive under them.
let shown = 0;
$('after').addEventListener('click', (e) => { if (performance.now() - shown < 800) { e.preventDefault(); e.stopPropagation(); } }, true);
function lift() { riseTo = $('after').hidden ? 0 : Math.max(0, Math.min(seaY - 98 * S - top - titulus.size * 1.9, seaY + 76 * S - $('forms').getBoundingClientRect().top + 8)); if (still) rise = riseTo; dirty = true; }
function crossAgain() {
  run++; waits = []; busy.clear(); $('after').hidden = true; riseTo = rise = 0; supper = null; duskTo = 0; right = 'hall'; left = 'tower'; camTo = null; hold = hold.slice(); dir = 1;
  folk = [{ ls: makeWord('sup', ['red', 'blue', 'red']), x: LEN + 360, y: 0, q: 0.86, home: true }];
  crew = makeWord(story.french, ['red', 'gold', 'red', 'gold', 'gold']); crew.forEach((l) => { l.mode = 'deck'; });
  Object.assign(boat, { x: HAUL, y: 0, vx: 0, vy: 0, rot: 0 }); water.calm(); layFolk(0); cam = cx(); comet = { x: 900 }; dusk = 0;
  seaBtn.focus({ preventScroll: true }); board3();
}

/* ---------- the spellings brought home ---------- */
const KEY = 'supping-there-and-back';
let kept = []; try { const k = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(k)) kept = k; } catch { /* a private window */ }
function keep(form) { if (!kept.includes(form)) kept.push(form); try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* fine */ } }
function tally() {
  const got = story.forms.filter((f) => kept.includes(f.form)).map((f) => f.form), more = story.forms.length - got.length;
  $('forms').replaceChildren(...got.map((f) => { const li = document.createElement('li'); li.textContent = f; if (f === trip.form) li.className = 'now'; return li; }));
  $('more').textContent = story.more(more); $('count').textContent = story.tip(trip, more, still);
}

/* ---------- the visitor behind the cloth ---------- */
const hands = new Map();
const worldX = (px) => (px - W / 2) / S + cam;
function press(id, h) {
  pushed = true; if (!sailing) { hurry = true; return; }
  if (still) { trip.key = h.px === undefined; stepStill(trip.key ? boat.x - h.side * 250 : worldX(h.px)); return; }
  hands.set(id, { a: 0, ...h });
}
seaBtn.addEventListener('pointerdown', (e) => { if (e.button) return; try { seaBtn.setPointerCapture(e.pointerId); } catch { /* synthetic */ } press(e.pointerId, { px: e.clientX }); });
seaBtn.addEventListener('pointermove', (e) => { const h = hands.get(e.pointerId); if (h) h.px = e.clientX; else if (e.buttons & 1 && sailing && !still) press(e.pointerId, { px: e.clientX }); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) seaBtn.addEventListener(t, (e) => hands.delete(e.pointerId));
$('back').hidden = true;
seaBtn.addEventListener('contextmenu', (e) => e.preventDefault());
const KEYS = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 0, ' ': null, Enter: null };
seaBtn.addEventListener('keydown', (e) => { if (!(e.key in KEYS) || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!e.repeat || (sailing && !still && !hands.has(e.key))) press(e.key, { side: KEYS[e.key] ?? dir, key: true }); });
seaBtn.addEventListener('keyup', (e) => { if (e.key in KEYS) { e.preventDefault(); hands.delete(e.key); } });
seaBtn.addEventListener('blur', () => { for (const k of Object.keys(KEYS)) hands.delete(k); });
// A press with no pointer and no key is assistive technology: give it one good push.
seaBtn.addEventListener('click', (e) => { if (e.detail === 0 && !e.pointerType) { press('click', { side: dir, key: true }); setTimeout(() => hands.delete('click'), 1100); } });
addEventListener('blur', () => hands.clear());

/* ---------- one moment of sea ---------- */
function order(ch, l) { // where a letter that climbed aboard belongs
  const s = crew.map((o) => o.ch), firstP = s.indexOf('p');
  if (ch === 'u') return s.includes('u') ? -1 : firstP;
  if (ch === 'p') return s.filter((c) => c === 'p').length > 1 ? -1 : firstP + 1;
  if (ch === 'e') return s.at(-1) === 'r' && s.filter((c) => c === 'e').length < 2 ? crew.length : -1;
  return -1;
}
function dropWhisper(l) { if (!l.told) { l.told = true; titulus.say(story.over(l.ch)); } }
const LOST = 560;
function sail(dt) {
  const list = [];
  for (const h of hands.values()) {
    const x = h.key ? boat.x - h.side * 128 : worldX(h.px);
    h.a = Math.min(60, h.a + dt * 180); list.push({ x, a: h.a, w: 74 });
  }
  if (gull && gull.mode !== 'done') fly(gull, dt);
  if (whale) { whale.t += dt; const k = Math.sin(Math.min(1, whale.t / 5) * Math.PI); whale.up = Math.max(0, k * 1.15 - 0.15); whale.x += ((boat.x - 30 - whale.x) * 1.4 + 30) * dt; whale.y = 270 - 215 * Math.max(0, k); }
  if (whale?.up) list.push({ x: whale.x, a: 84 * whale.up, w: 190 });
  water.step(dt, list);
  if (!sailing) { boat.vx *= Math.exp(-5 * dt); const home = dir > 0 ? LEN - HAUL : HAUL; if (document.body.dataset.scene?.startsWith('land')) boat.vx += (home - boat.x) * 5 * dt; }
  billow += (Math.max(-0.12, Math.min(0.12, boat.vx / 2600)) - billow) * dt * 2;
  boat.step(dt, water, dir, sailing ? (pushed ? 34 : 0) : 0, crew.length ? 1 : 1.25);
  if (boat.x < HAUL && (dir > 0 || !sailing)) { boat.x = HAUL; boat.vx = Math.max(0, boat.vx); } if (boat.x > LEN - HAUL && (dir < 0 || !sailing)) { boat.x = LEN - HAUL; boat.vx = Math.min(0, boat.vx); }
  const { m, q } = slots();
  for (const l of crew) {
    if (l.mode === 'beak') continue;
    const r = l.ride(dt, boat, m.get(l) ?? 0, q, water, true);
    if (r) sound[r]();
    if (r === 'splash') dropWhisper(l);
    if (r === 'climb' && l.told) { l.told = false; titulus.say(story.back(l.ch)); }
    if (l.mode === 'sea' && Math.abs(l.x - boat.x) > LOST) { l.gone = true; trip.lost++; titulus.say(story.lost(l.ch)); }
  }
  jostle(m, q); crew = crew.filter((l) => !l.gone);
  for (const f of flot) floatOn(f, dt);
  flot = flot.filter((f) => !f.done);
  for (const c of hold) if (c.t < 1) c.t = Math.min(1, c.t + dt * 2);
  if (sailing) { events(); if (Math.abs(boat.x - (trace[leg].at(-1) ?? 0)) > 12) trace[leg].push(boat.x); if (dir > 0 ? boat.x >= LEN - HAUL - 2 : boat.x <= HAUL + 2) arrive(); }
}
// Shoulder to shoulder: nobody stands in anybody else.
function jostle(m, q) {
  const on = crew.filter((l) => l.mode === 'deck' && m.has(l));
  for (let k = 0; k < 2; k++) for (let i = 1; i < on.length; i++) {
    const a = on[i - 1], b = on[i], gap = (a.w + b.w) / 2 * q * 0.9 - (m.get(b) + b.off - m.get(a) - a.off);
    if (gap > 0) { const s = a.heavy === b.heavy ? 0.5 : a.heavy ? 0.1 : 0.9; a.off -= gap * s; b.off += gap * (1 - s); }
  }
}
function floatOn(f, dt) {
  if (f.kind === 'letter') {
    const { l } = f, was = l.mode; l.ride(dt, boat, 0, 0.72, water, true); if (was === 'sea' && l.mode === 'climb') { const i = order(l.ch, l); if (i < 0) { l.mode = 'sea'; l.wild = true; l.t = -3; l.vx = -dir * 160; } else { crew.splice(i, 0, l); f.done = true; trip.stray++; titulus.say(story.found(l.ch)); sound.climb(); } } return;
  }
  f.t += dt;
  if (f.mode === 'sea') {
    const d = f.x - boat.x; f.y = water.at(f.x) + (f.swim ? 26 : 5); f.rot = water.slope(f.x, 14) + Math.sin(f.t * 2) * 0.08;
    f.vx += (water.slope(f.x, 16) * 380 - f.vx * 0.9) * dt; f.x += f.vx * dt; if (f.swim) f.x += Math.sin(f.t * 0.6) * 14 * dt;
    if (f.swim ? water.at(f.x) < -24 && Math.abs(d) < 330 : Math.abs(d) < 116 && Math.abs(boat.vx) < 250 && !boat.aloft) { f.mode = 'leap'; f.vy = f.swim ? -330 - Math.random() * 60 : -210; f.vx = f.swim ? (boat.x + boat.vx * 0.8 - f.x) / 0.85 : (boat.x + boat.vx * 0.5 - f.x) / 0.5; sound.climb(); f.fresh = 0.12; }
  } else {
    f.vy += 760 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot = f.swim ? Math.atan2(f.vy, Math.abs(f.vx) + 80) * (f.vx < 0 ? -1 : 1) : f.rot + dt * 2; f.fresh -= dt;
    if (f.vy > 0 && f.y > boat.y - 16 && Math.abs(f.x - boat.x) < 130 && f.fresh < 0) { f.done = true; hold.push({ kind: f.kind, t: 0 }); sound.thud(); titulus.say(story.caught(f.kind, hold.length)); } else if (f.vy > 0 && f.y > water.at(f.x) + 8) { f.mode = 'sea'; f.vx *= 0.3; sound.splash(); }
  }
}
// The gull keeps up with the letter it wants, however fast the boat goes, so it always arrives. Bounce it off, or feed it.
function fly(b, dt) {
  b.t += dt; const l = b.l, px = l.x, py = l.y - 74 * l.q;
  const off = (say) => { b.mode = 'off'; b.t = 0; if (say) { titulus.say(story.shoo); sound.gull(); } };
  if (b.mode === 'come') {
    if (l.gone || l.mode === 'sea') { const next = crew.find((o) => !o.heavy && o.mode === 'deck'); if (next) { b.l = next; b.at = [next.x, next.y]; } else off(); return; }
    const k = Math.min(1, dt * 1.7); b.x += l.x - b.at[0]; b.y += l.y - b.at[1]; b.at = [l.x, l.y];
    b.x += (px - b.x) * k; b.y += (py - b.y) * k;
    if (Math.hypot(px - b.x, py - b.y) < 14) { b.mode = 'sit'; b.t = 0; }
  } else if (b.mode === 'sit') {
    b.x = px; b.y = py;
    if (l.gone || l.mode === 'sea') off(); else if (b.t > 0.7 && (l.mode !== 'deck' || Math.abs(boat.vy) > 70 || Math.abs(boat.rot) > 0.3)) off(true);
    else if (b.t > 3.6) { b.mode = 'take'; b.t = 0; l.mode = 'beak'; trip.gull++; titulus.say(story.taken(l.ch)); sound.gull(); }
  } else {
    b.x += (b.mode === 'take' ? 130 : 190) * dt; b.y -= 120 * dt;
    if (b.mode === 'take') { l.x = b.x; l.y = b.y + 74 * l.q; l.rot = Math.sin(b.t * 9) * 0.2; }
    if (b.t > 4) { if (b.mode === 'take') { l.gone = true; crew = crew.filter((o) => o !== l); } b.mode = 'done'; }
  }
}
function events() {
  if (leg !== 2) return;
  const gone = boat.x / LEN;
  if (!gull && gone > 0.28) { const prey = crew.find((l) => !l.heavy && l.mode === 'deck'); if (prey) { gull = { x: boat.x + 420, y: -260, t: 0, l: prey, mode: 'come', at: [prey.x, prey.y] }; titulus.say(story.gull(prey.ch)); sound.gull(); } else gull = { mode: 'done' }; }
  if (!whale && gone > 0.68) { whale = { x: boat.x + 40, y: 260, t: 0, up: 0 }; titulus.say(story.whale); sound.deep(); }
}

/* ---------- the same crossing without movement: each push is a stage ---------- */
let strain = 0; // hard pushes in a row
function stepStill(x) {
  const near = Math.abs(x - boat.x) < 190, wrong = (x - boat.x) * dir > 40, go = wrong ? -300 : near ? 620 : 330;
  const from = boat.x; boat.x = Math.max(HAUL, Math.min(LEN - HAUL, boat.x + dir * go)); trace[leg].push(boat.x); strain = near && !wrong ? strain + 1 : 0;
  water.calm(); const a = near ? 40 : 24; for (let i = 0; i < water.n; i++) { const d = water.x0 + i * 8 - (boat.x - dir * (near ? 120 : 200)); water.h[i] = a * Math.exp(-((d / 80) ** 2)); }
  boat.y = water.at(boat.x); boat.rot = near ? dir * 0.16 : dir * 0.05;
  const between = (p) => (p - from) * (p - boat.x) <= 0;
  let said = false;
  const light = crew.filter((l) => !l.heavy), vowel = boat.x > 1700 ? light[0] : light.at(-1); // the bow, then the stern: with the strays, this puts all ten spellings in reach
  if (near && !wrong && vowel && leg !== 1 && strain && strain % 2 === 0) { crew = crew.filter((l) => l !== vowel); trip.lost++; titulus.say(story.lost(vowel.ch)); said = true; }
  for (const f of flot) if (between(f.kind === 'letter' ? f.l.x : f.x) && !near) { if (f.kind === 'letter') { const i = order(f.l.ch); if (i >= 0) { f.l.mode = 'deck'; f.l.off = 0; crew.splice(i, 0, f.l); trip.stray++; titulus.say(story.found(f.l.ch)); f.done = said = true; } } else { f.done = said = true; hold.push({ kind: f.kind, t: 1 }); titulus.say(story.caught(f.kind, hold.length)); } }
  flot = flot.filter((f) => !f.done); hold.forEach((h) => { h.t = 1; });
  if (!said) titulus.say(story.step(Math.round((dir > 0 ? boat.x : LEN - boat.x) / LEN * 4), leg));
  cam = cx(); dirty = true;
  if (dir > 0 ? boat.x >= LEN - HAUL : boat.x <= HAUL) { boat.rot = 0; water.calm(); boat.y = 0; arrive(); }
}

/* ---------- the picture ---------- */
const DX = 10;
function drawSea(x0, x1) {
  const s = pic('sea'), d = s.h, a = Math.floor(x0 / DX) * DX, tiers = [[0, 0.24, 1, 0.8], [0.24, 0.56, 0.8, 0.45], [0.56, 1, 0.45, 0.1]];
  for (let x = a; x < x1; x += DX) {
    const h = water.at(x), h2 = water.at(x + DX), src = ((x % 960) + 960) % 960;
    for (const [t0, t1, k0, k1] of tiers) {
      const y0 = d * t0, y1 = d * t1, dy = (h2 - h) / DX * (k0 + k1) / 2, sc = (y1 - y0 + h * (k1 - k0)) / (y1 - y0);
      g.save(); g.transform(1, dy, 0, sc, x, y0 + h * k0 - 8);
      g.drawImage(s.el, src * K, y0 * K, DX * K, (y1 - y0) * K, 0, 0, DX + 0.8, y1 - y0 + 0.8); g.restore();
    }
  }
}
function crest(x0, x1) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c, d] of [[5, tint(WOOL.ink), 0], [3.6, tint(WOOL.bone), 0], [1, tint(WOOL.gold), 1]]) {
    g.strokeStyle = c; g.lineWidth = w; if (d) g.setLineDash([4, 5]); g.lineDashOffset = x0 % 9;
    g.beginPath(); for (let x = x0; x <= x1 + 8; x += 8) g.lineTo(x, water.at(x) - 5); g.stroke(); g.setLineDash([]);
  }
}
function drawTrace() {
  trace.forEach((t, i) => {
    if (t.length < 2) return; const a = t[0], b = t.at(-1), lo = Math.max(Math.min(a, b), cam - vis / 2 - 20), hi = Math.min(Math.max(a, b), cam + vis / 2 + 20); if (hi <= lo) return;
    const y = 30 + i * 17, go = () => { g.beginPath(); for (let x = lo; x <= hi; x += 10) g.lineTo(x, y + water.at(x) * 0.85); g.stroke(); };
    g.setLineDash(i === 1 ? [3, 12] : [11, 7]); g.lineDashOffset = lo - a; g.lineCap = 'round';
    g.strokeStyle = 'rgba(12,20,30,.45)'; g.lineWidth = 4.6; g.save(); g.translate(0.8, 1.4); go(); g.restore(); g.strokeStyle = tint([WOOL.red, WOOL.bone, WOOL.gold][i], 0.1); g.lineWidth = 3.4; go(); g.setLineDash([]);
  });
}
function bump(px, py, a) { // where a hand is behind the cloth
  const r = 74 * S, k = a / 60;
  const lit = g.createRadialGradient(px - r * 0.3, py - r * 0.35, 2, px, py, r); lit.addColorStop(0, `rgba(255,248,224,${0.4 * k})`); lit.addColorStop(0.55, `rgba(255,248,224,${0.1 * k})`); lit.addColorStop(1, 'rgba(255,248,224,0)');
  const dark = g.createRadialGradient(px + r * 0.12, py + r * 0.16, r * 0.45, px + r * 0.12, py + r * 0.16, r * 1.1); dark.addColorStop(0, 'rgba(10,14,24,0)'); dark.addColorStop(0.55, `rgba(10,14,24,${0.34 * k})`); dark.addColorStop(1, 'rgba(10,14,24,0)');
  g.fillStyle = dark; g.fillRect(px - r * 1.3, py - r * 1.3, r * 2.6, r * 2.6); g.fillStyle = lit; g.fillRect(px - r * 1.3, py - r * 1.3, r * 2.6, r * 2.6);
}
let plain = [];
function linenOver(y, h, x = 0, w = W) { // whole device pixels, so that the weave neither blurs nor costs anything
  const n = Math.round(220 * res), off = ((Math.round(cam * S * res) % n) + n) % n;
  g.save(); g.setTransform(1, 0, 0, 1, -off, 0); g.fillStyle = linenPat; g.fillRect(off + Math.round(x * res), Math.round(y * res), Math.ceil(w * res), Math.ceil(h * res)); g.restore();
}
function paint(dt) {
  const px = (x) => (x - cam) * S + W / 2;
  g.setTransform(res, 0, 0, res, 0, 0);
  linenOver(0, seaY + 60 * S);
  g.save(); g.translate(W / 2, seaY - rise); g.scale(S, S); g.translate(-cam, 0);
  const x0 = cam - vis / 2 - 10, x1 = cam + vis / 2 + 10;
  if (comet) { const x = cam + (comet.x - cam) * 0.35; pic('comet').at(g, x, -(seaY - top) / S * (H > W ? 0.6 : H < 500 ? 0.42 : 0.62)); }
  // boat and crew, in the water and in the air
  const c = Math.cos(boat.rot), sn = Math.sin(boat.rot);
  for (const l of crew) if (l.mode === 'sea') l.draw(g);
  g.save(); g.translate(boat.x, boat.y); g.transform(c, sn, -sn, c, 0, 0); g.transform(1, 0, still ? 0 : -billow, 1, 0, 0); pic('sail').at(g, 0, 0, dir, 1); g.restore();
  for (const f of flot) if (f.kind === 'letter') f.l.draw(g); else if (!f.swim || f.mode === 'leap') pic(f.kind).at(g, f.x, f.y, f.vx < 0 && f.swim ? -1 : 1, 1, f.rot);
  g.save(); g.translate(boat.x, boat.y); g.transform(c, sn, -sn, c, 0, 0);
  pic('man').at(g, -dir * 106, 4, dir, 1);
  hold.forEach((it, i) => pic(it.kind).at(g, -dir * 64 + dir * ((i * 27) % 176), -8 - (i * 27 > 175 ? 17 : 0) - (i % 2) * 4 - (1 - it.t) * 14, 0.8, 0.8, (i % 3 - 1) * 0.16));
  g.restore();
  for (const l of crew) if (l.mode !== 'sea' && l.mode !== 'beak') l.draw(g);
  pic('boat').at(g, boat.x, boat.y, 1, 1, boat.rot);
  if (gull && gull.mode !== 'done') { if (gull.mode === 'take') gull.l.draw(g); pic(gull.mode === 'sit' || Math.sin(now * 13) > 0 ? 'gullUp' : 'gullDown').at(g, gull.x, gull.y - 8, gull.mode === 'come' ? -1 : 1, 1); }
  drawSea(Math.max(x0, -230), Math.min(x1, LEN + 230)); crest(Math.max(x0, -48), Math.min(x1, LEN + 40)); drawTrace();
  for (const f of flot) if (f.swim && f.mode === 'sea') pic(f.kind).at(g, f.x, f.y + 14, Math.cos(f.t * 0.6) < 0 ? -1 : 1, 1, f.rot * 0.6);
  if (whale && whale.y < 268) { pic('whale').at(g, whale.x, whale.y); }
  if (x0 < 210) pic(left).at(g, 0, 0, -1, 1);
  if (x1 > LEN - 210) pic(right).at(g, LEN, 0);
  if (left === 'tower' && x0 < -200) pic('norman').at(g, -330, 0, 1, 1);
  if (right === 'hall' && x1 > LEN + 300) pic('cook').at(g, LEN + 545, 0, -1, 1);
  if (supper) { const t = supper; for (const w of folk) if (w.seated) w.ls.forEach((l) => l.draw(g, false)); drawTable(t); for (const w of folk) if (!w.seated) w.ls.forEach((l) => l.draw(g)); } else for (const w of folk) w.ls.forEach((l) => l.draw(g));
  g.restore();
  for (const h of hands.values()) { const x = h.key ? boat.x - h.side * 128 : worldX(h.px); bump(px(x), seaY + 46 * S, h.a); }
  if (sailing && !pushed) ghost(px);
  // borders, always there
  linenOver(H - foot, foot);
  g.save(); g.scale(S, S); const w = 720, o = -((cam * 0.5) % w + w) % w; for (let x = o; x < vis; x += w) { pic('edge').at(g, x, 0); pic('hem').at(g, x, (H - foot) / S); } g.restore();
  for (const [a, b] of plain) linenOver(0, top, a, b);
  g.fillStyle = tint(WOOL.ink); g.fillRect(0, top - 1.5, W, 2.5); g.fillRect(0, H - foot - 1, W, 2.5);
  if (dusk > 0.01) night(px);
  if (dt !== null) titulus.draw(dt);
}
function drawTable(t) {
  g.save(); g.translate(t.x, 34);
  if (t.up < 1) { const x = -182 + 364 * t.up; needle(g, x, -20, 'red'); g.beginPath(); g.rect(-190, -140, x + 190, 220); g.clip(); }
  pic('table').at(g, 0, 0); if (t.sewn) { const q = 0.52, ls = t.sewn.map(([ch]) => new Letter(ch, 'bone')); let x = -wordWidth(ls) * q / 2; for (const l of ls) { l.q = q; l.x = x + l.w * q / 2; x += l.w * q; l.y = 19 + 9 * (1 - (l.x / 150) ** 2); l.draw(g, false); } } pic('candle').at(g, 0, -56); pic('bowl').at(g, 88, -46);
  const spots = [[-60, -50], [-104, -46], [40, -38], [-38, -37], [-132, -42], [130, -44], [-82, -33], [2, -32], [20, -50]];
  const feast = hold.length ? hold : [{ kind: 'loaf' }];
  feast.slice(0, 9).forEach((it, i) => pic(it.kind).at(g, spots[i][0], spots[i][1], 0.78, 0.78)); g.restore();
}
function night(px) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = dusk; const x = supper ? px(supper.x) : W / 2, y = seaY - rise - 34 * S, r = Math.max(W, H) * 0.62;
  const f = g.createRadialGradient(x, y, 10, x, y, r); f.addColorStop(0, '#fff3d0'); f.addColorStop(0.3, '#e2b988'); f.addColorStop(0.62, '#7d7f9e'); f.addColorStop(1, '#3e466e'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.restore();
}
function ghost(px) { // the first hint: something behind the cloth, just astern
  const k = (now % 2.6) / 2.6, a = still ? 1 : k < 0.5 ? k * 2 : Math.max(0, 1 - (k - 0.5) * 3), x = px(boat.x - dir * 128), y = seaY + 46 * S; bump(x, y, 60 * a);
  g.save(); g.setLineDash([9, 7]); g.lineCap = 'round'; g.strokeStyle = tint(WOOL.bone, 0, 0.95); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 34 * S * (0.8 + a * 0.35), 0, 7); g.stroke(); g.restore();
}

/* ---------- the loop ---------- */
let last = 0, spare = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (document.hidden || document.body.classList.contains('turned')) { last = t; return; }
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; now += dt;
  clock();
  for (const b of busy) { b.t += dt * 1000; b.f(Math.min(1, b.t / b.ms)); if (b.t >= b.ms) { busy.delete(b); b.ok(); } }
  if (still) { layFolk(0); if (dusk !== duskTo) dirty = true; dusk = duskTo; if (sailing) { const { m, q } = slots(); for (const l of crew) if (l.mode !== 'beak') { l.mode = 'deck'; l.q = q; const u = m.get(l); l.x = boat.x + Math.cos(boat.rot) * u; l.y = boat.y - 1 + Math.sin(boat.rot) * u; l.rot = boat.rot; } } const to = cx(); if (cam !== to) dirty = true; cam = to; if (dirty) { dirty = false; paint(dt); } return; }
  keepUp(dt); spare += dt; const ambient = sailing && !pushed;
  while (spare >= 1 / 120) { if (ambient) hintWave(); sail(1 / 120); spare -= 1 / 120; }
  layFolk(dt); dusk += (duskTo - dusk) * Math.min(1, dt * 0.9);
  { const r = camTo === null ? 3.4 : 1.7; cam += (cx() + (camTo === null ? boat.vx / r : 0) - cam) * Math.min(1, dt * r); }
  rise += (riseTo - rise) * Math.min(1, dt * 2.4);
  sound.water(Math.min(1, [...hands.values()].reduce((n, h) => n + h.a / 60, 0) * 0.6 + Math.abs(boat.vx) / 700));
  paint(dt);
}
function hintWave() { const k = (now % 2.6) / 2.6; if (k < 0.45) water.step(0, []); const a = 22 * Math.max(0, Math.sin(Math.min(1, k * 2) * Math.PI)), x = boat.x - dir * 128; for (let i = 0; i < water.n; i++) { const d = water.x0 + i * 8 - x; if (Math.abs(d) < 150) water.h[i] += (a * Math.exp(-((d / 60) ** 2)) - water.h[i]) * 0.02; } }

/* ---------- the rest of the page ---------- */
$('again').addEventListener('click', crossAgain);
$('start').addEventListener('click', () => { run++; waits = []; busy.clear(); $('after').hidden = true; riseTo = rise = 0; begin(); seaBtn.focus({ preventScroll: true }); });
addEventListener('visibilitychange', () => sound.rest(document.hidden || !back.hidden));
$('sound').addEventListener('click', (e) => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Sound: on' : 'Sound: off'; });
// The wrong side of whatever is on the front: the same picture the other way round, paler, with its knots and ends hanging.
function wrongSide() {
  const el = $('wrong'), w = el.clientWidth, h = el.clientHeight; if (!w) return;
  paint(null);
  if (!back.style.backgroundImage) back.style.backgroundImage = `url(${linen(220, 1).toDataURL()})`;
  el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
  const c = el.getContext('2d'), tall = Math.min(H - top - foot, (mast + 118) * S), k = Math.min(1.25, h / tall), wide = W * k; c.scale(dpr, dpr); reseed(17);
  const sy = Math.max(top, seaY - rise - (mast + 26) * S);
  c.save(); c.translate(w, 0); c.scale(-1, 1); c.globalAlpha = 0.7; c.drawImage(view, 0, sy * res, W * res, tall * res, (w - wide) / 2, 0, wide, tall * k); c.restore();
  const seen = c.getImageData(0, 0, el.width, el.height).data, at = (x, y) => { const i = (Math.round(y * dpr) * el.width + Math.round(x * dpr)) * 4; return [seen[i], seen[i + 1], seen[i + 2], seen[i + 3]]; };
  c.lineCap = 'round';
  for (let i = 0, left = Math.round(w / 30); i < 900 && left; i++) { // an end hangs only where something is sewn, in that wool
    const x = 8 + rnd() * (w - 16), y = h * (0.06 + rnd() * 0.72), l = 14 + rnd() * 44, q = (rnd() - 0.5) * 40, col = at(x, y);
    if (col[3] < 120 || Math.abs(col[0] - 186) + Math.abs(col[1] - 170) + Math.abs(col[2] - 134) < 90) continue; left--;
    const go = () => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + q, y + l * 0.3, x - q * 0.8, y + l * 0.7, x + q * 0.5, y + l); c.stroke(); };
    c.save(); c.translate(1.5, 2.5); c.strokeStyle = 'rgba(48,30,16,.35)'; c.lineWidth = 3; go(); c.restore();
    c.strokeStyle = tint(col, -0.2); c.lineWidth = 2.6; go(); c.strokeStyle = tint(col, 0.3, 0.6); c.lineWidth = 0.9; go();
    c.fillStyle = tint(col, -0.3); c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.fillStyle = tint(col, 0.05); c.beginPath(); c.arc(x - 0.8, y - 0.8, 2.3, 0, 7); c.fill();
  }
  c.globalCompositeOperation = 'destination-out';
  const fade = (x0, y0, x1, y1) => { const f = c.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); c.fillStyle = f; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || w, Math.abs(y1 - y0) || h); };
  fade(0, h * 0.74, 0, h); if (wide < w) { const e = (w - wide) / 2; c.fillStyle = '#000'; c.fillRect(0, 0, e, h); c.fillRect(w - e, 0, e, h); fade(e + 90, 0, e, 0); fade(w - e - 90, 0, w - e, 0); }
}
const turn = $('turn'), back = $('back');
function flip(to) {
  document.body.classList.toggle('turned', to); back.hidden = !to; turn.setAttribute('aria-expanded', to); turn.textContent = to ? 'The front' : 'The back'; $('cloth').inert = to; sound.rest(to);
  if (to) { wrongSide(); back.scrollTop = 0; $('backhead').focus({ preventScroll: true }); } else { hands.clear(); turn.focus({ preventScroll: true }); }
}
turn.addEventListener('click', () => flip(back.hidden));
$('turn2').addEventListener('click', () => flip(true));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !back.hidden) flip(false); });
stillness.addEventListener('change', () => location.reload());
let sizing; addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { measureUp(); lift(); }, 120); });

water.still = still;
measureUp();
const jump = +new URLSearchParams(location.search).get('leg');
begin();
if (jump === 2) { sailing = false; leg = 0; folk = [{ ls: makeWord('sup', ['red', 'blue', 'red']), x: LEN + 190, y: 0, q: 0.86, home: true }]; crew = []; boat.x = LEN - HAUL; pushed = true; tale((ok) => landOne(ok, true)); }
if (jump === 3) { pushed = true; crossAgain(); }
for (const n of ['sea', 'boat', 'sail', 'man', 'hut', 'edge', 'hem']) pic(n);
paint(0); requestAnimationFrame((t) => { last = t; frame(t); });
// Sew the later pictures while nobody is looking.
const later = ['tower', 'hall', 'whale', 'comet', 'gullUp', 'gullDown', 'fish', 'fish2', 'fish3', 'loaf', 'cask', 'cheese', 'onion', 'bowl', 'candle', 'table', 'norman', 'cook'];
const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60));
(function more() { const n = later.shift(); if (n) idle(() => { pic(n); more(); }); })();
