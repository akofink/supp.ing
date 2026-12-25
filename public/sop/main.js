import { TW, TH, loadFonts, makeSlice } from './type.js?v=508b86ad';
import { Liquid, GW, GH } from './liquid.js?v=508b86ad';
import { Renderer } from './render.js?v=508b86ad';
import { makeShelf } from './shelf.js?v=508b86ad';
import { Soup } from './soup.js?v=508b86ad';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const hold = $('hold');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const DRY = -0.04; // depth: how far the foot of the slice is under, in slice heights
const DIP = 0.3;
const DEEPEST = 0.86;
const EMPTY = 0.42; // where the bare fork hangs: clear of the wine, all of it in sight
const STEP = 1 / 60;

const GLOSS = {
  start: ['Wel loved he by the morwe a sop in wyn.', 'Chaucer, about the Franklin'],
  soper: ['soupe: a slice of bread with broth poured over it. soper: to take the evening meal.', 'Old French'],
  sop: ['A sop: bread dipped or soaked in liquid.', 'English'],
  sup: ['sūpan: to sup, to take liquid into the mouth.', 'Old English'],
  torn: ['You waited. The soaked end is gone.', 'what is left can still be dipped'],
  kept: ['Kept. No two come out of the wine alike.', 'it is on your shelf; here is another slice'],
  full: ['Your shelf is full.', 'open it and throw one out to keep this slice'],
  safe: ['What is left on the fork is the oldest part.', 'safe, out of the wine'],
  spent: ['What is left on the fork is the oldest part.', 'lift it now, or it will go too'],
  gone: ['The bread has left the fork.', 'take a fresh slice'],
};

let renderer;
let shelf;
let soup;
let sinceLeach = 0;
let said = null; // what the bowl said about this slice
let seed = 0;
let drunk = 0; // only a slice that has been in the wine is worth keeping
let keeping = false;
let slice;
let liquid;
let view = { width: 0, height: 0, w: 0, h: 0, x: 0, water: 0 };
let depth = DRY;
let target = DRY;
let speed = 0;
let wave = 0;
let time = 0;
let simTime = 0;
let owed = 0;
let level = 0;
let tears = 0;
let gone = false; // the fork is empty
let leaving = false; // the fork is on its way up for more bread
let piece = null;
let dirty = true;
let fieldStale = true;
let scale = 1; // share of full resolution while in motion; lowered when frames come slowly
let paintedAt = 0;
let slow = 0;
let quick = 0;
let arriving = 0; // a fresh slice comes down from above
let forkWaits = null;
let awake = 0; // seconds of motion left; at rest the page is a still life and draws nothing

function layout() {
  const width = innerWidth;
  const height = innerHeight;
  const tall = width < height;
  const h = Math.min(height * (tall ? 0.5 : 0.615), (width * 0.88 * TH) / TW);
  const w = (h * TW) / TH;
  view = { width, height, w, h, x: (width - w) / 2, water: Math.round(height * (tall ? 0.695 : 0.73)) };
  soup?.layout(view);
  const below = `${view.water + Math.max(16, height * 0.028)}px`;
  $('cue').style.top = below;
  $('keep').style.top = below;
  // upright, the shelf reaches about 168px down: where the slice stands well up into that and beside it, shrink it
  const sliceTop = view.water - h * (1.004 - DRY);
  stage.classList.toggle('snug', tall && sliceTop < 160 && view.x < 14 + Math.min(width * 0.4, 250));
}

const breadTop = () => view.water - view.h * 1.004 + depth * view.h - arriving * view.height * 0.8;
const waterRow = () => ((view.water - breadTop()) / view.h) * GH;

function say(text) { $('say').textContent = text; }

let shown = 'start';
function gloss(key) {
  shown = key;
  const [line, by] = GLOSS[key];
  $('line').textContent = line;
  $('by').textContent = by;
}

// Setting a slice takes a good part of a second, so the next one is set while
// nothing is moving, and is ready on the fork at once when it is wanted.
let spare = null;
let calm = 0;
function set() {
  const next = crypto.getRandomValues(new Uint32Array(1))[0];
  return { seed: next, slice: makeSlice(next) };
}

function setSpare(dt) {
  if (spare) return;
  const resting = (gone || (depth < -0.01 && target <= 0)) && arriving === 0 && !piece && !keeping;
  calm = resting ? calm + dt : 0;
  if (calm > 1.5) spare = set();
}

function fresh() {
  const next = spare ?? set();
  spare = null;
  calm = 0;
  seed = next.seed;
  drunk = 0;
  said = null;
  $('keep').hidden = true;
  soup?.release();
  slice = next.slice;
  liquid = new Liquid(seed, slice);
  renderer.setSlice(slice);
  renderer.setCut(liquid.cut, liquid.cut);
  renderer.setField(liquid.pack());
  depth = target = DRY;
  level = 0;
  tears = 0;
  gone = false;
  piece = null;
  arriving = still.matches ? 0 : 1;
  gloss('start');
  fieldStale = true;
  $('fresh').hidden = true;
  $('fresh').classList.remove('urge');
  dirty = true;
}

function tear() {
  if (gone) return;
  // once nothing is left but the crown, the next thing to give way is all of it
  const last = liquid.bare();
  const result = last ? liquid.drop() : liquid.tear();
  if (!result) return;
  tears++;
  gone = last;
  renderer.setCut(result.after, result.before);
  const left = liquid.r() < 0.5;
  const col = left ? Math.round(GW * 0.14) : Math.round(GW * 0.86);
  const top = breadTop();
  piece = still.matches ? null : {
    t: 0,
    top0: top,
    hx: view.x + (col / GW) * view.w,
    hy: top + (Math.min(result.after[col], GH) / GH) * view.h,
    side: left ? 1 : -1,
    angle: 0,
    dx: 0,
    dy: 0,
    loose: null,
    // the middle of what is falling, as a share of the slice's height
    mid: result.before.reduce((s, v, x) => s + Math.min(v, GH) + Math.min(result.after[x], GH), 0) / (2 * GW * GH),
    fell: 0,
    v: 0,
    sunk: null, // seconds since it met the wine
  };
  if (!piece) renderer.setCut(liquid.cut, liquid.cut);
  // the lines that went down with it, and where on the surface they went in
  const middle = (cuts) => cuts.reduce((s, v) => s + Math.min(v, GH), 0) / GW / GH;
  const lost = slice.lines.filter((l) => l.y > middle(result.after) && l.y <= middle(result.before)).map((l) => l.text);
  said = soup.sink(lost, view.x + view.w * 0.1, view.x + view.w * 0.9) ?? said;
  gloss(gone ? 'gone' : liquid.bare() ? 'spent' : 'torn');
  $('fresh').classList.add('urge');
  say(gone ? 'The bread fell off the fork into the wine. The fork is empty.' : 'The soaked end tore off and sank.');
  dirty = true;
  if (gone && still.matches) liftEmpty();
}

// The empty fork comes up out of the wine and stays where it can be seen.
function liftEmpty() {
  target = EMPTY;
  if (still.matches) depth = EMPTY;
  $('wait').hidden = true;
  describe();
}

// The keep button waits until the slice is out of the wine and whole in the eye.
function offer() {
  const can = !!shelf && drunk > 1200 && !gone && !leaving && !keeping && target <= 0 && depth < 0.03;
  if ($('keep').hidden === can) {
    $('keep').hidden = !can;
    if (can) say('Out of the wine. You can keep this slice.');
    if (can && shown === 'spent') gloss('safe');
  }
}

async function keep() {
  if ($('keep').hidden || keeping) return;
  if (shelf.full) {
    gloss('full');
    say('Your shelf is full. Throw one out to keep this slice.');
    return;
  }
  // what is still falling is no part of what is kept
  if (piece) { piece = null; renderer.setCut(liquid.cut, liquid.cut); }
  const picture = renderer.portrait(960);
  dirty = true;
  draw();
  if (!picture) return;
  keeping = true;
  $('keep').hidden = true;
  const facts = { seed, level, tears, held: Math.min(1, (liquid.lowest() + 1) / GH), said };
  const from = { left: view.x, top: breadTop(), width: view.w };
  let flyer = null;
  if (!still.matches) {
    // the slice leaves the fork for the shelf
    const slot = shelf.landing();
    const shown = shelf.trim(picture);
    flyer = new Image();
    flyer.src = shown.toDataURL();
    flyer.className = 'flying';
    flyer.alt = '';
    const pad = from.width * 0.043;
    const wide = from.width + pad * 2;
    Object.assign(flyer.style, { left: `${from.left - pad}px`, top: `${from.top - pad}px`, width: `${wide}px` });
    document.body.append(flyer);
    // it ends exactly as the thumbnail will sit
    const small = slot.thumb / wide;
    const dx = slot.x - (from.left - pad);
    const dy = slot.bottom - (slot.thumb * shown.height) / shown.width - (from.top - pad);
    flyer.animate([
      { transform: 'none' },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.5 - 50}px) scale(${(1 + small) / 2}) rotate(-7deg)`, offset: 0.4 },
      { transform: `translate(${dx}px, ${dy}px) scale(${small})` },
    ], { duration: 950, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
    // the slice has left the fork, which stays behind, bare
    renderer.setCut(liquid.drop().after, liquid.cut);
    gone = true;
  }
  const flown = flyer ? Promise.all(flyer.getAnimations().map((a) => a.finished)).catch(() => {}) : null;
  // stored as it leaves the fork, so closing the page mid-flight loses nothing
  const stored = shelf.add(picture, facts);
  if (still.matches) nextSlice();
  else setTimeout(nextSlice, 500);
  try {
    const [land] = await Promise.all([stored, flown]);
    land();
    say(`Kept. ${shelf.count === 1 ? 'It is on your shelf.' : `There are ${shelf.count} on your shelf.`} A fresh slice is on the fork.`);
    gloss('kept');
  } catch (error) {
    console.info('Sop: could not keep the slice.', error.message);
    say('That slice could not be kept.');
  } finally {
    flyer?.remove();
    keeping = false;
  }
}

// The fork goes up out of sight with whatever it holds, and comes down with new
// bread. Without motion it is simply there.
function nextSlice() {
  $('wait').hidden = true;
  $('keep').hidden = true;
  hold.focus({ preventScroll: true });
  if (still.matches) { fresh(); describe(); return; }
  leaving = true;
  piece = null;
  renderer.setCut(liquid.cut, liquid.cut);
}

function leave(dt) {
  if (!leaving) return;
  arriving = Math.min(1, arriving + dt * (1.2 + arriving * 6));
  if (arriving < 1) return;
  leaving = false;
  fresh();
  describe();
}

function movePiece(dt) {
  if (!piece) return;
  piece.t += dt;
  const t = piece.t;
  // it hangs by one corner, gives in two jerks, then goes
  const hang = Math.min(1, t / 0.55) * 0.07 + Math.min(1, Math.max(0, t - 0.8) / 0.4) * 0.09;
  const fall = Math.max(0, t - 1.45);
  piece.angle = piece.side * (hang + fall * 0.11);
  if (t > 1.45 && piece.loose === null) {
    piece.loose = breadTop();
    // torn under the surface, it has nothing to splash
    if (piece.loose + piece.mid * view.h >= view.water) piece.sunk = 0;
    wave = Math.min(5, wave + 1);
    // the bare fork only ever rises past what has just left it
    if (gone) { target = Math.min(depth, EMPTY); $('wait').hidden = true; describe(); }
  }
  if (piece.loose !== null) {
    // sodden bread drops like a weight, and the wine brakes it to a slow sink
    if (piece.sunk === null) piece.v += view.h * 3.2 * dt;
    else {
      piece.sunk += dt;
      piece.v += (view.h * 0.3 - piece.v) * Math.min(1, dt * 9);
    }
    piece.fell += piece.v * dt;
    if (piece.sunk === null && piece.loose + piece.mid * view.h + piece.fell >= view.water) {
      piece.sunk = 0;
      wave = 5;
      soup.splash(view.x + view.w * 0.15, view.x + view.w * 0.85);
    }
  }
  const carry = piece.loose === null ? 0 : piece.loose - breadTop();
  piece.dy = carry + piece.fell;
  piece.dx = piece.side * Math.sin(fall * 1.4) * 14;
  if (piece.sunk > 1.6 || piece.dy > view.height) {
    piece = null;
    renderer.setCut(liquid.cut, liquid.cut);
    if (gone) liftEmpty();
  }
}

function simulate(seconds) {
  owed += seconds;
  let n = 0;
  const row = waterRow();
  // a slow frame lets the soaking run slow rather than making the next one slower
  while (owed >= STEP && n < 4) {
    drunk += liquid.step(STEP, row);
    owed -= STEP;
    simTime += STEP;
    n++;
  }
  if (n === 4) owed = 0;
}

let sinceLook = 0;
function look(dt) {
  sinceLook += dt;
  if (sinceLook < 0.25) return;
  sinceLook = 0;
  // which of the older words are up; the lowest come first
  const up = (k) => liquid.rise[k] > 0.5;
  if (level < 1 && (up(3) || up(4))) {
    level = 1;
    gloss('soper');
    say('Where it is wet, older words are showing: soper, souper.');
  }
  if (level < 2 && (up(1) || up(2))) {
    level = 2;
    gloss('sop');
    say('Higher up: soupe, and sop.');
  }
  if (level < 3 && up(0)) {
    level = 3;
    gloss('sup');
    say('The oldest: sūpan.');
  }
  if (simTime > 0 && !piece && !leaving && liquid.heavy() > 2.4) tear();
}

// Only a run of slow frames lowers the resolution, so one hitch (a tear, a new
// slice, a tab coming back) costs nothing, and a run of good ones restores it.
function judge(ms) {
  if (ms > 250) return;
  if (ms > 40) { slow++; quick = 0; } else if (ms < 22) { quick++; slow = Math.max(0, slow - 1); } else quick = 0;
  if (slow >= 24 && scale > 0.6) { scale *= 0.8; slow = 0; }
  if (quick >= 90 && scale < 1) { scale = Math.min(1, scale * 1.25); quick = 0; }
}

// Where bread stands in the wine, letters keep out of the way.
const standing = () => (!gone && (depth > 0.02 || target > 0) ? [view.x, view.x + view.w] : null);

// While it soaks, now and then a letter comes away at the waterline.
function leach(dt) {
  sinceLeach += dt;
  if (sinceLeach < 0.7 || depth < 0.05 || piece) return;
  sinceLeach = 0;
  const row = waterRow() / GH;
  const near = slice.lines.filter((l) => l.y > row - 0.04 && l.y < (liquid.lowest() + 1) / GH);
  if (!near.length) return;
  const line = near[Math.floor(Math.random() * near.length)];
  const side = Math.random() < 0.5 ? -0.02 : 1.02;
  soup.leach(line.text, view.x + view.w * side);
}

function draw() {
  const top = breadTop();
  const under = Math.max(0, Math.min(1, depth * 8));
  const ease = Math.min(1, awake / 6);
  const sway = still.matches ? 0 : ease * (Math.sin(time * 1.15) * 0.008 * (1 - under * 0.85) + speed * 0.012 * Math.sin(time * 6));
  const span = liquid.span(waterRow());
  const live = !still.matches && awake > 0;
  // judge the device by how long its own frames take
  const now = performance.now();
  if (live && paintedAt) judge(now - paintedAt);
  paintedAt = live ? now : 0;
  renderer.draw({
    width: view.width,
    height: view.height,
    dpr: Math.min(devicePixelRatio || 1, 2) * (live ? scale : 1),
    time: still.matches ? 0 : time,
    water: view.water,
    wave: still.matches ? 0 : wave,
    sway,
    bread: { x: view.x, y: top, w: view.w, h: view.h },
    piece,
    edges: span ? [view.x + (span[0] / GW) * view.w, view.x + (span[1] / GW) * view.w] : [1, 0],
    live,
    rise: liquid.rise,
  });
  // a resting picture from a software GPU comes a moment later: the fork waits for it
  if (renderer.direct || live) { forkWaits = null; drawFork(top, sway); }
  else forkWaits = [top, sway];
  Object.assign(hold.style, {
    left: `${view.x + view.w * 0.04}px`,
    top: `${top}px`,
    width: `${view.w * 0.92}px`,
    height: `${Math.max(60, Math.min((view.h * (liquid.lowest() + 1)) / GH, view.water - top))}px`,
  });
}

// A toasting fork: wooden grip, iron shank, three tines into the crust.
function drawFork(top, sway) {
  const cx = view.x + view.w / 2;
  const w = view.w;
  const h = view.h;
  const shoulder = top - h * 0.1;
  const grip = shoulder - h * 0.2;
  const thick = Math.max(5, w * 0.018);
  const reach = w * 0.15;
  const tip = top + h * 0.04;
  const tine = (x) => {
    // the middle one starts higher, where the crossbar is
    const bend = shoulder + h * (x === cx ? -0.02 : 0.045);
    return `M ${x - thick * 0.55} ${bend} L ${x + thick * 0.55} ${bend} L ${x + thick * 0.38} ${tip - thick} L ${x} ${tip + thick * 0.6} L ${x - thick * 0.38} ${tip - thick} Z`;
  };
  // wound the same way as the shank and tines, so the overlaps stay solid
  const yoke = `M ${cx + thick * 0.6} ${shoulder - h * 0.03}
    C ${cx + thick} ${shoulder + h * 0.02} ${cx + reach + thick * 0.6} ${shoulder} ${cx + reach + thick * 0.55} ${shoulder + h * 0.055}
    L ${cx + reach - thick * 0.55} ${shoulder + h * 0.055}
    C ${cx + reach - thick} ${shoulder + h * 0.018} ${cx - reach + thick} ${shoulder + h * 0.018} ${cx - reach + thick * 0.55} ${shoulder + h * 0.055}
    L ${cx - reach - thick * 0.55} ${shoulder + h * 0.055}
    C ${cx - reach - thick * 0.6} ${shoulder} ${cx - thick} ${shoulder + h * 0.02} ${cx - thick * 0.6} ${shoulder - h * 0.03} Z`;
  const shank = `M ${cx - thick * 0.5} ${grip} L ${cx + thick * 0.5} ${grip} L ${cx + thick * 0.6} ${shoulder - h * 0.02} L ${cx - thick * 0.6} ${shoulder - h * 0.02} Z`;
  $('tines').setAttribute('d', [shank, yoke, tine(cx - reach), tine(cx), tine(cx + reach)].join(' '));
  const g = thick * 1.7;
  $('handle').setAttribute('d', `M ${cx - g * 0.7} ${grip + h * 0.012} Q ${cx - g * 1.15} ${grip - h * 0.12} ${cx - g} ${-200} L ${cx + g} ${-200} Q ${cx + g * 1.15} ${grip - h * 0.12} ${cx + g * 0.7} ${grip + h * 0.012} Z`);
  [-reach, 0, reach].forEach((dx, i) => {
    const hole = $(`hole${i}`);
    hole.setAttribute('cx', cx + dx);
    hole.setAttribute('cy', tip);
    hole.setAttribute('rx', thick * 1.05);
    hole.setAttribute('ry', thick * 0.5);
    hole.style.display = gone ? 'none' : ''; // no bread, no holes in it
  });
  $('forkg').setAttribute('transform', `rotate(${(sway * 180) / Math.PI} ${cx} ${top})`);
}

function describe() {
  const pct = Math.round(Math.max(0, target) / DEEPEST * 100);
  hold.setAttribute('aria-valuenow', pct);
  hold.setAttribute('aria-valuetext', gone ? 'the fork is empty' : target <= 0 ? 'lifted, above the wine' : `${Math.round(target * 100)} percent under the wine`);
}

// Without motion, each action is one finished step: move, then let time pass at once.
function settle() {
  depth = target;
  const seconds = target > 0 ? 1.1 : 5;
  const row = waterRow();
  for (let t = 0; t < seconds; t += STEP) {
    drunk += liquid.step(STEP, row);
    simTime += STEP;
  }
  sinceLook = 1;
  look(0);
  offer(); // before the bowl speaks, so a screen reader is left with its words
  soup.step(0, standing());
  soup.draw();
  fieldStale = true;
  dirty = true;
}

function lower(to) {
  if (gone || leaving) return;
  target = Math.max(DRY, Math.min(DEEPEST, to));
  $('cue').classList.add('done');
  if (liquid.held() > 0) $('fresh').hidden = false;
  $('wait').hidden = !(still.matches && target > 0);
  describe();
  if (still.matches) settle();
  offer();
}
// The first dip from dry goes clean under the surface, not merely closer to it.
const nudge = (by) => lower(by > 0 && target < 0.02 ? 0.12 : by < 0 && target <= 0.12 ? DRY : target + by);
// A dip reaches further when less bread is left to reach with.
const dipDepth = () => Math.min(DEEPEST, DIP + Math.max(0, 1 - (liquid.lowest() + 1) / GH));
// Dipping an empty fork means wanting more bread.
// what has just slipped off is given time to fall and sink before new bread comes
const toggle = () => (leaving || (gone && piece) ? null : gone ? another() : lower(target > 0.03 ? DRY : dipDepth()));

function another() {
  nextSlice();
  say('A fresh slice.');
}

function input() {
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (e.target.closest('button, a')) return;
    drag = { y: e.clientY, from: target, moved: false, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
  });
  let passed = null;
  stage.addEventListener('pointermove', (e) => {
    if (passed && passed.id === e.pointerId) soup.stir(e.clientX, e.clientY, e.clientX - passed.x, e.clientY - passed.y);
    passed = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 7) drag.moved = true;
    if (!drag.moved) return;
    stage.classList.add('dragging');
    if (still.matches) drag.to = drag.from + dy / view.h;
    else lower(drag.from + dy / view.h);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.type === 'pointerup' && !drag.moved) toggle();
    else if (drag.to !== undefined) lower(drag.to);
    drag = null;
    stage.classList.remove('dragging');
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  addEventListener('keydown', (e) => { if (e.key === 'Tab') document.body.classList.add('tabbing'); });
  addEventListener('pointerdown', () => document.body.classList.remove('tabbing'), true);

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || shelf?.open) return;
    // a focused link or button keeps its own keys, but Escape always lifts
    if (e.key !== 'Escape' && e.target.closest('a, button')) return;
    const act = {
      ArrowDown: () => nudge(0.08),
      ArrowUp: () => nudge(-0.08),
      PageDown: () => nudge(0.24),
      PageUp: () => nudge(-0.24),
      Home: () => lower(DRY),
      End: () => lower(DEEPEST),
      ' ': () => !e.repeat && toggle(),
      Enter: () => !e.repeat && toggle(),
      Escape: () => lower(DRY),
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  $('fresh').addEventListener('click', another);
  $('keep').addEventListener('click', keep);
  $('wait').addEventListener('click', settle);
  addEventListener('resize', () => { layout(); piece = null; if (gone) liftEmpty(); renderer.setCut(liquid.cut, liquid.cut); dirty = true; });
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : STEP);
  last = now;
  time += dt;
  const stirring = piece || arriving > 0 || (!gone && depth > -0.01) || Math.abs(target - depth) > 0.0005;
  awake = stirring ? 12 : Math.max(0, awake - dt);
  if (!still.matches && awake > 0) {
    const before = depth;
    // wine is thick: the hand leads, the bread follows
    const pull = (target - depth) * Math.min(1, dt * 7);
    depth += Math.max(-dt * 0.75, Math.min(dt * 0.6, pull));
    speed = (depth - before) / Math.max(dt, 0.001);
    const crossing = (before + 0.01) * (depth + 0.01) < 0;
    wave = Math.min(5, wave * Math.exp(-dt * 1.6) + Math.abs(speed) * (depth > -0.01 ? dt * 14 : 0) + (crossing ? 1.6 : 0));
    if (!leaving) arriving = arriving < 0.002 ? 0 : arriving * Math.exp(-dt * 3.2);
    leave(dt);
    movePiece(dt);
    leach(dt);
    simulate(dt);
    look(dt);
    offer();
    // the last frame of a motion has no sway left in it
    if (awake < dt * 2) { awake = 0; speed = wave = 0; }
    fieldStale = true;
    dirty = true;
  }
  soup.step(dt, standing());
  setSpare(dt);
  if (renderer.present() && dirty) {
    if (fieldStale) renderer.setField(liquid.pack());
    fieldStale = false;
    draw();
    dirty = false;
  }
  requestAnimationFrame(frame);
}

async function start() {
  stage.hidden = false;
  try {
    renderer = new Renderer($('view'));
    await loadFonts();
  } catch (error) {
    stage.hidden = true;
    $('read').style.display = 'block';
    console.info('Sop: showing the reading version.', error.message);
    return;
  }
  soup = new Soup($('soup'), { still, say });
  layout();
  fresh();
  arriving = 0;
  makeShelf({ say, onClose: () => { dirty = true; if (!shelf.count && shown === 'kept') { gloss('start'); say(''); } } }).then((made) => { shelf = made; offer(); });
  input();
  describe();
  renderer.restored = () => {
    renderer.setSlice(slice);
    renderer.setCut(liquid.cut, liquid.cut);
    piece = null;
    if (gone) liftEmpty();
    fieldStale = true;
    dirty = true;
  };
  renderer.stage = () => {
    $('loading')?.remove();
    if (forkWaits) drawFork(...forkWaits);
    forkWaits = null;
  };
  requestAnimationFrame(frame);
  // a read-only peek at the state of the slice
  window.sop = {
    get state() { return { depth, target, simTime, level, tears, held: liquid.held() }; },
  };
}

start();
