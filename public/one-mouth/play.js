// One mouth: hold for the s, pull open for the vowel, let go for the p.
import { el, glyph, ink, place } from './glyphs.js?v=96192cf3';
import { createMouth, halfWidth } from './lips.js?v=96192cf3';
import { COLORS, SEND_LIMIT, compose, justify, liveLetters, pack, poster, quantize, unpack, vowelAt } from './score.js?v=96192cf3';
import * as sound from './audio.js?v=96192cf3';
import { FRAME, V_LIMIT, chew } from './voice.js?v=96192cf3';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), score = $('score'), list = $('words'), hint = $('hint'), say = $('say');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

const OPEN_AT = .12;         // jaw this far down and the s turns into a vowel

// ---------- the stage ----------
const art = el('g', {}, stage);
const bigS = el('g', {}, art), bigP = el('g', {}, art);
const mouthAt = el('g', {}, art);
const mouth = createMouth(mouthAt);
const spray = el('g', {}, art);
let box = { w: 0, h: 0, k: 1, cx: 0, cy: 0 }, letterS, letterP;

function bigLetter(parent, ch, h) {
  parent.textContent = '';
  const { d, w } = glyph(ch, h, .5);
  const g = el('g', {}, parent);
  ink(el('g', { transform: `translate(${-w / 2} ${h / 2})` }, g), d, h, '#ffe14d', 1.12);
  return g;
}

function layout() {
  const { width: w, height: h } = stage.getBoundingClientRect();
  if (!w || !h) return;
  stage.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const narrow = w < 700;
  box = narrow
    ? { w, h, narrow, k: Math.min(w / 780, h / 600), cx: w / 2, cy: h * .34 }
    : { w, h, narrow, k: Math.min(w * .6 / 640, h / 500), cx: w / 2, cy: h * .4 };
  const size = narrow ? Math.min(w * .2, h * .24) : Math.min(h * .46, w * .15);
  letterS = bigLetter(bigS, 's', size);
  letterP = bigLetter(bigP, 'p', size);
  box.size = size;
  box.sx = w * .11;
  box.px = w * .885;
  box.ly = box.cy - size * .04;
}

// ---------- performing ----------
const rest = { spread: .5, open: 0 };
const target = { ...rest }, now = { ...rest };
let take = null;              // the mouthful in progress
let feed = 0, gone = 0;       // the spoon: how far in, and how far off
let snapAt = -1e4, broth = 1, phase = 0;
const drops = [];
const entries = [];
let react = null, stain = 0;
let show = null;              // the score being said back
let swallowedScore = null;    // kept until the next mouthful, in case it was a mistake

const unit = () => clamp(score.clientWidth * .043, 27, 56);
const slurping = (t) => t.slurp || t.turns >= 4;

// ---------- words on the page ----------
const measure = () => {
  const css = getComputedStyle(score);
  return score.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
};

// one group for each letter, so that the page can move and light them singly
function inkLetters(svg, set, color) {
  svg.textContent = '';
  return set.map((l) => {
    const g = el('g', {}, svg);
    const body = el('g', { class: 'ink' }, g);
    ink(body, glyph(l.ch, l.h, l.spread).d, l.h, color);
    return { g, body, at: l.at };
  });
}

// put the letters of one mouthful where its row wants them
function arrange(svg, nodes, set, part, row) {
  const tall = row.bottom - row.top, lead = tall * .86;
  let n = 0;
  part.lines.forEach((line, j) => {
    for (const { l, w, x, y } of line.items) {
      nodes[n++].g.setAttribute('transform', `translate(${x.toFixed(1)} ${(j * lead + y - row.top).toFixed(1)}) rotate(${l.rot || 0} ${(w / 2).toFixed(1)} ${(-l.h / 2).toFixed(1)})`);
    }
  });
  const h = tall + (part.lines.length - 1) * lead;
  svg.setAttribute('viewBox', `0 0 ${part.width.toFixed(1)} ${h.toFixed(1)}`);
  svg.setAttribute('width', (part.width * row.k).toFixed(1));
  svg.setAttribute('height', (h * row.k).toFixed(1));
}

// the newest mouthful is set large, on a line of its own
function setLarge(svg, nodes, set, wide) {
  const k = unit() / 100, laid = place(set);
  const big = clamp(Math.min(score.clientHeight * .36 / ((laid.bottom - laid.top) * k), Math.max(1, wide / (laid.width * k))), score.clientHeight < 220 ? .35 : .8, 2);
  const [row] = justify([set], wide, k * big, 0, k * .7);
  row.k = Math.min(row.k, k * big);
  arrange(svg, nodes, set, row.parts[0], row);
}

// while it is being made a word keeps one size, and runs on to a new line when it must
function setLive(svg, nodes, set, wide) {
  // never taller than the room there is for it
  const k = Math.min(unit() * (wide < 600 ? 1.25 : 1.7), Math.max(14, (score.clientHeight - 20) / 2.6)) / 100;
  const lines = [];
  let from = 0;
  for (let j = 2; j <= set.length; j++) {
    if (place(set.slice(from, j)).width * k > wide) { lines.push(place(set.slice(from, j - 1))); from = j - 1; }
  }
  lines.push(place(set.slice(from)));
  const row = { k, top: Math.min(-125, ...lines.map((l) => l.top)), bottom: Math.max(70, ...lines.map((l) => l.bottom)) };
  arrange(svg, nodes, set, { lines, width: wide / k }, row);
}

// older mouthfuls fill their rows from edge to edge and shrink as they gather,
// so that they all stay in view for as long as they can
function fit() {
  const wide = measure() - 1;
  if (wide <= 0 || !entries.length && !take) return;
  const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
  const newest = take ? null : entries[entries.length - 1];
  for (const e of entries) e.fig.classList.toggle('latest', e === newest);
  if (newest) setLarge(newest.svg, newest.nodes, newest.set, wide);
  const old = newest ? entries.slice(0, -1) : entries;
  const room = score.clientHeight - 24;
  for (const zoom of [1, .84, .7, .58, .48, .4]) {
    for (const row of justify(old.map((e) => e.set), wide, unit() * zoom / 100, gap, unit() * .34 / 100)) {
      for (const part of row.parts) { const e = old[part.i]; arrange(e.svg, e.nodes, e.set, part, row); }
    }
    if (list.offsetHeight <= room) break;
  }
  // the newest is at the foot; an unopened gift is never scrolled past its heading
  if (!show) score.scrollTop = sealed() ? Math.min(score.scrollHeight, giftTop()) : score.scrollHeight;
}

function figure() {
  const fig = document.createElement('figure');
  const svg = el('svg', { 'aria-hidden': 'true' });
  const cap = document.createElement('figcaption');
  cap.textContent = '\u00a0';
  fig.append(svg, cap);
  list.append(fig);
  return { fig, svg, cap };
}

function enter(entry, { fig, svg, cap } = figure()) {
  fig.className = 'done';
  cap.innerHTML = '<b></b> <span></span>';
  cap.querySelector('b').textContent = `${entry.word}, ${entry.secs} s.`;
  cap.querySelector('span').textContent = entry.note;
  fig.setAttribute('role', 'listitem');
  fig.setAttribute('aria-label', `${entry.word}, ${entry.secs} seconds. ${entry.note}`);
  Object.assign(entry, { fig, svg, nodes: inkLetters(svg, entry.set, entry.color) });
  entries.push(entry);
  document.body.classList.add('performed');
}

const newEntry = (data) => compose(data, entries.length, entries.every((e) => e.word === 'sp'));

const sealed = () => document.body.classList.contains('sealed');
function unseal() {
  if (!sealed()) return;
  document.body.classList.remove('sealed', 'tight');
  $('gift').hidden = true;
  fit();
  tools();
}

function tools() {
  $('undo').hidden = !swallowedScore || !!entries.length || !!take || !!show;
  // only a keyboard user needs their focus carried over
  const held = $('tools').contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  $('tools').hidden = !entries.length || !!take || sealed();
  $('rinse').disabled = !entries.length;
  $('chorus').hidden = entries.length < 2 || show?.kind === 'say';
  $('recite').hidden = show?.kind === 'chorus';
  $('recite').textContent = show?.kind === 'say' ? 'stop' : 'say it back';
  $('chorus').textContent = show?.kind === 'chorus' ? 'stop' : 'all at once';
  if (held && $('tools').hidden) stage.focus({ preventScroll: true });
  fitOpening();
}

// a very short screen draws the opening together, only where it would not otherwise all show
function fitOpening() {
  const opening = score.querySelector('.opening');
  if (!opening.offsetParent) return;
  document.body.classList.remove('snug');
  document.body.classList.toggle('snug', opening.offsetTop + opening.offsetHeight > score.clientHeight + 1);
}

// the first press is the moment to mention that it can be heard
let soundSeen = false;
function offerSound() {
  if (soundSeen || sound.isOn()) return;
  $('sound').classList.add('offer');
  $('sound').textContent = 'turn sound on';
}

function begin() {
  if (take) return;
  offerSound();
  swallowedScore = null;
  react = null;
  stain = 0;
  const parts = figure();
  parts.fig.className = 'live latest';
  document.body.classList.add('performed');
  take = { t0: performance.now(), opened: 0, frames: [], nextAt: 0, peak: 0, turns: 0, slurp: false,
    ext: { open: 0, spread: now.spread }, dir: { open: 1, spread: 0 }, ...parts };
  target.open = 0;
  broth = 1;                 // a fresh spoonful every time
  fit();
  tools();
}

// Shaking the mouth about while it is open makes a slurp.
function feel(key) {
  const v = target[key], d = take.dir[key], e = take.ext[key];
  if (d === 0) { if (Math.abs(v - e) > .16) { take.dir[key] = Math.sign(v - e); take.ext[key] = v; } return; }
  if ((v - e) * d > 0) take.ext[key] = v;
  else if ((e - v) * d > .16) { take.dir[key] = -d; take.ext[key] = v; take.turns++; }
}

function end() {
  const t = take;
  if (!t) return;
  const done = performance.now();
  const sFor = (t.opened || done) - t.t0, vFor = t.opened ? done - t.opened : 0;
  if (t.opened && !t.frames.length) t.frames.push([now.spread, Math.max(now.open, OPEN_AT)]);
  const entry = newEntry(quantize({ s: sFor, v: vFor, frames: t.frames, slurp: slurping(t), peak: t.peak }));
  take = null;
  enter(entry, t);
  say.textContent = `${entry.word}. ${entry.secs} seconds. ${entry.note}`;
  snapAt = done;
  sound.pop(entry.take.peak);
  burst(entry.take.peak);
  target.open = 0; target.spread = rest.spread;
  fit();
  tools();
  if (!reduced.matches) entry.fig.animate([{ transform: 'scale(1.25) rotate(-2deg)' }, { transform: 'scale(.97)', offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
  react = { kind: entry.key, at: done };
  stain = entry.key === 'slurp' || vFor > 1800 ? done : 0;
}

function cancel() {
  if (!take) return;
  take.fig.remove();
  take = null;
  target.open = 0; target.spread = rest.spread;
  if (!entries.length) document.body.classList.remove('performed');
  fit();
  tools();
}

function burst(force) {
  if (reduced.matches) return;
  const n = 8 + Math.round(force * 14);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const r = 3 + Math.random() * 8;
    const node = el('circle', { r, fill: i % 3 ? '#ff8a1f' : '#ffe14d' }, spray);
    drops.push({ node, r, x: box.cx + side * halfWidth(.5) * box.k * (.3 + Math.random() * .7), y: box.cy,
      vx: side * (60 + Math.random() * 380), vy: -60 - Math.random() * 300 * (.5 + force), life: 0 });
  }
}

// ---------- saying it back ----------
const choir = el('g', {}, stage);

// what the mouth was doing this far into a mouthful
function momentOf(t, ms) {
  if (ms >= 0 && ms < t.s) return { mode: 's', spread: t.frames[0]?.[0] ?? .5, open: 0 };
  if (ms >= t.s && ms < t.s + t.v && t.frames.length) {
    const [spread, open] = t.frames[Math.min(t.frames.length - 1, Math.floor((ms - t.s) / FRAME))];
    return { mode: 'vowel', spread, open };
  }
  return { mode: 'idle', ...rest };
}

const quiet = (entry) => { for (const n of entry.nodes) n.body.setAttribute('class', 'ink quiet'); };
function light(entry, ms) {
  for (const n of entry.nodes) {
    if (ms >= n.at && n.body.classList.contains('quiet')) n.body.setAttribute('class', 'ink lit');
  }
}

// every letter on the page is drunk down, the last one first
function drink() {
  const letters_ = entries.flatMap((e) => e.nodes).slice(-240);
  const flying = letters_.map((n) => ({ body: n.body.cloneNode(true), m: n.body.getScreenCTM() })).reverse();
  swallowedScore = entries.slice();
  rinse();
  const r = stage.getBoundingClientRect(), x = r.left + box.cx, y = r.top + box.cy;
  const over = el('svg', { id: 'gulp', 'aria-hidden': 'true' }, document.body);
  const gap = Math.min(45, 1300 / flying.length), still = reduced.matches;
  flying.forEach(({ body, m }, i) => {
    if (!m) return;
    const fly = el('g', {}, over);
    body.setAttribute('class', 'ink');
    el('g', { transform: `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})` }, fly).append(body);
    fly.style.transformOrigin = `${x}px ${y}px`;
    const swirl = (i % 2 ? 1 : -1) * (14 + i % 5 * 4);
    fly.animate(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: `rotate(${swirl}deg) scale(.6)`, offset: .55 }, { transform: 'rotate(0deg) scale(.03)' }],
      { duration: still ? 300 : 620, delay: i * gap, easing: 'ease-in', fill: 'forwards' });
  });
  show = { kind: 'drink', t0: performance.now(), length: flying.length * gap + (still ? 300 : 620), over };
  document.body.classList.add('drinking');
  say.textContent = 'Swallowed.';
}

function swallowed(time) {
  show.over.remove();
  show = null;
  document.body.classList.remove('drinking');
  snapAt = time;
  sound.pop(1);
  burst(.3);
  react = { kind: 'u', at: time };
  target.open = 0; target.spread = rest.spread;
  tools();
}

function hush() {
  if (!show) return;
  show.over?.remove();
  document.body.classList.remove('drinking');
  show = null;
  sound.stop();
  for (const e of entries) {
    e.fig.classList.remove('sounding');
    for (const n of e.nodes) n.body.setAttribute('class', 'ink');
  }
  choir.textContent = '';
  art.style.display = '';
  target.open = 0; target.spread = rest.spread;
  react = null;
  document.body.classList.remove('showing', 'fresh');
  stage.setAttribute('aria-label', stageLabel);
  fit();
  tools();
}

function recite() {
  cancel();
  hush();
  if (!entries.length) return;
  show = { kind: 'say', i: -1 };
  document.body.classList.add('showing');
  entries.forEach(quiet);
  nextMouthful();
  tools();
}

function nextMouthful() {
  entries[show.i]?.fig.classList.remove('sounding');
  if (++show.i >= entries.length) { hush(); say.textContent = 'That is the whole score.'; return; }
  const e = entries[show.i];
  e.fig.classList.add('sounding');
  const lead = 90;
  const buffer = sound.prepare(e.take);      // made first, so the mouth does not run ahead of it
  Object.assign(show, { t0: performance.now() + lead, popped: false });
  react = null;
  broth = 1;
  sound.play(buffer, { at: sound.clock() + lead / 1000 });
  score.scrollTo({ top: e.fig.offsetTop - score.clientHeight / 2 + e.fig.offsetHeight / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
  say.textContent = e.word;
}

// every mouthful gets a small mouth of its own, and they take it in turns to start
const FINAL = { s: 0, v: 450, frames: [[.5, .5], [.5, .55], [.5, .6], [.5, .62], [.5, .62]], slurp: false, peak: 1 };

async function chorus() {
  cancel();
  hush();
  if (entries.length < 2) return;
  const singers = entries.slice(-12).map((entry, i) => ({ entry, offset: i * 430, cycle: Math.max(1100, entry.take.s + entry.take.v + 420), now: { ...rest } }));
  // short mouthfuls come round again until the longest is done
  const once = Math.max(...singers.map((m) => m.offset + m.cycle));
  const finale = (once < 6000 ? Math.max(...singers.map((m) => m.offset + 2 * m.cycle)) : once) + 250;
  for (const m of singers) m.turns = Math.max(1, Math.floor((finale - m.offset) / m.cycle));
  const round = show = { kind: 'chorus', t0: Infinity, singers, finale, popped: false };
  document.body.classList.add('showing');
  art.style.display = 'none';
  entries.forEach(quiet);
  for (const e of entries.slice(0, -12)) light(e, 1e9);
  const level = Math.min(1, 1.5 / Math.sqrt(singers.length));
  singers.forEach((m, i) => {
    m.g = el('g', {}, choir);
    m.face = el('g', {}, m.g);
    m.g.style.setProperty('--lip', m.entry.color);
    m.g.style.setProperty('--lip-up', `color-mix(in srgb, ${m.entry.color} 80%, #7a1040)`);
    m.mouth = createMouth(m.face, { id: `singer-${i}`, spoon: false });
    m.size = .78 + .22 * Math.min(1, Math.sqrt((m.entry.take.s + m.entry.take.v) / 4000));
    m.pan = singers.length > 1 ? (i / (singers.length - 1) - .5) * 1.4 : 0;
  });
  seat();
  // start the score where the first of them is written
  score.scrollTo({ top: Math.max(0, singers[0].entry.fig.offsetTop - 24), behavior: reduced.matches ? 'auto' : 'smooth' });
  stage.setAttribute('aria-label', `${singers.length} small mouths saying your mouthfuls in a round.`);
  say.textContent = `${singers.length} mouths, all at once.`;
  tools();

  // make every voice before any begins, a breath apart so the page stays awake
  const voices = [];
  for (const m of singers) {
    voices.push(sound.prepare(m.entry.take));
    await new Promise((ok) => setTimeout(ok));
    if (show !== round) return;
  }
  const last = sound.prepare(FINAL), lead = 120, start = sound.clock() + lead / 1000;
  round.t0 = performance.now() + lead;
  singers.forEach((m, i) => {
    for (let turn = 0; turn < m.turns; turn++) sound.play(voices[i], { at: start + (m.offset + turn * m.cycle) / 1000, pan: m.pan, level });
    if (i < 6) sound.play(last, { at: start + finale / 1000 + i * .012, pan: m.pan, level: .5 });
  });
}

// as many to a row as makes the mouths largest
function seat() {
  if (show?.kind !== 'chorus') return;
  const n = show.singers.length;
  let best = { scale: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), w = box.w / cols, h = box.h / rows;
    const scale = Math.min(w / 660, h / 520, .8);
    if (scale > best.scale) best = { scale, cols, rows, w, h };
  }
  const w = Math.min(best.w, best.scale * 690), h = Math.min(best.h, best.scale * 540), top = (box.h - best.rows * h) / 2;
  show.singers.forEach((m, i) => {
    const row = Math.floor(i / best.cols), here = row === best.rows - 1 ? n - row * best.cols : best.cols;
    const x = (box.w - here * w) / 2 + (i % best.cols + .5) * w;
    m.scale = best.scale * m.size;
    // nobody sits quite straight at table
    m.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(top + (row + .5) * h - best.scale * 45 + Math.sin(i * 2.6) * h * .03).toFixed(1)}) rotate(${(Math.sin(i * 1.9) * 6).toFixed(1)})`);
  });
}

function singRound(time, dt) {
  const t = time - show.t0, moving = !reduced.matches;
  const done = t - show.finale;
  for (const m of show.singers) {
    const ms = t - m.offset;
    const turn = Math.floor(ms / m.cycle), singing = ms >= 0 && turn < m.turns;
    const at = done >= 0 ? momentOf(FINAL, done) : singing ? { ...momentOf(m.entry.take, ms % m.cycle) } : { mode: 'idle', ...rest };
    if (moving && done < 0 && at.mode === 'vowel') at.open *= .1 + .9 * chew(ms % m.cycle - m.entry.take.s);
    // each time round, the word is written again
    if (singing && turn > 0 && turn !== m.turn) quiet(m.entry);
    if (singing) m.turn = turn;
    light(m.entry, done >= 0 ? 1e9 : singing ? ms % m.cycle : ms < 0 ? -1 : 1e9);
    const ease = moving ? Math.min(1, dt * 20) : 1;
    m.now.spread += (at.spread - m.now.spread) * ease;
    m.now.open += (at.open - m.now.open) * ease;
    const into = done >= 0 ? done - FINAL.v : singing ? ms % m.cycle - m.entry.take.s - m.entry.take.v : -1;
    const squash = moving && into >= 0 && into < 450 ? Math.exp(-into / 90) * Math.cos(into / 33) : 0;
    m.mouth.draw({ spread: m.now.spread, open: m.now.open, hiss: at.mode === 's' ? 1 : 0, broth: 0, phase: 0, sides: false });
    m.face.setAttribute('transform', `scale(${m.scale * (1 + squash * .15)} ${m.scale * (1 - squash * .32)})`);
  }
  if (done > FINAL.v && !show.popped) { show.popped = true; say.textContent = 'Everyone swallowed.'; }
  if (done > FINAL.v + 1100) hush();
}

// ---------- frame ----------
let before = performance.now(), shown = '', liveAt = 0;
function frame(time) {
  const dt = Math.min(.05, (time - before) / 1000);
  before = time;
  readKeys(dt);
  const after = react && !take ? (time - react.at) / 1000 : 9;
  if (react && !take) {
    // blow on soup; be unimpressed by air
    // the lips bunch up on the p, then answer the soup or the lack of it
    const smack = after < .55, pose = after > .7 && after < 1.6;
    target.spread = smack ? .02 : pose && react.kind === 'ou' ? 0 : pose && react.kind === 'sp' ? 1 : rest.spread;
    target.open = pose && react.kind === 'ou' ? .1 : 0;
    if (after > 1.7) react = null;
  }
  const ease = reduced.matches ? 1 : Math.min(1, dt * (take ? 18 : 34));
  now.spread += (target.spread - now.spread) * ease;
  now.open += (target.open - now.open) * ease;

  let stage_ = 'idle', sFor = 0;
  if (show?.kind === 'say') {
    const e = entries[show.i], ms = performance.now() - show.t0, length = e.take.s + e.take.v;
    const at = momentOf(e.take, ms);
    stage_ = at.mode;
    sFor = at.mode === 's' ? ms / 1000 : 0;
    if (at.mode !== 'idle') { target.spread = at.spread; target.open = at.open; react = null; }
    if (at.mode === 'vowel' && !reduced.matches) target.open *= .1 + .9 * chew(ms - e.take.s);
    light(e, ms);
    if (ms >= length && !show.popped) {
      show.popped = true;
      snapAt = time;
      burst(e.take.peak);
      react = { kind: e.key, at: time };
    }
    if (ms > length + 850) nextMouthful();
  } else if (show?.kind === 'drink') {
    stage_ = 'vowel';
    target.open = .62 + (reduced.matches ? 0 : .12 * Math.sin(time / 55));
    target.spread = .55;
    react = null;
    sound.update('vowel', now, true);
    if (performance.now() - show.t0 > show.length) { swallowed(time); stage_ = 'idle'; }
  } else if (show) singRound(performance.now(), dt);
  if (take) {
    if (!take.opened && now.open > OPEN_AT) { take.opened = performance.now(); take.nextAt = take.opened + 110; }
    stage_ = take.opened ? 'vowel' : 's';
    sFor = take.opened ? 0 : (performance.now() - take.t0) / 1000;
    if (take.opened) {
      feel('open'); feel('spread');
      take.peak = Math.max(take.peak, now.open);
      const t = performance.now();
      if (t >= take.nextAt && take.frames.length < V_LIMIT && now.open > OPEN_AT) {
        take.frames.push([now.spread, now.open]);
        take.nextAt = take.frames.length === 1 ? t + FRAME : take.nextAt + FRAME;
      }
    }
    if (time - liveAt > 45) {
      liveAt = time;
      const t = performance.now();
      const set = liveLetters((take.opened || t) - take.t0, take.frames, take.opened ? now : null, slurping(take), take.peak);
      const key = !take.opened ? 'sp' : slurping(take) ? 'slurp' : vowelAt(now.spread, now.open);
      setLive(take.svg, inkLetters(take.svg, set, COLORS[key]), set, measure() - 1);
      score.scrollTop = score.scrollHeight;
    }
  }
  const hiss = stage_ === 's' ? 1 : 0;
  broth = stage_ === 'idle' ? (gone > .9 ? 1 : broth) : clamp(broth - dt * (stage_ === 's' ? .3 : .12), .15, 1);
  phase -= dt * 190;
  const glide = reduced.matches ? 1 : Math.min(1, dt * 11);
  feed += ((stage_ === 's' ? 1 : 0) - feed) * glide;
  gone += ((!take && time - snapAt < 1300 ? 1 : 0) - gone) * glide * .6;
  if (!show) sound.update(stage_, now, take && slurping(take));

  // for the first few, say that the other direction does something too
  const shape = entries.length < 3 ? 'Sideways changes the vowel. Let go.' : 'Shape it. Shake it. Let go.';
  const words = show ? '' : stage_ === 's' ? 'sssss. Now pull it open.' : stage_ === 'vowel' ? shape : '';
  if (words !== shown) { shown = words; hint.textContent = words; document.body.dataset.stage = stage_; }

  const moving = !reduced.matches;
  const since = (time - snapAt) / 1000;
  const squash = moving && since < .5 ? Math.exp(-since * 11) * Math.cos(since * 30) : 0;
  const breath = moving && !take && since > 1 ? Math.sin(time / 800) * .012 : 0;
  // until the first mouthful, the lip sags now and then and snaps shut, to show the way
  const beat = (time % 4200) - 2800;
  const rehearse = moving && !take && !entries.length && beat > 0 && beat < 750 ? Math.pow(beat / 750, 2) * .3 : 0;
  if (show?.kind !== 'chorus') mouth.draw({ spread: now.spread, open: Math.max(now.open, rehearse), hiss: stage_ === 's' ? 1 : 0, arrows: !show, broth, feed, gone, phase: moving ? phase : 0, sides: !box.narrow,
    licking: moving && react && !['ou', 'sp', 'slurp'].includes(react.kind) ? (after - .6) / .7 : 0,
    // it swells on the lip, then falls faster and faster until it is gone
    dripping: stain && !take && time - stain < 1600 ? (moving ? clamp(((time - stain) / 1500) ** 3, .02, 1) : .25) : 0,
    pucker: moving && since < .55 ? Math.sin(Math.PI * since / .55) : 0 });
  mouthAt.setAttribute('transform', `translate(${box.cx} ${box.cy}) scale(${box.k * (1 + squash * .13)} ${box.k * (1 - squash * .3 + breath)})`);

  if (letterS) {
    const stretch = hiss ? 1 + Math.min(.45, sFor * .16) : 1;
    const jitter = hiss && moving ? Math.sin(time / 23) * 2 : 0;
    // the letters give way when the mouth grows into them
    // beside the lips they step out, and on a small screen shrink, to stay clear
    const lipEdge = halfWidth(now.spread) * box.k + 8;
    const give = box.narrow ? clamp((box.cx - lipEdge) / (box.size * .9), .66, 1) : 1;
    const room = lipEdge + box.size * .42 * give + (box.narrow ? 0 : 104 * box.k);
    // on a small screen they would sooner touch the lips than leave the page
    const edge = box.size * .42 * give + 8;
    const sx = box.narrow ? Math.max(edge, Math.min(box.sx, box.cx - room)) : box.cx - room;
    const px = box.narrow ? Math.min(box.w - edge, Math.max(box.px, box.cx + room)) : box.cx + room;
    const ly = box.ly;
    bigS.setAttribute('transform', `translate(${sx + jitter} ${ly}) rotate(-7) scale(${stretch * give} ${give / Math.sqrt(stretch)})`);
    const slam = moving && since < .9 ? Math.exp(-since * 4) : 0;
    bigP.setAttribute('transform', `translate(${px + slam * box.size * .12} ${ly - slam * 6}) rotate(${6 + slam * 14}) scale(${give * (1 + slam * .22)})`);
  }

  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.life += dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    d.node.setAttribute('cx', d.x); d.node.setAttribute('cy', d.y);
    d.node.setAttribute('r', Math.max(0, d.r * (1 - d.life * d.life * 1.5)));
    if (d.life > .8) { d.node.remove(); drops.splice(i, 1); }
  }
  requestAnimationFrame(frame);
}

// an unopened gift is not spoken over: the press only points at it
function nudge() {
  say.textContent = 'Hear them first, or watch without sound.';
  if (!reduced.matches) $('gift').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 260 });
}

// ---------- hands on glass ----------
const hands = new Map();
let spent = false;            // after the p, wait until every finger has left

function readHands() {
  const list_ = [...hands.values()];
  if (!list_.length) return;
  const r = stage.getBoundingClientRect();
  const half = list_.length > 1
    ? Math.abs(list_[0].x - list_[1].x) / 2
    : Math.abs(list_[0].x - r.left - box.cx);
  // two thumbs hold the corners; one finger shapes from wherever it landed, outward for wider
  const one = list_[0], side = one.x0 - r.left < box.cx - 8 ? -1 : 1;
  target.spread = list_.length > 1 ? clamp((half / box.k - 50) / 270) : clamp(.5 + side * (one.x - one.x0) / (box.k * 230));
  const pull = list_.reduce((a, p) => a + Math.abs(p.y - p.y0), 0) / list_.length;
  target.open = clamp((pull - 6) / (clamp(box.h * .3, 110, 190) * 1.5));
}

stage.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || spent) return;
  e.preventDefault();
  if (sealed()) { nudge(); return; }
  hush();
  stage.setPointerCapture(e.pointerId);
  if (hands.size < 2) hands.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  begin();
  readHands();
});
stage.addEventListener('pointermove', (e) => {
  const p = hands.get(e.pointerId);
  if (!p || spent) return;
  p.x = e.clientX; p.y = e.clientY;
  readHands();
});
function lift(e) {
  if (!hands.delete(e.pointerId)) return;
  if (!spent) end();
  spent = hands.size > 0;
}
stage.addEventListener('pointerup', lift);
stage.addEventListener('pointercancel', lift);
stage.addEventListener('lostpointercapture', lift);
stage.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- hands on keys ----------
const down = new Set();
const SHAPES = { KeyI: [.92, .3], KeyA: [.88, .82], KeyO: [.3, .85], KeyU: [.5, .36] };
const starters = (c) => c === 'KeyS' || c === 'Space' || c === 'Enter' || c in SHAPES;

function shapeFromKeys() {
  const keys = [...down].filter((c) => c in SHAPES);
  if (down.has('KeyO') && down.has('KeyU')) [target.spread, target.open] = [.08, .34];
  else if (keys.length) [target.spread, target.open] = SHAPES[keys[keys.length - 1]];
}

function readKeys(dt) {
  if (!take || !down.size) return;
  const x = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0);
  const y = (down.has('ArrowDown') ? 1 : 0) - (down.has('ArrowUp') ? 1 : 0);
  target.spread = clamp(target.spread + x * dt * 1.3);
  target.open = clamp(target.open + y * dt * 1.3);
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('a, button, summary')) return;
  if (e.code === 'Escape') { down.clear(); hush(); cancel(); return; }
  const arrow = e.code.startsWith('Arrow'), flap = e.code === 'KeyR' || e.code === 'KeyL';
  if (e.code === 'KeyP') { e.preventDefault(); down.clear(); end(); return; }
  if (!starters(e.code) && !(take && (arrow || flap))) return;
  e.preventDefault();
  if (e.repeat) return;
  if (sealed()) { nudge(); return; }
  down.add(e.code);
  hush();
  begin();
  if (flap) take.slurp = true;
  if (e.code in SHAPES) shapeFromKeys();
});
addEventListener('keyup', (e) => {
  if (!down.delete(e.code)) return;
  if (![...down].some(starters)) { down.clear(); end(); }
});
addEventListener('blur', () => { down.clear(); hands.clear(); spent = false; end(); });

// ---------- buttons ----------
function soundLabel(on) {
  soundSeen = true;
  $('sound').classList.remove('offer');
  $('sound').setAttribute('aria-pressed', on);
  $('sound').textContent = on ? 'sound on' : 'sound off';
}
$('sound').addEventListener('click', () => {
  soundSeen = true;
  $('sound').classList.remove('offer');
  soundLabel(sound.toggle());
  // a mouthful half said in silence starts over, so that it is heard whole
  if (show) { const { kind } = show; if (sound.isOn()) (kind === 'say' ? recite : chorus)(); }
});

function rinse() {
  cancel();
  hush();
  unseal();
  stain = 0;
  list.textContent = '';
  entries.length = 0;
  document.body.classList.remove('performed');
  tools();
}
$('rinse').addEventListener('click', (ev) => {
  if (sealed()) return;
  hush();
  cancel();
  drink();
  if (ev.detail === 0) stage.focus({ preventScroll: true });
  history.replaceState(null, '', location.pathname + location.search);
});
$('undo').addEventListener('click', (ev) => {
  const back = swallowedScore;
  if (!back) return;
  swallowedScore = null;
  hush();
  for (const e of back) enter(e);
  fit();
  tools();
  say.textContent = 'Back again.';
  if (ev.detail === 0) $('recite').focus({ preventScroll: true });
});
$('recite').addEventListener('click', () => show?.kind === 'say' ? hush() : recite());
$('chorus').addEventListener('click', () => show?.kind === 'chorus' ? hush() : chorus());

let picture = '';
$('keep').addEventListener('click', async () => {
  hush();
  // disabling the button drops the keyboard's place, which the dialog should hand back on closing
  const held = document.activeElement === $('keep') && $('keep').matches(':focus-visible');
  $('keep').disabled = true;
  $('keep').textContent = 'setting…';
  await new Promise((ok) => setTimeout(ok, 30));
  const date = new Date().toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });
  const canvas = await poster(entries, date);
  canvas.toBlob((blob) => {
    $('keep').disabled = false;
    $('keep').textContent = 'poster';
    if (take || !entries.length) return;
    URL.revokeObjectURL(picture);
    picture = URL.createObjectURL(blob);
    $('picture').src = $('save').href = picture;
    $('picture').alt = `A poster of your score: ${entries.map((e) => e.word).join(', ')}.`;
    if (held && document.activeElement === document.body) $('keep').focus({ preventScroll: true });
    $('sheet').showModal();
  });
});

$('send').addEventListener('click', async () => {
  hush();
  // answering someone, only your own mouthfuls go back to them
  const mine = entries.filter((e) => !e.theirs);
  $('link').value = mine.length ? `${location.origin}${location.pathname}#m=${pack(mine.map((e) => e.take))}` : '';
  $('link').hidden = $('copy').hidden = !mine.length;
  $('sent').textContent = !mine.length ? 'Those are theirs. Make a mouthful of your own, then send it back.'
    : mine.length > SEND_LIMIT ? `Your last ${SEND_LIMIT} mouthfuls are in it.`
    : mine.length < entries.length ? 'Only your own are in it.' : '';
  $('cargo').replaceChildren(...mine.slice(-SEND_LIMIT).map((e) => {
    const word = document.createElement('span');
    word.textContent = e.word;
    word.style.color = e.color;
    return word;
  }));
  $('post').showModal();
  $('link').scrollLeft = 0;
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('link').value);
    $('sent').textContent = 'Copied. Send it to someone.';
  } catch {
    $('link').select();
    $('sent').textContent = 'Copy it from the box.';
  }
});

// a link may bring someone else's mouthfuls with it
function receive() {
  const takes = unpack(/^#m=(.*)$/.exec(location.hash)?.[1]);
  if (!takes.length) return;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  swallowedScore = null;
  rinse();
  for (const t of takes) enter({ ...newEntry(t), theirs: true });
  $('gift-count').textContent = takes.length === 1 ? 'a mouthful' : `${takes.length} mouthfuls`;
  document.body.classList.add('sealed');
  $('gift').hidden = false;
  tools();
  fitGift();
  say.textContent = `Someone sent you ${$('gift-count').textContent}.`;
}
// how far the score can scroll before the gift's heading starts to leave it
function giftTop() {
  return $('gift').firstElementChild.offsetTop;
}
// an unopened gift is drawn closer only where it would not otherwise all show
function fitGift() {
  document.body.classList.remove('tight');
  if (!sealed()) return;
  const [head, last] = [$('gift').firstElementChild, $('gift').lastElementChild].map((el) => el.getBoundingClientRect());
  document.body.classList.toggle('tight', last.bottom - head.top > score.clientHeight + 1);
  score.scrollTop = Math.min(score.scrollHeight, giftTop());
}
addEventListener('resize', fitGift);
document.fonts.ready.then(() => { fitGift(); fitOpening(); });
// the first time through, each letter appears only as the mouth says it
function open_(ev) {
  unseal();
  recite();
  document.body.classList.add('fresh');
  if (ev.detail === 0) $('recite').focus({ preventScroll: true });
}
$('hear').addEventListener('click', (ev) => {
  if (!sound.isOn()) soundLabel(sound.toggle());
  open_(ev);
});
$('watch').addEventListener('click', (ev) => {
  if (sound.isOn()) soundLabel(sound.toggle());
  open_(ev);
});
addEventListener('hashchange', receive);
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

const stageLabel = stage.getAttribute('aria-label');
new ResizeObserver(() => { layout(); seat(); }).observe(stage);
new ResizeObserver(() => { fitOpening(); if (!take) fit(); }).observe(score);
layout();
receive();
requestAnimationFrame(frame);
