import { TW, TH, loadFonts, makeSlice } from './type.js?v=5e280b15';
import { Liquid, GW, GH } from './liquid.js?v=5e280b15';
import { Renderer } from './render.js?v=5e280b15';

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
  gone: ['The bread has left the fork.', 'take a fresh slice'],
};

let renderer;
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
let piece = null;
let dirty = true;
let fieldStale = true;
let scale = 1; // share of full resolution while in motion; lowered when frames come slowly
let paintedAt = 0;
let slow = 0;
let arriving = 0; // a fresh slice comes down from above
let awake = 0; // seconds of motion left; at rest the page is a still life and draws nothing

function layout() {
  const width = innerWidth;
  const height = innerHeight;
  const tall = width < height;
  const h = Math.min(height * (tall ? 0.5 : 0.615), (width * 0.88 * TH) / TW);
  const w = (h * TW) / TH;
  view = { width, height, w, h, x: (width - w) / 2, water: Math.round(height * (tall ? 0.695 : 0.73)) };
  $('cue').style.top = `${view.water + Math.max(16, height * 0.028)}px`;
}

const breadTop = () => view.water - view.h * 1.004 + depth * view.h - arriving * view.height * 0.8;
const waterRow = () => ((view.water - breadTop()) / view.h) * GH;

function say(text) { $('say').textContent = text; }

function gloss(key) {
  const [line, by] = GLOSS[key];
  $('line').textContent = line;
  $('by').textContent = by;
}

function fresh(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  slice = makeSlice(seed);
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
  // a slice already torn and more than half eaten by the wine cannot hold on:
  // the next thing to give way is all that is left
  const last = tears > 0 && liquid.held() < 0.55;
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
  };
  if (!piece) renderer.setCut(liquid.cut, liquid.cut);
  gloss(gone ? 'gone' : 'torn');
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
    wave = Math.min(5, wave + 3.5);
    if (gone) liftEmpty();
  }
  const carry = piece.loose === null ? 0 : piece.loose - breadTop();
  piece.dy = carry + fall * 22 + fall * fall * 15;
  piece.dx = piece.side * Math.sin(fall * 1.4) * 14;
  // all that was left is a long way from the wine once the fork has risen
  if (piece.dy > (gone ? view.height : view.h * 0.9)) {
    piece = null;
    renderer.setCut(liquid.cut, liquid.cut);
  }
}

function simulate(seconds) {
  owed += seconds;
  let n = 0;
  const row = waterRow();
  while (owed >= STEP && n < 8) {
    liquid.step(STEP, row);
    owed -= STEP;
    simTime += STEP;
    n++;
  }
  if (n === 8) owed = 0;
}

let sinceLook = 0;
function look(dt) {
  sinceLook += dt;
  if (sinceLook < 0.25) return;
  sinceLook = 0;
  // how far up the slice has the soaking reached? older words live higher
  let reach = 1;
  for (let y = GH - 1; y > 0; y--) {
    let n = 0;
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (liquid.inside[i] && y <= liquid.cut[x] && liquid.rot[i] > 1.3) n++;
    }
    if (n > 30) reach = y / GH;
  }
  if (level < 1 && reach < 0.93) {
    level = 1;
    gloss('soper');
    say('Where it is wet, older words are showing: soper, souper.');
  }
  if (level < 2 && reach < 0.6) {
    level = 2;
    gloss('sop');
    say('Higher up: soupe, and sop.');
  }
  if (level < 3 && reach < 0.3) {
    level = 3;
    gloss('sup');
    say('The oldest: sūpan.');
  }
  if (simTime > 0 && !piece && liquid.heavy() > 2.4) tear();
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
  if (live && paintedAt) slow = slow * 0.6 + Math.min(100, now - paintedAt) * 0.4;
  paintedAt = live ? now : 0;
  if (slow > 45 && scale > 0.55) {
    scale *= 0.75;
    slow = 0;
  }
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
  });
  drawFork(top, sway);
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
    liquid.step(STEP, row);
    simTime += STEP;
  }
  sinceLook = 1;
  look(0);
  fieldStale = true;
  dirty = true;
}

function lower(to) {
  if (gone) return;
  target = Math.max(DRY, Math.min(DEEPEST, to));
  $('cue').classList.add('done');
  if (liquid.held() > 0) $('fresh').hidden = false;
  $('wait').hidden = !(still.matches && target > 0);
  describe();
  if (still.matches) settle();
}
// The first dip from dry goes clean under the surface, not merely closer to it.
const nudge = (by) => lower(by > 0 && target < 0.02 ? 0.12 : by < 0 && target <= 0.12 ? DRY : target + by);
// A dip reaches further when less bread is left to reach with.
const dipDepth = () => Math.min(DEEPEST, DIP + Math.max(0, 1 - (liquid.lowest() + 1) / GH));
// Dipping an empty fork means wanting more bread.
const toggle = () => (gone ? another() : lower(target > 0.03 ? DRY : dipDepth()));

function another() {
  fresh();
  say('A fresh slice.');
  describe();
  $('wait').hidden = true;
  hold.focus({ preventScroll: true });
}

function input() {
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    drag = { y: e.clientY, from: target, moved: false, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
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
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('a, button')) return;
    const act = {
      ArrowDown: () => nudge(0.08),
      ArrowUp: () => nudge(-0.08),
      ' ': () => !e.repeat && toggle(),
      Enter: () => !e.repeat && toggle(),
      Escape: () => lower(DRY),
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  $('fresh').addEventListener('click', another);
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
    arriving = arriving < 0.002 ? 0 : arriving * Math.exp(-dt * 3.2);
    movePiece(dt);
    simulate(dt);
    look(dt);
    // the last frame of a motion has no sway left in it
    if (awake < dt * 2) { awake = 0; speed = wave = 0; }
    fieldStale = true;
    dirty = true;
  }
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
  layout();
  fresh();
  arriving = 0;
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
  renderer.stage = () => $('loading')?.remove();
  requestAnimationFrame(frame);
  // a read-only peek at the state of the slice
  window.sop = {
    get state() { return { depth, target, simTime, level, tears, held: liquid.held() }; },
  };
}

start();
