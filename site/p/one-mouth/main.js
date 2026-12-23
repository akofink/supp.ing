// One mouth: hold for the s, pull open for the vowel, let go for the p.
import { el, glyph, ink, measureBreak, place, setWord } from './glyphs.js';
import { createMouth, halfWidth } from './mouth.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), score = $('score'), list = $('words'), hint = $('hint'), say = $('say');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

const TICK = 190;            // one letter for every this many milliseconds
const OPEN_AT = .12;         // jaw this far down and the s turns into a vowel
const COLORS = { sp: '#e9e4ff', i: '#ffe14d', a: '#c4f56a', o: '#ffc58f', u: '#ff9d42', ou: '#8ff0d2', slurp: '#ffb0c8' };
const vowelAt = (spread, open) => open >= .5 ? (spread > .62 ? 'a' : 'o') : spread < .35 ? 'ou' : spread > .62 ? 'i' : 'u';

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
    ? { w, h, narrow, k: Math.min(w / 780, h / 600), cx: w / 2, cy: h * .36 }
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
let snapAt = -1e4, broth = 1, phase = 0;
const drops = [];
const entries = [];

const unit = () => clamp(score.clientWidth * .043, 27, 56);

function begin() {
  if (take) return;
  dismiss();
  react = null;
  stain = 0;
  const fig = document.createElement('figure');
  fig.className = 'live';
  const svg = el('svg', { 'aria-hidden': 'true' });
  const cap = document.createElement('figcaption');
  cap.textContent = '\u00a0';
  fig.append(svg, cap);
  list.append(fig);
  document.body.classList.add('performed');
  take = { t0: performance.now(), opened: 0, samples: [], nextAt: 0, peak: 0, turns: 0, slurp: false,
    ext: { open: 0, spread: now.spread }, dir: { open: 1, spread: 0 }, fig, svg, cap, base: unit() };
  target.open = 0;
}

// Shaking the mouth about while it is open makes a slurp.
function feel(key) {
  const v = target[key], d = take.dir[key], e = take.ext[key];
  if (d === 0) { if (Math.abs(v - e) > .16) { take.dir[key] = Math.sign(v - e); take.ext[key] = v; } return; }
  if ((v - e) * d > 0) take.ext[key] = v;
  else if ((e - v) * d > .16) { take.dir[key] = -d; take.ext[key] = v; take.turns++; }
}

function letters(t, live) {
  const b = t.base, out = [];
  const sFor = (t.opened || performance.now()) - t.t0;
  const ns = clamp(Math.round(sFor / 170), 1, 12);
  for (let i = 0; i < ns; i++) out.push({ ch: 's', h: b * .8, spread: .5, dy: Math.sin(i * 1.9) * b * .05 });

  const samples = live && t.opened ? [...t.samples.slice(0, -1), { v: vowelAt(now.spread, now.open), spread: now.spread, open: now.open }] : t.samples;
  const slurp = t.slurp || t.turns >= 4;
  const size = (s) => b * (.6 + s.open * .85);
  const push = (ch, s) => {
    const i = out.length;
    // no two mouthfuls of a held note sit quite alike
    out.push({ ch, h: size(s) * (1 + Math.sin(i * 2.3) * .055), spread: s.spread,
      rot: Math.round(Math.sin(i * 1.7) * 5), dy: slurp ? Math.sin(i * 1.35) * b * .22 : Math.sin(i * 2.9) * b * .045 });
  };
  if (slurp && samples.length) push('l', samples[0]);
  for (let i = 0; i < samples.length;) {
    let j = i;
    while (j < samples.length && samples[j].v === samples[i].v) j++;
    const v = samples[i].v, n = j - i;
    for (let m = 0; m < n; m++) {
      if (slurp) push('u', samples[i + m]);
      else if (v === 'ou') {
        if (n === 1) { push('o', samples[i]); push('u', samples[i]); }
        else push(m < Math.ceil(n / 2) ? 'o' : 'u', samples[i + m]);
      } else push(v, samples[i + m]);
    }
    i = j;
  }
  if (slurp && samples.length) push('r', samples[samples.length - 1]);
  if (!live) out.push({ ch: 'p', h: b * (.66 + t.peak * .9), spread: .5 });
  return out;
}

function draw(svg, set, color, maxWidth) {
  svg.textContent = '';
  const { width, top, bottom } = setWord(svg, set, color, maxWidth);
  const b = set[0].h / .8;
  const y0 = Math.min(top, -b * 2), y1 = Math.max(bottom, b * .8);
  svg.setAttribute('viewBox', `0 ${y0} ${width} ${y1 - y0}`);
  svg.setAttribute('width', width);
  svg.setAttribute('height', y1 - y0);
  return { y0, y1, width };
}

const measure = () => {
  const css = getComputedStyle(score);
  return score.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
};

// shrink the whole score so that every mouthful stays in view for as long as it can
let zoom = 1;
const sizeFig = (svg) => { svg.style.width = `${svg.getAttribute('width') * zoom}px`; };
function fit() {
  const room = score.clientHeight - 24, wide = measure();
  if (wide <= 0) return;
  for (zoom of [1, .84, .7, .6, .52]) {
    for (const e of entries) { draw(e.svg, e.set, e.color, measureBreak(e.set, wide / zoom)); sizeFig(e.svg); }
    if (list.offsetHeight <= room) break;
  }
  score.scrollTop = score.scrollHeight;
}

function tidy(samples) {
  // the jaw passes through other shapes on its way down; forget single steps before it settles
  const s = samples.slice();
  while (s.length > 2 && s[0].v !== s[1].v) s.shift();
  return s;
}

function name(t) {
  if (!t.samples.length) return { word: 'sp', key: 'sp' };
  if (t.slurp || t.turns >= 4) return { word: 'slurp', key: 'slurp' };
  const runs = [];
  for (const s of t.samples) {
    const last = runs[runs.length - 1];
    if (last && last.v === s.v) last.n++; else runs.push({ v: s.v, n: 1 });
  }
  const main = runs.reduce((a, r) => r.n > a.n ? r : a);
  const held = runs.filter((r) => r.n >= 3).map((r) => r.v).filter((v, i, a) => v !== a[i - 1]);
  const vs = held.length > 1 ? held.slice(0, 3) : [main.v];
  return { word: 's' + vs.join('') + 'p', key: main.v, mixed: vs.length > 1 };
}

function remark(t, n, sFor, vFor) {
  const pick = (list) => list[entries.length % list.length];
  if (n.key === 'sp') return sFor < 260 ? 'All spoon, no soup.' : 'Mostly air.';
  if (vFor > 3000) return 'Somebody check on them.';
  if (n.key === 'slurp') return pick(['Heard two tables away.', 'The whole table looked up.', 'No shame. Good.']);
  if (n.mixed) return 'Changed their mind halfway.';
  if (sFor > 1400) return 'A very long run-up.';
  return pick({
    i: ['Testing the temperature.', 'Polite. Suspiciously polite.'],
    a: ['Wide open. Faintly tree.', 'Mostly teeth.'],
    o: ['The bread went in first.', 'Soaked right through.'],
    u: ['An honest mouthful.', 'The whole spoon, no fuss.'],
    ou: ['Still too hot. Blow on it.', 'Kissed the spoon first.'],
  }[n.key]);
}

function end() {
  const t = take;
  if (!t) return;
  const done = performance.now();
  const sFor = (t.opened || done) - t.t0, vFor = t.opened ? done - t.opened : 0;
  if (t.opened && !t.samples.length) t.samples.push({ v: vowelAt(now.spread, now.open), spread: now.spread, open: Math.max(now.open, OPEN_AT) });
  t.samples = tidy(t.samples);
  const n = name(t);
  const set = letters(t, false);
  const color = COLORS[n.key];
  draw(t.svg, set, color, measureBreak(set, measure() / zoom));
  const secs = ((done - t.t0) / 1000).toFixed(1);
  const note = remark(t, n, sFor, vFor);
  t.fig.className = 'done';
  t.cap.innerHTML = '<b></b> <span></span>';
  t.cap.querySelector('b').textContent = `${n.word}, ${secs} s.`;
  t.cap.querySelector('span').textContent = note;
  t.fig.setAttribute('role', 'listitem');
  entries.push({ set, color, svg: t.svg, word: n.word, caption: `${n.word}, ${secs} s. ${note}` });
  say.textContent = `${n.word}. ${secs} seconds. ${note}`;
  take = null;
  snapAt = done;
  sound.pop(t.peak);
  burst(t.peak);
  target.open = 0; target.spread = rest.spread;
  $('keep').disabled = $('rinse').disabled = false;
  fit();
  react = { kind: n.key, at: done };
  stain = n.key === 'slurp' || vFor > 1800 ? done : 0;
  present(set, color, n.word, note, t.fig);
}

// the moment after the p: the word, as large as it will go, and what the table thought
let shownCard = null, react = null, stain = 0;
function dismiss() {
  if (!shownCard) return;
  clearTimeout(shownCard.timer);
  shownCard.node.remove();
  shownCard = null;
  document.body.classList.remove('presenting');
}

function present(set, color, word, note, fig) {
  dismiss();
  const node = $('card-space').appendChild(document.createElement('div'));
  node.className = 'card';
  const svg = el('svg', { 'aria-hidden': 'true' }, node);
  const line = node.appendChild(document.createElement('p'));
  line.textContent = note;
  const top = score.getBoundingClientRect().top, bottom = stage.getBoundingClientRect().top + hint.offsetHeight;
  node.style.top = `${top}px`;
  node.style.height = `${bottom - top}px`;
  // try a few line lengths and keep whichever sets the word biggest
  const wide = score.clientWidth * .9, tall = (bottom - top) - line.offsetHeight - 12;
  const whole = place(set).width;
  let best = null;
  for (const perLine of [Infinity, whole / 2 * 1.07]) {
    const p = place(set, perLine);
    const k = Math.min(wide / p.width, tall / (p.bottom - p.top));
    if (!best || k > best.k * 1.12) best = { k, perLine, p };
  }
  setWord(svg, set, color, best.perLine);
  const { width, top: y0, bottom: y1 } = best.p;
  svg.setAttribute('viewBox', `0 ${y0} ${width} ${y1 - y0}`);
  svg.setAttribute('width', width * best.k);
  svg.setAttribute('height', (y1 - y0) * best.k);
  document.body.classList.add('presenting');
  const card = { node, timer: 0 };
  shownCard = card;
  if (!reduced.matches) {
    node.animate([{ transform: 'scale(1.5) rotate(-3deg)' }, { transform: 'scale(.96)', offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
  }
  card.timer = setTimeout(() => {
    if (reduced.matches) return dismiss();
    const to = fig.getBoundingClientRect(), from = svg.getBoundingClientRect(), own = node.getBoundingClientRect();
    node.style.transformOrigin = `${from.left - own.left}px ${from.top - own.top}px`;
    node.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${Math.min(1, to.width / from.width)})`, opacity: .2 }],
      { duration: 320, easing: 'cubic-bezier(.6,0,.8,.6)', fill: 'forwards' });
    card.timer = setTimeout(dismiss, 320);
  }, 1500);
}

function cancel() {
  if (!take) return;
  take.fig.remove();
  take = null;
  target.open = 0; target.spread = rest.spread;
  if (!entries.length) document.body.classList.remove('performed');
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

  let stage_ = 'idle';
  if (take) {
    if (!take.opened && now.open > OPEN_AT) { take.opened = performance.now(); take.nextAt = take.opened + 110; }
    stage_ = take.opened ? 'vowel' : 's';
    if (take.opened) {
      feel('open'); feel('spread');
      take.peak = Math.max(take.peak, now.open);
      const t = performance.now();
      if (t >= take.nextAt && take.samples.length < 24 && now.open > OPEN_AT) {
        take.samples.push({ v: vowelAt(now.spread, now.open), spread: now.spread, open: now.open });
        take.nextAt = t + TICK;
      }
    }
    if (time - liveAt > 45) {
      liveAt = time;
      const set = letters(take, true);
      const key = !take.opened ? 'sp' : take.slurp || take.turns >= 4 ? 'slurp' : vowelAt(now.spread, now.open);
      draw(take.svg, set, COLORS[key], measureBreak(set, measure() / zoom));
      sizeFig(take.svg);
      score.scrollTop = score.scrollHeight;
    }
  }
  const hiss = stage_ === 's' ? 1 : 0;
  broth = clamp(broth + (stage_ === 's' ? -dt * .42 : stage_ === 'vowel' ? -dt * .3 : time - snapAt < 1300 ? 0 : dt * 1.6), 0, 1);
  phase -= dt * 190;
  sound.update(stage_, now, take && (take.slurp || take.turns >= 4));

  const words = stage_ === 's' ? 'sssss. Now pull it open.' : stage_ === 'vowel' ? 'Shape it. Shake it. Let go.' : '';
  if (words !== shown) { shown = words; hint.textContent = words; document.body.dataset.stage = stage_; }

  const moving = !reduced.matches;
  const since = (time - snapAt) / 1000;
  const squash = moving && since < .5 ? Math.exp(-since * 11) * Math.cos(since * 30) : 0;
  const breath = moving && !take && since > 1 ? Math.sin(time / 800) * .012 : 0;
  // until the first mouthful, the lip sags now and then and snaps shut, to show the way
  const beat = (time % 4200) - 2800;
  const rehearse = moving && !take && !entries.length && beat > 0 && beat < 750 ? Math.pow(beat / 750, 2) * .3 : 0;
  mouth.draw({ spread: now.spread, open: Math.max(now.open, rehearse), hiss: take && !take.opened ? 1 : 0, broth, phase: moving ? phase : 0, sides: !box.narrow,
    licking: moving && react && !['ou', 'sp', 'slurp'].includes(react.kind) ? (after - .6) / .7 : 0,
    dripping: stain && !take ? (moving ? clamp((time - stain) / 1100, .02, .3) : .25) : 0,
    pucker: moving && since < .55 ? Math.sin(Math.PI * since / .55) : 0 });
  mouthAt.setAttribute('transform', `translate(${box.cx} ${box.cy}) scale(${box.k * (1 + squash * .13)} ${box.k * (1 - squash * .3 + breath)})`);

  if (letterS) {
    const sFor = take && !take.opened ? (performance.now() - take.t0) / 1000 : 0;
    const stretch = hiss ? 1 + Math.min(.45, sFor * .16) : 1;
    const jitter = hiss && moving ? Math.sin(time / 23) * 2 : 0;
    // the letters give way when the mouth grows into them
    // beside the lips they step out, and on a small screen shrink, to stay clear
    const lipEdge = halfWidth(now.spread) * box.k + 8;
    const give = box.narrow ? clamp((box.cx - lipEdge) / (box.size * .9), .5, 1) : 1;
    const room = lipEdge + box.size * .42 * give + (box.narrow ? 0 : 104 * box.k);
    const sx = box.narrow ? Math.min(box.sx, box.cx - room) : box.cx - room;
    const px = box.narrow ? Math.max(box.px, box.cx + room) : box.cx + room;
    const ly = box.ly;
    bigS.setAttribute('transform', `translate(${sx + jitter} ${ly}) rotate(-7) scale(${stretch * give} ${give / Math.sqrt(stretch)})`);
    const slam = moving && since < .9 ? Math.exp(-since * 4) : 0;
    bigP.setAttribute('transform', `translate(${px + slam * box.size * .12} ${ly - slam * 30}) rotate(${6 + slam * 14}) scale(${give * (1 + slam * .45)})`);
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
  target.spread = clamp((half / box.k - 50) / 270);
  const pull = list_.reduce((a, p) => a + Math.abs(p.y - p.y0), 0) / list_.length;
  target.open = clamp((pull - 6) / clamp(box.h * .3, 110, 190));
}

stage.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || spent) return;
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  if (hands.size < 2) hands.set(e.pointerId, { x: e.clientX, y: e.clientY, y0: e.clientY });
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
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('a, button')) return;
  if (e.code === 'Escape') { down.clear(); cancel(); return; }
  const arrow = e.code.startsWith('Arrow'), flap = e.code === 'KeyR' || e.code === 'KeyL';
  if (e.code === 'KeyP') { e.preventDefault(); down.clear(); end(); return; }
  if (!starters(e.code) && !(take && (arrow || flap))) return;
  e.preventDefault();
  if (e.repeat) return;
  down.add(e.code);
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
$('sound').addEventListener('click', (e) => {
  const on = sound.toggle();
  e.currentTarget.setAttribute('aria-pressed', on);
  e.currentTarget.textContent = on ? 'sound on' : 'sound off';
});
$('rinse').addEventListener('click', () => {
  cancel();
  dismiss();
  stain = 0;
  list.textContent = '';
  entries.length = 0;
  document.body.classList.remove('performed');
  $('keep').disabled = $('rinse').disabled = true;
});
$('keep').addEventListener('click', async () => {
  await document.fonts.load('24px Sniglet');
  const width = 1200, pad = 70, inner = width - pad * 2;
  const rows = entries.map((e) => {
    const laid = place(e.set, measureBreak(e.set, inner / 1.25)), k = Math.min(1.25, inner / laid.width);
    return { e, k, laid, h: (laid.bottom - laid.top) * k + 66 };
  });
  const height = Math.min(16000, 200 + rows.reduce((a, r) => a + r.h, 0));
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  c.font = '600 28px system-ui, sans-serif';
  const wording = rows.map((r) => c.measureText(r.e.caption).width);
  c.font = '54px Sniglet';
  const used = Math.max(c.measureText('My mouthfuls, supp.ing').width, ...wording, ...rows.map((r) => r.laid.width * r.k));
  canvas.width = Math.ceil(used + pad * 2); canvas.height = height;
  c.fillStyle = '#2334bd'; c.fillRect(0, 0, canvas.width, height);
  c.fillStyle = '#fff3c4'; c.font = '54px Sniglet';
  c.fillText('My mouthfuls, supp.ing', pad, 104);
  let y = 150;
  for (const { e, k, laid, h } of rows) {
    c.save();
    c.translate(pad, y - laid.top * k);
    c.scale(k, k);
    for (const { l, d, w, x, y: line } of laid.items) {
      const path = new Path2D(d), nib = l.h * .13;
      c.strokeStyle = e.color; c.lineWidth = l.h * .15; c.lineCap = c.lineJoin = 'round';
      for (let step = 0; step <= 8; step++) {
        const t = step / 8 - .5;
        c.save();
        c.translate(x + t * nib * .8 + w / 2, line - t * nib * .6 - l.h / 2);
        c.rotate((l.rot || 0) * Math.PI / 180);
        c.translate(-w / 2, l.h / 2);
        c.stroke(path);
        c.restore();
      }
    }
    c.restore();
    c.fillStyle = '#d5dbff'; c.font = '600 28px system-ui, sans-serif';
    c.fillText(e.caption, pad, y + h - 30);
    y += h;
  }
  canvas.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-mouthfuls.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});

new ResizeObserver(layout).observe(stage);
new ResizeObserver(() => { if (!take) fit(); }).observe(score);
layout();
requestAnimationFrame(frame);
