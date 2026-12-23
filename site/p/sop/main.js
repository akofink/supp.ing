import { TW, TH, loadFonts, makeSlice } from './type.js';
import { Liquid, GW, GH } from './liquid.js';
import { Renderer } from './render.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const hold = $('hold');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const DRY = -0.04; // depth: how far the foot of the slice is under, in slice heights
const DIP = 0.3;
const DEEPEST = 0.8;
const STEP = 1 / 60;

const GLOSS = {
  start: ['Wel loved he by the morwe a sop in wyn.', 'Chaucer, about the Franklin'],
  soper: ['soupe: a slice of bread with broth poured over it. soper: to take the evening meal.', 'Old French'],
  sup: ['sūpan: to sup, to take liquid into the mouth.', 'Old English'],
  torn: ['You waited. The soaked end is gone.', 'lift it, or take a fresh slice'],
  spent: ['Nothing much left to dip.', 'take a fresh slice'],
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
let piece = null;
let dirty = true;
let fieldStale = true;
let arriving = 0; // a fresh slice comes down from above
let awake = 0; // seconds of motion left; at rest the page is a still life and draws nothing

function layout() {
  const width = innerWidth;
  const height = innerHeight;
  const h = Math.min(height * (width < height ? 0.5 : 0.585), (width * 0.88 * TH) / TW);
  const w = (h * TW) / TH;
  view = { width, height, w, h, x: (width - w) / 2, water: Math.round(height * 0.695) };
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
  piece = null;
  arriving = still.matches ? 0 : 1;
  gloss('start');
  fieldStale = true;
  $('fresh').hidden = true;
  $('fresh').classList.remove('urge');
  dirty = true;
}

function tear() {
  const result = liquid.tear();
  if (!result) return;
  tears++;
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
  const spent = liquid.held() < 0.34;
  gloss(spent ? 'spent' : 'torn');
  $('fresh').classList.add('urge');
  say('The soaked end tore off and sank.');
  dirty = true;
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
  }
  const carry = piece.loose === null ? 0 : piece.loose - breadTop();
  piece.dy = carry + fall * 22 + fall * fall * 15;
  piece.dx = piece.side * Math.sin(fall * 1.4) * 14;
  if (piece.dy > view.h * 0.9) {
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
  let one = 0;
  let two = 0;
  for (let i = 0; i < GW * GH; i++) {
    if (!liquid.inside[i] || ((i / GW) | 0) > liquid.cut[i % GW]) continue;
    if (liquid.rot[i] > 1.6) one++;
    if (liquid.rot[i] > 4) two++;
  }
  if (level < 1 && one > 220) {
    level = 1;
    gloss('soper');
    say('Where it is wet, older words are showing: soper, soupe.');
  }
  if (level < 2 && two > 220) {
    level = 2;
    gloss('sup');
    say('Deeper still: sūpan.');
  }
  if (simTime > 0 && !piece && liquid.heavy() > 2.4) tear();
}

function draw() {
  const top = breadTop();
  const under = Math.max(0, Math.min(1, depth * 8));
  const ease = Math.min(1, awake / 6);
  const sway = still.matches ? 0 : ease * (Math.sin(time * 1.15) * 0.008 * (1 - under * 0.85) + speed * 0.012 * Math.sin(time * 6));
  renderer.draw({
    width: view.width,
    height: view.height,
    dpr: Math.min(devicePixelRatio || 1, 2),
    time: still.matches ? 0 : time,
    water: view.water,
    wave: still.matches ? 0 : wave,
    sway,
    bread: { x: view.x, y: top, w: view.w, h: view.h },
    piece,
    live: !still.matches && awake > 0,
  });
  drawFork(top, sway);
  Object.assign(hold.style, {
    left: `${view.x + view.w * 0.04}px`,
    top: `${top}px`,
    width: `${view.w * 0.92}px`,
    height: `${Math.max(60, Math.min((view.h * (liquid.lowest() + 1)) / GH, view.water - top))}px`,
  });
}

function drawFork(top, sway) {
  const cx = view.x + view.w / 2;
  const w = view.w;
  const gap = w * 0.13;
  const neck = top - view.h * 0.085;
  const tip = top + view.h * 0.045;
  $('handle').setAttribute('d', `M ${cx} ${-80} L ${cx} ${neck}`);
  $('handle').style.strokeWidth = `${Math.max(6, w * 0.022)}px`;
  $('tines').setAttribute('d', `M ${cx - gap} ${tip} L ${cx - gap} ${neck + gap * 0.7} Q ${cx - gap} ${neck} ${cx} ${neck} Q ${cx + gap} ${neck} ${cx + gap} ${neck + gap * 0.7} L ${cx + gap} ${tip}`);
  $('tines').style.strokeWidth = `${Math.max(4, w * 0.014)}px`;
  $('forkg').setAttribute('transform', `rotate(${(sway * 180) / Math.PI} ${cx} ${top})`);
}

function describe() {
  const pct = Math.round(Math.max(0, target) / DEEPEST * 100);
  hold.setAttribute('aria-valuenow', pct);
  hold.setAttribute('aria-valuetext', target <= 0 ? 'lifted, above the wine' : `${Math.round(target * 100)} percent under the wine`);
}

// Without motion, each action is one finished step: move, then let time pass at once.
function settle() {
  depth = target;
  const seconds = target > 0 ? 1.6 : 5;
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
const toggle = () => lower(target > 0.03 ? DRY : dipDepth());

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
  $('fresh').addEventListener('click', () => {
    fresh();
    say('A fresh slice.');
    describe();
    $('wait').hidden = true;
    hold.focus({ preventScroll: true });
  });
  $('wait').addEventListener('click', settle);
  addEventListener('resize', () => { layout(); piece = null; renderer.setCut(liquid.cut, liquid.cut); dirty = true; });
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : STEP);
  last = now;
  time += dt;
  const stirring = piece || arriving > 0 || depth > -0.01 || Math.abs(target - depth) > 0.0005;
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
  renderer.stage = () => $('loading')?.remove();
  requestAnimationFrame(frame);
  // read by the screenshot scenario
  window.sop = {
    get state() { return { depth, target, simTime, level, tears, held: liquid.held() }; },
  };
}

start();
