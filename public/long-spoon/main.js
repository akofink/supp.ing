// The Long Spoon. Hold to bring the spoon to your mouth. While you are busy, your guest is busy too.
// Let go to look up: they stop, and your spoon is a word longer.
import { C, INK, cut, clamp, lerp, ease, fill, oval, line, limb, TAU } from './ink.js?v=ffc67e49';
import { drawGuest, face, drawHand } from './guest.js?v=ffc67e49';
import * as R from './room.js?v=ffc67e49';
import { drawStep, drawKeepsake, peg } from './ends.js?v=ffc67e49';
import { drawSide } from './side.js?v=ffc67e49';
import { sound } from './sound.js?v=ffc67e49';

const $ = (id) => document.getElementById(id);
const view = $('view'), c = view.getContext('2d'), sayEl = $('say'), live = $('live'), theft = $('theft'), endEl = $('end');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const POT = 12, FULL = 7;
const ITEMS = { roll: { x: -0.6, z: 0.66 }, glass: { x: 0.7, z: 0.52 }, napkin: { x: -0.54, z: 0.27 }, key: { x: -0.17, z: 0.47 } };

// What the guest gets up to. start: for screen readers, as it begins. cover: said when you look up. after: said if you let them finish.
const DEEDS = {
  roll: { start: 'Their hand is walking toward your bread.', cover: ['Crumb.', 'It looked lonely.'], after: 'Half each. I buttered it.', side: -1 },
  thread: { start: 'They are leaning across the table at you.', cover: ['Is that a new ear?', 'Just admiring the back wall.'], after: ['There. You had a thread.', 'And a button.', 'And this was behind your ear.'] },
  glass: { start: 'Their hand is walking toward your glass.', cover: ['Only smelling it.', 'It was about to fall.'], after: 'Yours was corked. Have mine.', side: 1 },
  shadow: { start: 'Their shadow is raising its hands.', cover: ['What? Where?', 'It does that by itself.'], after: ['Look. A rabbit.', 'And a dog.', 'That one is just me.'] },
  napkin: { start: 'Their hand is walking toward your napkin.', cover: ['Lovely hem.', 'I was folding it.'], after: 'It is a swan.', side: -1 },
  key: { start: 'Their hand is walking toward your key.', cover: ['Nice weight, for a key.', 'Is this the front or the back?'], after: 'I will see you out.', side: -1 },
};
const CAUSE = { lips: 'You took it back. Your spoon has grown.', rap: 'You rapped their hand. Your spoon has grown.' };
const NOTCH = {
  1: ['', 'There it goes again.'],  2: ['', 'It has grown again.'], 3: ['them', 'Was it always that long?'], 4: ['', 'It is over your shoulder and into the curtains.'],
  5: ['', 'That was the lamp.'], 6: ['them', 'Can you hear me from there?'], 7: ['', 'It is as long as the table now.'],
};

let capY = 90, g, w = 0, h = 0, dpr = 1, now = 0, evenings = 0;
const seen = new Set();
try { for (const k of JSON.parse(localStorage.getItem('long-spoon-evenings') || '[]')) if (['step', 'rolls', 'alone', 'fed'].includes(k)) seen.add(k); } catch { /* no storage, or nothing sensible in it */ }

function fresh() {
  g = {
    t: 0, L: 1, Lv: 1, Ls: 0, knops: [], best: 1, bestKnops: [], phase: 'supper', soup: POT,
    hold: null, latch: false, held: 0, p: 0, q: 0, load: 1, mode: 'rest', mt: 0, armed: true,
    queue: ['roll', 'glass', 'thread', 'shadow', 'napkin', 'key'], deed: null, wait: 0, doubts: 0, grewAt: -9, falls: [], chew: 0, wave: 0, side: null, free: 0, extra: 0, thefts: 0, looked: false, finished: {}, asked: {},
    f: face('polite'), mood: null, moodT: 0, items: Object.fromEntries(Object.keys(ITEMS).map((k) => [k, { ...ITEMS[k], on: true, done: false }])),
    spills: [], gulp: 0, ears: 0, lean: 0, shake: 0, pops: [], lines: [], line: null, later: [], told: {}, rap: null, rabbit: 0, threadUp: 0,
    clonks: 0, fed: 0, theirs: 0, tz: 1, tzTo: 1, offer: false, stain: false, end: null, et: 0, hatLift: 0, under: 'none', gx: 0, door: 0, parcel: false, hinted: false, idle: 0, sups: 0, slide: 0,
  };
  endEl.hidden = true; sayEl.className = '';
  $('me').disabled = $('them').disabled = false;
  say('them', evenings ? ['You again. Good.', 'Same chair?', 'After you.'][Math.min(2, evenings - 1)] : 'After you.', 5, 0.7);
}

// ---------- words: one line at a time ----------
function say(who, text, dur = 2.4, delay = 0) { g.lines.push({ who, text, dur, at: g.t + delay }); }
function hush() { g.lines.length = 0; }
function tickLines() {
  const i = g.lines.findIndex((l) => l.at <= g.t);
  if (i >= 0 && (!g.line || g.t - g.line.on > Math.min(g.line.dur, 1.1))) {
    const l = g.lines.splice(i, 1)[0]; l.on = g.t; g.line = l;
    l.low = !!g.deed && g.deed.id === 'thread'; sayEl.className = `on ${l.who}${l.low ? ' low' : g.side && w / h < 0.85 ? ' left' : ''}`; sayEl.firstElementChild.textContent = l.who ? `“${l.text}”` : l.text; live.textContent = l.text;
    if (l.who) sound.mutter(l.text.length);
  }
  // a line keeps the place it started in; one that is over the hat makes way when they lean in
  if (g.line && !g.line.low && g.deed && g.deed.id === 'thread' && g.deed.state !== 'caught' && g.deed.q > 0.4 && g.t - g.line.on > 1.2) g.line.dur = 0;
  if (g.line && g.t - g.line.on > g.line.dur) { g.line = null; sayEl.className = ''; }
}
const later = (s, fn) => g.later.push({ at: g.t + s, fn });
const mood = (m, dur) => { g.mood = m; g.moodT = dur; };

// ---------- the spoon ----------
function grow(kind, why = kind) {
  if (g.L >= FULL) return;
  g.knops[g.L] = kind; g.L++; g.doubts++; g.shake = 1; g.fresh = 1; g.grewAt = g.t; if (g.mode === 'pull') g.mode = 'back'; sound.grow(g.L);
  if (g.L > g.best) { g.best = g.L; g.bestKnops = g.knops.slice(0, g.L); }
  if (!g.told[g.L]) { g.told[g.L] = 1; const [who, text] = g.told.grew || g.L > 4 ? NOTCH[g.L] : ['', CAUSE[why] || 'You looked up. Your spoon has grown.']; g.told.grew = 1; say(who, text, 2.8, 1.5); if (g.L === 5) later(0.7, () => sound.crash()); }
  if (g.L === FULL) { g.phase = 'far'; g.deed = null; g.p = 0; g.mode = 'back'; g.soup = Math.max(g.soup, 5); g.hold = null; g.latch = false; say('them', 'Hello?', 2.4, 4.4); later(4.4, () => { g.wave = 2.4; }); }
}
function shrink() { if (g.L > 0 && g.phase === 'supper') { g.falls.push({ t: 0, kind: g.knops[g.L - 1] }); g.L--; g.knops.length = Math.min(g.knops.length, g.L); sound.shrink(); if (!g.told.s) { g.told.s = 1; say('', 'Your spoon is a little shorter.', 2.4, 1.9); } } }

function press(what) {
  if (g.end || g.hold) { if (g.latch) release(true); return; }
  g.touched = true; g.hold = what; g.latch = false; g.held = 0; g.idle = 0; g.armed = true; sound.wake();
}
// Letting go part way is looking up.
function release(look) {
  const was = g.hold; g.hold = null; g.latch = false; if (was && look) g.looked = g.looked || (g.deed && g.deed.state === 'go' && g.mode === 'pull');
  if (!was || !look || g.end) return;
  if (was === 'me' && g.mode === 'pull') {
    const d = g.deed; spill();
    if (d && d.state === 'go' && d.q > 0.16 && g.t - g.grewAt > 1) catchDeed(d);
  } else if (was === 'them' && g.q > 0.3 && g.mode === 'offer' && g.t - g.grewAt > 1) {
    if (g.phase === 'supper') { mood('hurt', 1.8); hush(); say('them', 'Oh. I thought that was for me.', 2.2); grow('lips'); } else mood('hurt', 1.2);
  }
}
function catchDeed(d) {
  d.state = 'caught'; d.t = 0;
  mood('startled', 0.4); hush();
  const n = g.asked[d.id] = (g.asked[d.id] || 0) + 1, cv = DEEDS[d.id].cover;
  say('them', cv[(n - 1) % cv.length], 2);
  const at = g.queue.indexOf('key'); if (d.id === 'key' || at < 0) g.queue.push(d.id); else g.queue.splice(at, 0, d.id);
  sound.gasp(); grow(d.id === 'thread' ? 'eye' : d.id);
}
function spill() { if (g.p > 0.1 && g.p < 0.92 && g.load > 0.5 && g.spills.length < 40) { const b = bowlAt(); g.spills.push({ x: b.x + (Math.random() - 0.5) * 0.16, z: b.z - 0.02, r: 6 + Math.random() * 9 }); } }
function rap() {
  const d = g.deed; if (!d || !d.hand || d.state !== 'go' || d.q < 0.06 || g.rap) return false;
  g.rap = { t: 0, x: d.hand.x, z: d.hand.z }; g.hold = null; g.latch = false; sound.rap();
  hush(); d.state = 'caught'; d.t = 0; d.ow = true; mood('hurt', 1.9); say('them', g.told.ow ? 'Again?' : 'Ow.', 1.8); g.told.ow = 1;
  const at = g.queue.indexOf('key'); if (at < 0) g.queue.push(d.id); else g.queue.splice(at, 0, d.id);
  grow('shadow', 'rap'); return true;
}

const potZ = () => cam.D - Math.min(0.74, cam.D * 0.45);
const HAND = { x: 0.46, z: -0.04 };
function bowlAt() {
  const z0 = potZ(), stop = g.phase === 'far' ? 0.62 : 0.1, k = ease(g.p), zt = cam.D + 0.02;
  let z = lerp(z0 - 0.07, stop, k), x = 0.02, lift = 46 + Math.sin(k * Math.PI) * 30 - k * 40;
  if (g.mode === 'dip') lift = 46 - Math.sin(clamp(g.mt / 0.5) * Math.PI) * 40;
  if (g.q > 0) { const j = ease(g.q); z = lerp(z0 - 0.07, zt, j); lift = lerp(46, 104 * cam.G / 0.88, j); }
  if (g.rap) { const a = Math.sin(clamp(g.rap.t / 0.42) * Math.PI); z = lerp(z, g.rap.z, a); x = lerp(x, g.rap.x, a); lift = lerp(lift, g.rap.t < 0.2 ? 90 : 20, a); }
  return { x, z, lift };
}

// the evening's end can call the table back in
const aim = () => (g.end === 'fed' ? 0.35 : g.L);
function step(dt) {
  g.t += dt; g.mt += dt; g.idle += dt;
  // spring for the length of everything
  if (still.matches) { g.Lv += (aim() - g.Lv) * Math.min(1, dt * 14); }
  else { const n = 4; for (let i = 0; i < n; i++) { g.Ls += ((aim() - g.Lv) * 70 - g.Ls * 7) * dt / n; g.Lv += g.Ls * dt / n; } }
  g.Lv = clamp(g.Lv, -0.1, 7.35);
  // its own live region, so their spoken lines do not overwrite it; emptied between thefts so a repeat is read again
  if (!g.deed && theft.textContent) theft.textContent = '';
  for (const l of g.later.filter((q) => q.at <= g.t)) { g.later.splice(g.later.indexOf(l), 1); l.fn(); }
  tickLines();
  if (g.moodT > 0 && (g.moodT -= dt) <= 0) { if (g.mood === 'startled') mood('innocent', 1.5); else g.mood = null; }
  if (g.rap && (g.rap.t += dt) > 0.42) g.rap = null;
  g.gulp = Math.max(0, g.gulp - dt * 3); g.fresh = Math.max(0, (g.fresh || 0) - dt * 0.9); g.shake = Math.max(0, g.shake - dt * 2.4);
  g.pops = g.pops.filter((p) => (p.t += dt) < 1.1);
  g.chew = Math.max(0, g.chew - dt * 0.8); g.wave = Math.max(0, g.wave - dt); g.falls = g.falls.filter((q) => (q.t += dt) < 1.1);
  if (g.end) return endStep(dt);
  if (g.side) return sideStep(dt);
  if (g.ate) { g.hold = null; g.latch = false; }

  const far = g.phase === 'far', L = clamp(g.Lv, 0, 7);
  if (g.hold) g.held += dt;
  const pulling = g.hold === 'me' && !g.rap;
  if (pulling && g.offer) { accept(); }
  else if (pulling && (g.mode === 'rest' || g.mode === 'pull') && g.q <= 0) {
    if (g.mode === 'rest') { g.mode = 'pull'; sound.pull(true); }
    g.p += dt / (far ? 3.1 : 1.45 + 0.46 * L);
    if (g.p >= 1) far ? clonk() : sup();
  } else if (g.hold === 'them' && !g.rap && !g.offer && (g.p > 0 || g.mode === 'rest' || g.mode === 'offer')) {
    if (g.p > 0) { g.p = Math.max(0, g.p - dt * 1.7); if (!g.p) g.mode = 'rest'; }
    else if ((g.mode === 'rest' || g.mode === 'offer') && !(g.deed && g.deed.state !== 'go')) { g.mode = 'offer'; g.q += dt / 1.15; if (g.q >= 1) feed(); }
  } else if (g.q > 0) { g.q = Math.max(0, g.q - dt * 2.2); if (!g.q) g.mode = g.load < 0.5 ? 'back' : 'rest'; }
  if (!pulling) sound.pull(false);
  // after a mouthful the spoon goes home and fills itself
  if (g.mode === 'back') { g.p = Math.max(0, g.p - dt * (far ? 1.1 : g.load < 0.5 ? 1.9 : 2.6)); if (!g.p && !g.q) { if (g.load < 0.5) { g.mode = 'dip'; g.mt = 0; } else g.mode = 'rest'; } }
  if (g.mode === 'dip') { if (g.mt > 0.26) { if (g.load < 0.5) sound.dip(); g.load = 1; } if (g.mt > 0.5) g.mode = 'rest'; }
  if (!far) deeds(dt, pulling && g.mode === 'pull'); else farStep(dt);
  g.ears = lerp(g.ears, g.gulp > 0 ? 1 : g.offer ? 0.8 : far && g.clonks ? -0.6 : pulling ? 0.35 : 0, 1 - Math.exp(-dt * 9));
  g.lean = lerp(g.lean, 0, 1 - Math.exp(-dt * 6));
  if (g.t > 9 && !g.touched && !g.told.hint) { g.told.hint = 1; say('them', 'Do start. I will not look.', 3); }
}
// Both spoons at once, and only as far as both are held.
function sideStep(dt) {
  const q = g.side; if (g.hold) g.idle = 0;
  if (q.k < 1) { if (g.hold) { q.k = Math.min(1, q.k + dt / 2.5); if (q.k === 1) { sound.sup(4); later(0.18, () => sound.sup(2)); g.hold = null; g.latch = false; } } else if (g.idle > 5 && !g.told.side) { g.told.side = 1; say('them', 'My arm is getting tired.', 3); } }
  else if ((q.ate += dt / 2.3) >= 1) { g.side = null; g.tz = g.tzTo = 1; g.theirs = 0; g.Lv = 0.35; g.Ls = 0; g.zoom = 1; g.p = g.q = 0; finish('fed'); }
}
function sup() {
  g.p = 1; g.load = 0; g.soup--; g.sups++; g.gulp = 1; g.chew = 1; g.mode = 'back'; g.mt = 0; sound.sup(g.L);
  const n = Math.round(1 + g.L * 1.3); g.pops.push({ t: 0, s: `s${'u'.repeat(n)}p` });
  if (g.latch) { g.hold = null; g.latch = false; }
  if (g.soup <= 0) later(0.7, () => finish('rolls'));
}
function feed() {
  g.q = 1; g.load = 0; g.mode = 'fed'; g.hold = null; g.latch = false; g.soup--; g.stain = true; sound.munch();
  mood('joy', 2.4); hush();
  if (g.phase === 'supper') { say('them', ['Oh. That is good of you.', 'You do spoil me.', 'And for yourself?'][Math.min(2, g.fed)], 2.4); g.fed++; shrink(); if (g.soup <= 0) later(1.2, () => finish('rolls')); }
  else { g.fed++; g.theirs = 1; say('them', 'Oh.', 1.7); later(still.matches ? 0.9 : 1.7, () => { if (g.end) return; g.offer = true; g.tzTo = 0.2; say('them', 'Now you.', 6); }); }
}
function accept() {
  if (g.tz > 0.24) return;
  g.offer = false; g.hold = null; g.latch = false; g.gulp = 1; g.chew = 1; g.lean = 1; g.ate = (g.ate || 0) + 1; sound.sup(3); g.pops.push({ t: 0, s: 'sup' }); g.tzTo = 1; g.theirLoad = 0; hush(); mood('tender', 2.5);
  say('', 'It is very good soup.', 1.8, 0.5); later(still.matches ? 1.6 : 2.5, () => { g.side = { k: 0, ate: 0 }; g.zoom = 1; g.idle = 0; say('them', 'Together, then.', 3, 0.2); });
}

// ---------- what they do while you are not looking ----------
function deeds(dt, busy) {
  const d = g.deed; g.wait -= dt;
  if (!d) { if (busy && g.p > 0.14 && g.wait <= 0 && g.queue.length) { if (g.queue[0] === 'key' && (g.L > 0 || g.doubts > 1)) { const more = ['shadow', 'thread', 'shadow', 'thread'].find((k, i) => i >= g.extra % 2 && (g.finished[k] || 0) < 3); if (!more) return; g.extra++; g.queue.unshift(more); g.wait = 0; } const id = g.queue.shift(); g.thefts += ITEMS[id] ? 1 : 0; g.deed = { id, q: 0, t: 0, state: 'go', hand: null, walk: 0 }; theft.textContent = DEEDS[id].start; } return; }
  const it = g.items[d.id], home = { x: DEEDS[d.id].side ? DEEDS[d.id].side * 0.45 : 0.4, z: cam.D - 0.12 };
  d.t += dt;
  if (d.state === 'go' && busy) { d.q = Math.min(1, d.q + dt / (1.02 + 0.32 * g.L)); d.walk += dt * 13; if (it) sound.step(d.walk); if (d.q >= 1) { d.state = it ? 'grab' : 'show'; d.t = 0; if (it) sound.grab(); } }
  if (d.state === 'caught') { d.q = Math.max(0, d.q - dt * (d.ow ? 2.4 : d.t < 0.75 ? 0 : 1.7)); if (!d.q) { g.deed = null; g.wait = 0.25; return; } }
  if (it) {
    const k = ease(d.q), goal = { x: it.x, z: it.z + 0.07 };
    if (d.state === 'grab') { const j = ease(d.t / 0.7); d.hand = { x: lerp(goal.x, home.x * 0.4, j), z: lerp(goal.z, cam.D - 0.05, j), pose: 1, lift: Math.sin(j * 3.1) * 40 + j * 40, item: d.id }; it.on = false; if (d.t > 0.7) { d.state = d.id === 'key' ? 'pocket' : 'mend'; d.t = 0; if (d.id === 'key') { mood('sly', 3); hush(); say('them', DEEDS.key.after, 2.6); } else mood('tender', 2.4); } }
    else if (d.state === 'pocket') { d.hand = null; if (d.t > 1.7) finish('step'); }
    else if (d.state === 'mend') { d.hand = { x: home.x * 0.4 + Math.sin(d.t * 22) * 0.02, z: cam.D - 0.05, pose: 1, lift: 60, item: d.id }; it.done = d.t > 0.55; if (d.t > 0.8) { d.state = 'give'; d.t = 0; hush(); say('them', DEEDS[d.id].after, 2.7); } }
    else if (d.state === 'give') { const j = ease(d.t / 0.65); if (d.t < 0.65) d.hand = { x: lerp(home.x * 0.4, goal.x, j), z: lerp(cam.D - 0.05, goal.z, j), pose: 1, lift: 40 * (1 - j) + 30 * Math.sin(j * 3.1), item: d.id }; else { it.on = true; const o = ease((d.t - 0.65) / 0.5); d.hand = { x: lerp(goal.x, home.x, o), z: lerp(goal.z, home.z, o), pose: 0, lift: 10 }; if (d.t > 1.15) { shrink(); g.deed = null; g.wait = 0.1; } } }
    else d.hand = { x: lerp(home.x, goal.x, k) + (d.state === 'go' ? Math.sin(d.walk * 0.5) * 0.02 : 0), z: lerp(home.z, goal.z, k), pose: 0, walk: d.state === 'go' ? d.walk : null, lift: d.state === 'go' && busy ? Math.abs(Math.sin(d.walk)) * 5 : 0 };
  } else if (d.state === 'show') {
    if (d.nth === undefined) { hush(); d.nth = g.finished[d.id] || 0; g.finished[d.id] = d.nth + 1; say('them', DEEDS[d.id].after[Math.min(2, d.nth)], 2.7); mood(d.id === 'shadow' && d.nth === 2 ? 'innocent' : 'joy', 2); }
    if (d.id === 'thread') { g.threadUp = clamp(Math.min(d.t * 5, (2.2 - d.t) * 4)); d.q = Math.max(0, 1 - ease(d.t / 0.5)); } else { d.q = Math.max(0, 1 - ease(d.t / 0.35)); g.rabbit = clamp(Math.min(d.t * 4, (2.4 - d.t) * 4)); }
    if (d.t > 2.4) { g.threadUp = g.rabbit = 0; shrink(); g.deed = null; g.wait = 0.1; }
  }
}

// ---------- the far end of the evening ----------
function clonk() {
  g.p = 1; g.mode = 'back'; g.hold = null; g.latch = false; g.shake = 1.6; g.spills.push({ x: 0.03, z: 0.55, r: 13 }); sound.clonk();
  if (g.fed) return; g.clonks++; hush();
  if (g.clonks === 1) { say('', 'The other end has met the wall behind you.', 2.8); later(2.3, () => { g.theirs = 1; sound.grow(5); }); say('them', 'Ah. We have had the same advice.', 3.4, 3.3); }
  if (g.clonks === 2) { g.tryT = 0.01; say('them', 'Mine does it too.', 2.2, 1.5); say('them', 'It does reach me, you know.', 3.6, 4); later(4, () => mood('hopeful', 5)); }
  if (g.clonks >= 3) finish('alone');
}
function farStep(dt) {
  if (g.tryT) { g.tryT += dt; const k = g.tryT; g.tzTo = k < 0.9 ? cam.D - 1.6 : 1; if (k > 0.8 && !g.tryK) { g.tryK = 1; g.shake = 0.7; sound.clonk(0.5); mood('startled', 0.4); } if (k > 1.6) g.tryT = 0; }
  g.tz = lerp(g.tz, g.tzTo, 1 - Math.exp(-dt * 5));
  if (!g.offer && g.tzTo === 1) g.theirLoad = 1;
  if (g.idle > 9 && g.clonks && !g.fed && !g.hinted) { g.hinted = true; mood('hopeful', 5); say('them', 'It does reach me, you know.', 3.6); }
  if (g.mode === 'fed' && g.mt > 0) { g.mode = 'back'; }
}

// ---------- endings ----------
const FIN = {
  step: ['You are on the step with a teaspoon.', 'They have your hat, your key and the rest of the soup.'],
  alone: ['They lifted their hat. It was too far to see.', 'They left you something. You cannot reach it.'],
  rolls: ['They lifted their hat to say good night.', 'Two bread rolls. You were nearly right.'],
  fed: ['They took off their hat at the table.', 'Horns, then. Somebody has knitted them covers.'],
};
function finish(id) {
  if (g.end) return;
  g.end = id; g.et = 0; g.hold = null; g.latch = false; g.offer = false; g.moodT = 0; g.mood = null; g.deed = null; g.threadUp = g.rabbit = 0; hush(); sound.pull(false);
  $('me').disabled = $('them').disabled = true;
  if (id === 'rolls') say('them', 'Well. That was the soup.', 1.4); if (id === 'alone') say('them', 'I should be going.', 1.5); if (id === 'fed') say('them', 'May I?', 1.4);
  if (id === 'step') { g.line = null; sayEl.className = ''; sound.door(); }
}
function endStep(dt) {
  g.et += dt; const t = g.et, E = g.end;
  g.p = Math.max(0, g.p - dt * 1.5); g.q = Math.max(0, g.q - dt * 2); g.lean = lerp(g.lean, 0, dt * 5); g.ears = lerp(g.ears, E === 'fed' ? 0.7 : E === 'alone' ? -0.8 : 0.2, dt * 4);
  let last = 3.4;
  g.free = g.free ? lerp(g.free, h - (endEl.hidden ? Math.min(300, h * 0.42) : endEl.offsetHeight), endEl.hidden ? 1 : 1 - Math.exp(-dt * 8)) : h - Math.min(300, h * 0.42);
  if (E === 'rolls') { g.hatLift = ease((t - 1.5) / 0.7); if (t > 1.5) g.under = 'rolls'; last = 3.3; if (t > 1.6 && !g.told.tada) { g.told.tada = 1; sound.tada(); } }
  if (E === 'fed') { g.tz = lerp(g.tz, 1, dt * 4); if (g.Lv < 2.5) g.theirs = 0; g.hatLift = ease((t - 1.6) / 0.8); if (t > 1.6) g.under = 'horns'; last = 4.4; if (t > 1.9 && !g.told.tada) { g.told.tada = 1; g.shake = 0.4; sound.shrink(8); } }
  if (E === 'alone') {
    g.hatLift = ease((t - 1.6) / 0.5) * (1 - ease((t - 2.9) / 0.5)); g.under = t > 1.6 && t < 3.4 ? 'horns' : 'none';
    g.door = ease((t - 3.2) / 0.5) * (1 - ease((t - 6.1) / 0.4)); g.gx = ease((t - 3.7) / 1.9); g.parcel = t > 3.8; last = 9; if (t > 6.6) g.q = Math.min(0.3, g.q + dt * (2 + 0.55)); if (t > 6.6 && t < 8.2) g.q = Math.min(g.q, 0.3 * ease((t - 6.6) / 1.5));
    if (t > 6.2 && !g.told.shut) { g.told.shut = 1; sound.door(); }
  }
  if (E === 'step') last = 2.6;
  if (t > last && endEl.hidden) showEnd();
}
function showEnd() {
  const E = g.end; seen.add(E); evenings++;
  try { localStorage.setItem('long-spoon-evenings', JSON.stringify([...seen])); } catch { /* private window */ }
  g.line = null; sayEl.className = '';
  $('fin').textContent = FIN[E][0]; $('fin2').textContent = FIN[E][1];
  const n = g.best + 1, text = R.WORDS.slice(0, n).join(' ').toLowerCase();
  $('cap').textContent = n === 8 ? 'Your spoon, at its longest. The words are Shakespeare’s, from The Comedy of Errors.' : 'Your spoon, at its longest.';
  $('keep').setAttribute('aria-label', `A spoon engraved: ${text}`);
  $('pegs').innerHTML = ['step', 'rolls', 'alone', 'fed'].map((k) => `<li>${peg(k, seen.has(k))}</li>`).join('') + `<li aria-hidden="true">${seen.size} of 4</li>`;
  endEl.hidden = false; againDown = false; drawKeepsake($('keep'), n, g.bestKnops); $('fin').focus({ preventScroll: true }); live.textContent = '';
}
// a finger that was already down when the evening ended is not asking for another
let againDown = false; $('again').addEventListener('pointerdown', () => { againDown = true; });
$('again').addEventListener('click', (e) => { if (e.detail && !againDown) return; fresh(); if (document.activeElement === document.body || endEl.contains(document.activeElement)) $('me').focus({ preventScroll: true }); });

// ---------- drawing ----------
let cam;
const ptr = { x: 0, y: 0 };
function guestFace(dt) {
  const f = { ...face('polite') }, d = g.deed; let m = g.mood;
  if (!m) { if (g.end === 'fed') m = g.et > 2.2 ? 'tender' : 'polite'; else if (g.end === 'alone') m = 'hurt'; else if (g.end === 'rolls') m = g.et > 1.4 ? 'joy' : 'polite'; else if (g.q > 0.62 || g.mode === 'fed') m = 'eating'; else if (g.q > 0.02) m = 'hopeful'; else if (d && d.state === 'go') m = g.mode === 'pull' && g.hold ? 'sly' : 'innocent'; else if (g.phase === 'far') m = g.offer ? 'tender' : g.clonks ? 'hungry' : 'polite'; else if (g.L > 4) m = 'hurt'; else m = 'polite'; }
  Object.assign(f, face(m));
  if (m === 'sly' && d) { const i = g.items[d.id]; f.px = i ? i.x * 1.3 : 0; f.py = 0.9; }
  if (m === 'polite' || m === 'hungry') { f.px = g.mode === 'pull' ? 0 : clamp((ptr.x - w / 2) / w * 1.4, -0.8, 0.8); f.py += g.mode === 'pull' ? 0.7 : 0.15; }
  const loom = d && d.id === 'thread' ? ease(d.q) : 0;
  if (loom && d.state !== 'show') { f.dy += loom * 78; f.open = Math.max(f.open, 0.8 + loom * 0.4); f.px = 0; f.py = 0.35; }
  const b = still.matches ? 0 : (g.t * 0.27) % 1; if (b > 0.965 && f.joy < 0.5 && m !== 'startled') f.open = 0.06;
  const k = still.matches ? 1 - Math.exp(-dt * 30) : 1 - Math.exp(-dt * (m === 'startled' ? 26 : b > 0.965 ? 30 : 13));
  for (const n in f) g.f[n] = lerp(g.f[n], f[n], k);
  return loom;
}
function draw(dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (g.end === 'step') { drawStep(c, w, h, g, still.matches); return; }
  if (g.side) { drawSide(c, w, h, g.side.k, clamp(g.side.ate), still.matches ? 0.4 : g.t, g.stain); return; }
  const shake = still.matches ? 0 : g.shake * g.shake * 5;
  c.save(); c.translate(Math.sin(g.t * 71) * shake, Math.cos(g.t * 83) * shake);
  cam = R.camera(w, h, g.Lv, capY);
  const v = cam, loom = guestFace(dt), f = { ...g.f }, d = g.deed;
  f.gape = Math.max(0, f.gape); if (g.mood === 'joy' && g.mode !== 'rest') f.dy += Math.sin(g.t * 18) * 3 * cut.w;
  const zoomTo = g.end === 'alone' && g.et > 6.3 ? 2.5 : g.phase !== 'far' || g.end || g.offer ? 1 : g.q > 0.04 || (g.mood === 'joy' && g.fed) ? 1 + 1.9 * (g.q > 0.04 ? ease(g.q * 1.5) : 1) : g.tryT || (g.clonks === 1 && !g.fed && g.theirs && g.mode === 'rest' && g.line && !g.hold) ? 1.75 : 1;
  const clear = g.end ? 9 : Math.max(1, (h * 0.46 - capY - 6) / (345 * v.U * v.s1 * v.G));   // no closer than the caption allows
  g.zoom = lerp(g.zoom || 1, Math.min(zoomTo, clear), still.matches ? 1 : 1 - Math.exp(-dt * 4.5));
  if (g.zoom > 1.002) { const gy = v.far - 170 * v.U * v.s1 * v.G; c.translate(v.cx, lerp(gy, g.end ? Math.min(h * 0.42, g.free * 0.62) : h * 0.46, clamp((g.zoom - 1) / (Math.min(clear, 2.9) - 1 || 1)))); c.scale(g.zoom, g.zoom); c.translate(-v.cx, -gy); }
  const lift = g.hatLift; f.hatY -= lift * 104; f.hatTilt += lift * 0.34;
  const st = { pull: g.hold === 'me' ? g.p : 0, shadow: d && d.id === 'shadow' ? ease(d.q) : 0, doorOpen: g.door, hatOnPeg: true, under: g.under, spills: g.spills };
  R.drawRoom(c, v, st);
  if (g.gx < 1) R.drawShadow(c, v, f, st);
  if (g.rabbit) R.drawPuppet(c, v, g.rabbit, (d && d.nth) || 0);
  if (g.theirs && g.gx < 0.02) theirSpoon(v, true);
  const gu = v.U * v.s1 * v.G * (1 + loom * 0.7), gx = g.gx * (st.doorX - v.cx), hop = g.gx > 0 && g.gx < 1 ? Math.abs(Math.sin(g.gx * 22)) * 9 : 0;
  const guest = () => { if (g.gx >= 0.999) return; c.save(); c.translate(v.cx + gx, v.far - hop * gu + g.gx * 14 * gu); c.scale(gu * (1 - g.gx * 0.12), gu * (1 - g.gx * 0.12)); c.rotate(g.gx > 0 && g.gx < 1 ? Math.sin(g.gx * 44) * 0.05 : 0); drawGuest(c, f, { under: g.under, breath: still.matches ? 0 : Math.sin(g.t * 1.9), stain: g.stain, noChair: g.gx > 0 }); c.restore(); };
  if (g.gx > 0) { c.save(); c.translate(v.cx, v.far); c.scale(gu, gu); fill(c, INK, [[-118, 10, 1], [-124, -190], [-96, -214], [96, -214], [124, -190], [118, 10, 1]], 2, 1); c.restore(); }
  if (loom < 0.02) guest();
  if (g.parcel) R.drawThing(c, v, 'parcel', 0, v.D - 0.02, { held: true, lift: 96, k: v.G * 1.1 });
  R.drawTable(c, v, st);
  if (loom >= 0.02) guest();
  // things on the table, far to near
  const zp = potZ();
  const list = [];
  for (let i = 0; i < 9; i++) { const z = 1.5 + i * 1.25; if (z < v.D - 1.1) list.push([z, () => R.drawThing(c, v, 'candle', i % 2 ? -0.42 : 0.42, z, { t: still.matches ? 0 : g.t, sh: 24 })]); }
  list.push([v.D - 0.2, () => R.drawThing(c, v, 'salt', 0.72, v.D - 0.2, { sh: 14 })]);
  list.push([zp, () => { if (!g.parcel && g.soup > 2) R.drawSteam(c, v, zp, still.matches ? 1 : g.t, clamp(g.soup / 8)); R.drawPot(c, v, zp, clamp(g.soup / POT), still.matches ? 0 : g.t); }]);
  list.push([ITEMS.roll.z + 0.02, () => R.drawThing(c, v, 'plate', ITEMS.roll.x, ITEMS.roll.z, { sh: 56 })]);
  for (const n in g.items) { const it = g.items[n]; if (it.on) list.push([it.z, () => R.drawThing(c, v, n, it.x, it.z, { done: it.done })]); }
  // hands
  const rest = (s) => { if (g.gx > 0) return; R.drawArm(c, v, s, { x: s * 0.52, z: v.D - 0.1, pose: 0.25 }, { dx: f.dx }); };
  const hat = lift > 0.02 && g.gx < 0.02, wave = clamp(g.wave * 3), up = hat || g.threadUp > 0.05 || g.rabbit > 0.05 || wave > 0.05;
  const hs = d && d.hand ? DEEDS[d.id].side : 0;
  if (g.gx === 0) list.push([v.D - 0.14, () => { if (hs !== -1) rest(-1); if (hs !== 1 && !up) rest(1); }]);
  if (d && d.hand) list.push([Math.min(d.hand.z, d.hand.z), () => { R.drawArm(c, v, hs, d.hand); if (d.hand.item) R.drawThing(c, v, d.hand.item, d.hand.x, d.hand.z - 0.03, { lift: d.hand.lift + 8, done: g.items[d.hand.item].done, held: true }); }]);
  list.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
  if (up) {
    const su = gu * 0.95, a = hat ? { sx: v.cx + (108 + lift * 4) * gu, sy: v.far - (336 + lift * 78) * gu, su } : wave ? { sx: v.cx + (170 + (still.matches ? 0 : Math.sin(g.t * 9) * 26)) * gu, sy: v.far - (90 + 230 * wave) * gu, su } : { sx: v.cx + 178 * gu, sy: v.far - (120 + 120 * Math.max(g.threadUp, g.rabbit)) * gu, su };
    raised(v, a, gu); if (!hat && g.threadUp) { c.save(); c.translate(a.sx, a.sy - 34 * gu); c.scale(gu, gu); found((d && d.nth) || 0); c.restore(); }
  }
  if (g.theirs && g.gx < 0.02) theirSpoon(v, false);
  // you
  const y = { chew: Math.min(1, g.chew * 1.6), t: g.t, ears: g.ears, gulp: Math.sin(g.gulp * Math.PI) , lean: Math.sin(g.lean * Math.PI) };
  R.drawYou(c, v, { ...y, part: 'coat' });
  const b = bowlAt(), len = zp + 0.32, wob = still.matches || g.mode !== 'pull' || !g.hold ? 0 : Math.sin(g.t * 11) * 0.006 * (1 + g.Lv);
  const hand = { x: HAND.x + wob, z: HAND.z };
  R.drawSpoon(c, v, b, hand, len, clamp(Math.min(g.Lv, g.end ? 7 : Math.max(g.L, 0)), 0, 7), g.knops, g.load, { t: still.matches ? 0 : g.t, fresh: g.fresh });
  R.drawFist(c, v, hand, g);
  R.drawYou(c, v, y);
  // the word it makes; where a low caption would hide it, it pops just above instead, and stays there
  const under = sayEl.classList.contains('low') ? sayEl.offsetTop : 0;
  for (const p of g.pops) { const k = clamp(p.t / 1.1), u = v.U; c.save(); c.font = `900 ${66 * u}px "Londrina Solid", sans-serif`; c.textAlign = 'center'; const m = c.measureText(p.s), fit = Math.min(1, v.w * 0.86 / m.width); if (under) p.up = Math.max(p.up || 0, v.h * 0.845 + Math.max(m.actualBoundingBoxDescent, m.width * 0.035) * fit + 6 * u + 6 - under); c.translate(v.cx - 6 * u, v.h * 0.845 - (p.up || 0) - ease(Math.min(1, k * 2)) * 34 * u); c.rotate(-0.07); const s = fit * (k < 0.15 ? 0.6 + k * 2.7 : k > 0.82 ? Math.max(0.02, (1 - k) / 0.18) : 1); c.scale(s, s); c.lineWidth = 12 * u; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(p.s, 0, 0); c.fillStyle = C.soup; c.fillText(p.s, 0, 0); c.restore(); }
  // a doubt withdrawn drops off the spoon
  for (const q of g.falls) { const k = q.t / 1.1, u = v.U; c.save(); c.translate(v.x(0.34, 0.3) + k * 190 * u, v.y(0.3) - Math.sin(Math.min(1, k * 1.3) * Math.PI) * 90 * u + k * k * 240 * u); c.rotate(k * 7); R.knop(c, 0, 0, u * 1.05, q.kind); c.restore(); }
  if (!g.touched && !g.end && g.t > 0.8) cue(v, 'hold', null);
  if (!g.looked && !g.doubts && g.thefts > 1 && d && d.hand && d.state === 'go' && g.hold === 'me' && g.mode === 'pull') cue(v, 'let go', R.flatAt(v, d.hand.x, d.hand.z));
  c.restore();
}
// One word until the first mouthful, and two for whoever has not yet looked up.
function cue(v, word, to) {
  const u = v.U, k = still.matches ? 0 : (Math.sin(g.t * 3.4) + 1) / 2, x = to && to.x < v.cx ? Math.max(v.x(-0.66, 0.2), 54 * u) : Math.min(v.x(0.72, 0.3), v.w - 40 * u), y = Math.max(to && to.x < v.cx ? v.y(0.27) + 62 * u : v.y(0.33), to ? Math.min(to.y + 118 * u, v.h - 120 * u) : 0) + k * 7 * u;
  c.save(); c.translate(x, y); c.font = `900 ${31 * u}px "Londrina Solid", sans-serif`; c.textAlign = 'center'; c.fillStyle = C.white; c.lineWidth = 7 * u; c.lineJoin = 'round'; if (to) { c.strokeStyle = INK; c.strokeText(word, 0, 0); } c.fillText(word, 0, 0);
  if (to) { c.translate(0, -11 * u); const a = Math.atan2(to.y - y, to.x - x) - Math.PI / 2; c.rotate(a); c.translate(0, Math.abs(Math.sin(a)) * 30 * u + 6 * u); }
  c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 13 * u); c.lineTo(0, 38 * u); c.moveTo(-10 * u, 27 * u); c.lineTo(0, 38 * u); c.lineTo(10 * u, 27 * u);
  if (to) { c.strokeStyle = INK; c.lineWidth = 12 * u; c.stroke(); } c.strokeStyle = C.white; c.lineWidth = 5.5 * u; c.stroke(); c.restore();
}
// What was on your shoulder.
function found(n) {
  if (n === 1) { oval(c, INK, 6, 2, 21); oval(c, C.gold, 6, 0, 18); for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) oval(c, INK, 6 + x, y, 2.8); return; }
  if (n === 2) { fill(c, C.crumb, [[-14, -4], [-4, -20], [14, -16], [20, 2], [8, 16], [-10, 12]], 1, 150); for (const [x, y] of [[-2, -6], [9, -4], [2, 6]]) oval(c, '#d98a2b', x, y, 3); return; }
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(24, 10, 20, 44, 0, 40); c.bezierCurveTo(-20, 36, 4, 70, 22, 84); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#12939a'; c.stroke();
}
function raised(v, a, gu) {
  const sh = [v.cx + 128 * gu, v.far - 62 * gu], el = [v.cx + 236 * gu, v.far - 130 * gu], wr = [a.sx + 4 * gu, a.sy + 30 * gu];
  limb(c, C.suit, sh, el, wr, 62 * gu, 44 * gu); c.save(); c.translate(a.sx, a.sy); c.rotate(-0.15); c.scale(1, -1); drawHand(c, a.su, { pose: 0.25, flip: -1 }); c.restore();
}
function theirSpoon(v, behind) {
  const D = v.D, hx = -0.5, zb = g.tz, bx = g.tz < 0.6 ? lerp(0, -0.3, (g.tz - 0.2) / 0.4) : -0.3, P = (z) => { const k = (z - zb) / (D - 0.1 - zb), s = v.S(z), up = clamp(k) * 40 * v.U * v.s1 * (z > D ? 1 + (z - D) * 1.6 : 1) + (z < D ? 26 * v.U * s * Math.sin(clamp(k) * 3.1) * 0.6 : 0); return [v.x(lerp(bx, hx, k), z), v.y(z) - up, s]; };
  const a = behind ? D - 0.05 : zb, b = behind ? D + 0.72 : D - 0.05, pts = []; for (let i = 0; i <= 20; i++) pts.push(P(lerp(a, b, i / 20)));
  const wd = (s) => Math.max(1.8, 9.5 * v.U * s);
  R.poly(c, C.silverDark, [...pts.map((p) => [p[0] - wd(p[2]), p[1]]), ...pts.slice().reverse().map((p) => [p[0] + wd(p[2]), p[1]])]);
  R.poly(c, C.silver, [...pts.map((p) => [p[0] - wd(p[2]), p[1]]), ...pts.slice().reverse().map((p) => [p[0] + wd(p[2]) * 0.4, p[1]])]);
  if (behind) return;
  for (let i = 1; i < 8; i++) { const p = P(lerp(zb, D, Math.pow(i / 8, 1.3))); oval(c, C.silver, p[0], p[1], wd(p[2]) * 1.8, wd(p[2]) * 1.5); }
  const p = P(zb), q = P(zb + 0.04); R.bowl(c, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), v.U * p[2], g.theirLoad ?? 1, still.matches ? 0 : g.t);
  c.save(); const hh = P(D - 0.12); c.translate(hh[0], hh[1]); drawHand(c, v.U * v.s1 * v.G, { pose: 1 }); c.restore();
}

// ---------- hands on ----------
function hitHand(x, y) { const d = g.deed; if (!d || !d.hand || d.state !== 'go') return false; const q = R.flatAt(cam, d.hand.x, d.hand.z); return Math.hypot(x - q.x, y - q.y + 14 * q.u) < Math.max(34, 52 * q.u); }
let owner = null;   // the finger that is holding; any other is a guest
for (const id of ['me', 'them']) {
  const el = $(id);
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return; const b = view.getBoundingClientRect();
    if (hitHand(e.clientX - b.left, e.clientY - b.top) && rap()) return;
    if (owner && g.hold && !g.latch) return;
    if (g.latch) { release(true); return; }
    owner = { id: e.pointerId, t: performance.now() }; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    press(id);
  });
  const up = (e) => { if (!owner || e.pointerId !== owner.id) return; const short = performance.now() - owner.t < 230; owner = null; if (e.type === 'pointercancel') return release(false); if (short && g.hold) g.latch = true; else release(true); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => { if (e.detail === 0 && !keyDown) { if (g.latch) release(true); else { press(id); g.latch = true; } } });
}
let keyDown = null;
const keyFor = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return null; const a = document.activeElement; if (e.key === 'ArrowDown') return 'me'; if (e.key === 'ArrowUp') return 'them'; if (e.key === ' ' || e.key === 'Enter') return a === $('them') ? 'them' : a === $('me') || a === document.body ? 'me' : null; return null; };
addEventListener('keydown', (e) => {
  if (g.end) return;
  if ((e.key === 'x' || e.key === 'X') && !e.repeat) { rap(); return; }
  const k = keyFor(e); if (!k) return; e.preventDefault(); if (e.repeat || keyDown) return;
  keyDown = { k: e.key, t: performance.now() }; if (g.latch) { release(true); keyDown.t = 0; } else press(k);
});
addEventListener('keyup', (e) => { if (!keyDown || e.key !== keyDown.k) return; e.preventDefault(); const t = keyDown.t; keyDown = null; if (!t) return; if (performance.now() - t < 230 && g.hold) g.latch = true; else release(true); });
const drop = () => { keyDown = owner = null; release(false); };
addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); sound.rest(); } });
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });

const snd = $('sound');
snd.addEventListener('click', async () => { const on = await sound.toggle(); snd.setAttribute('aria-pressed', on); snd.textContent = on ? 'Sound: on' : 'Sound: off'; });

function size() {
  const b = view.getBoundingClientRect(); w = b.width; h = b.height; dpr = Math.min(2, devicePixelRatio || 1); ptr.x = w / 2;
  view.width = Math.round(w * dpr); view.height = Math.round(h * dpr); const was = sayEl.className; sayEl.className = ''; const top = getComputedStyle(sayEl); capY = parseFloat(top.top) + parseFloat(top.fontSize) * 1.5; sayEl.className = was; cam = R.camera(w, h, g ? g.Lv : 1, capY);
  if (g && !endEl.hidden) drawKeepsake($('keep'), g.best + 1, g.bestKnops);
}
fresh(); size(); addEventListener('resize', size);
let last = 0, boil = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; now += dt;
  if (!still.matches && (boil += dt) > 0.17) { boil = 0; cut.seed = (cut.seed + 1) % 6; }
  cut.w = still.matches ? 0.6 : 1;
  step(dt); draw(dt); requestAnimationFrame(frame);
}
document.fonts.load('900 20px "Londrina Solid"').finally(() => requestAnimationFrame(frame));
// for the checks: read-only view of the evening
window.longSpoon = { get state() { return { phase: g.phase, L: g.L, soup: g.soup, sups: g.sups, end: g.end, done: !endEl.hidden, deed: g.deed && { id: g.deed.id, q: +g.deed.q.toFixed(2), state: g.deed.state }, mode: g.mode, p: +g.p.toFixed(2), clonks: g.clonks, fed: g.fed, offer: g.offer && g.tz < 0.24, side: g.side && +g.side.k.toFixed(2), line: g.line && g.line.text }; } };
