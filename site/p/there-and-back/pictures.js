// Everything that is sewn once and then moved about.
import { drawLow } from './letters.js';
import { WOOL as W, stem, satin, laid, running, tint, rnd, reseed, path } from './thread.js';

const poly = (...p) => `M${p.map((q) => q.join(',')).join('L')}Z`;
const oval = (x, y, a, b) => `M${x - a},${y}C${x - a},${y - b * 1.33} ${x + a},${y - b * 1.33} ${x + a},${y}C${x + a},${y + b * 1.33} ${x - a},${y + b * 1.33} ${x - a},${y}Z`;

// A person in the manner of the old hangings: long neck, big hands, tunic, hose.
// Faces are bare linen inside a line.
const SKIN = [226, 205, 164];
export function person(c, x, y, { tunic = W.red, hose = W.teal, hair = W.brown, face = 1, arms = [], lean = 0, sit = false, trim = W.gold, k = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(face * k, k);
  if (!sit) {
    satin(c, 'M-7,-34L-9,-4', hose, 8); satin(c, 'M7,-34L10,-4', hose, 8);
    satin(c, 'M-9,-2L-2,-1', W.ink, 6); satin(c, 'M10,-2L18,-1', W.ink, 6);
  }
  c.save(); c.transform(1, 0, lean, 1, 0, 0);
  laid(c, 'M-12,-82Q0,-88 12,-82L17,-32Q0,-26 -17,-32Z', tunic, { angle: 1.45, couch: 11, w: 2.4 });
  stem(c, 'M-13,-58Q0,-54 13,-58', trim, 3); stem(c, 'M-15,-35Q0,-29 16,-35', trim, 2.6);
  c.fillStyle = tint(SKIN); c.fill(new Path2D('M-4,-84L-3,-97L6,-97L5,-83Z'));
  stem(c, 'M-4,-84L-3,-95M5,-84L6,-95', W.ink, 1.9);
  c.fill(new Path2D('M-9,-106C-10,-120 12,-122 12,-107L15,-102L11,-100C11,-92 3,-92 -2,-94C-8,-96 -9,-102 -9,-106Z'));
  stem(c, 'M12,-110L15,-102L11,-100C11,-92 3,-92 -2,-94C-8,-96 -9,-102 -9,-108', W.ink, 1.9);
  satin(c, 'M-9,-104C-11,-120 8,-123 12,-112', hair, 8);
  c.fillStyle = tint(W.ink); c.beginPath(); c.arc(6.5, -106, 1.5, 0, 7); c.fill();
  stem(c, 'M6,-98L11,-98', W.red, 1.3);
  for (const a of arms) {
    satin(c, a.d, tunic, 8);
    const p = path(a.d).at(-1), q = path(a.d)[0].at(-3) ?? p[0], end = p.at(-1);
    const r = Math.atan2(end[1] - p.at(-3)[1], end[0] - p.at(-3)[0]);
    c.save(); c.translate(...end); c.rotate(r); c.fillStyle = tint(SKIN);
    const hand = a.point ? 'M0,-4L7,-4L19,-2L19,1L9,2L9,5L1,5Z' : 'M0,-4L8,-5L13,-2L12,3L6,5L0,4Z';
    c.fill(new Path2D(hand)); stem(c, hand, W.ink, 1.6); c.restore();
    void q;
  }
  c.restore(); c.restore();
}

// The boat, 270 long, pointed at both ends, so that it need never turn round. Deck at y -14, keel at y 26.
export function boat(c) {
  reseed(11);
  const hull = 'M-124,-34C-108,6 -70,26 0,26C70,26 108,6 124,-34L112,-34C96,-18 60,-13 0,-13C-60,-13 -96,-18 -112,-34Z';
  c.save(); c.beginPath(); c.clip(new Path2D(hull));
  const stripes = [W.red, W.gold, W.blue, W.buff, W.red];
  stripes.forEach((col, i) => { const y = -26 + i * 9.5; laid(c, `M-130,${y - 14}Q0,${y + 24} 130,${y - 14}L130,${y - 2}Q0,${y + 34} -130,${y - 2}Z`, col, { angle: 0, couch: 17, edge: null }); stem(c, `M-130,${y - 14}Q0,${y + 24} 130,${y - 14}`, W.ink, 2); });
  c.restore();
  stem(c, hull, W.ink, 3.4);
  for (const m of [-1, 1]) {
    c.save(); c.scale(m, 1);
    satin(c, 'M118,-30C126,-46 122,-62 130,-72C137,-81 149,-78 148,-69C147,-62 139,-63 139,-68', W.gold, 7.5);
    stem(c, 'M113,-32C121,-46 117,-62 125,-75', W.ink, 2.2);
    c.restore();
  }
}
// Mast and striped sail, clear of the heads of the crew. `up` is how high there is room to go.
export function sail(c, up) {
  reseed(14);
  satin(c, `M0,-4L0,${-up + 6}`, W.brown, 6);
  const a = -92, b = -up + 16, n = 6, at = (t, y) => { const k = (y - b) / (a - b), half = 62 + 34 * k, bow = Math.sin(k * Math.PI) * 9; return -half + bow * 0.4 + (half * 2 + bow) * t; };
  const cols = [W.red, W.buff, W.blue, W.gold, W.red, W.buff];
  for (let i = 0; i < n; i++) {
    const l = i / n, r = (i + 1) / n, m = (a + b) / 2, hem = (t) => a + Math.sin(t * Math.PI) * 8;
    laid(c, `M${at(l, b)},${b}Q${at(l, m) + 7},${m} ${at(l, a)},${hem(l)}L${at(r, a)},${hem(r)}Q${at(r, m) + 7},${m} ${at(r, b)},${b}Z`, cols[i], { angle: 1.57, couch: 15, w: 2.6 });
  }
  satin(c, `M-70,${b - 2}L70,${b - 2}`, W.brown, 6);
  stem(c, `M-90,${a + 1}L-112,-30M93,${a + 1}L112,-30`, W.ink, 2);
  laid(c, `M0,${-up - 6}L30,${-up + 1}L0,${-up + 9}Z`, W.gold, { angle: 0, couch: 0, w: 2 });
}
// The steersman stands at the stern (left) with the oar over the side.
export function steersman(c) {
  reseed(5);
  person(c, 0, 0, { tunic: W.teal, hose: W.red, hair: W.gold, trim: W.gold, arms: [{ d: 'M-6,-76Q-16,-64 -20,-54' }, { d: 'M8,-76Q0,-64 -13,-56' }] });
  satin(c, 'M-12,-70L-40,14', W.brown, 4.5);
  laid(c, 'M-34,4L-46,38L-56,34L-42,2Z', W.buff, { angle: 1.9, couch: 0, w: 2.2 });
}

export function fish(c, col = W.red, belly = W.gold) {
  laid(c, 'M-26,0C-14,-15 10,-15 24,-2C10,13 -12,12 -26,0Z', col, { angle: 0.1, couch: 7, w: 2.2 });
  laid(c, 'M-24,0L-40,-11L-36,0L-40,11Z', belly, { angle: 1.3, couch: 0, w: 2 });
  stem(c, 'M8,-9Q2,0 8,8', W.ink, 1.8); c.fillStyle = tint(W.ink); c.beginPath(); c.arc(15, -3, 2, 0, 7); c.fill();
}
export function loaf(c) { laid(c, 'M-24,8C-28,-14 28,-14 24,8Q0,14 -24,8Z', W.gold, { angle: 0.05, couch: 0, w: 2.4 }); stem(c, 'M-10,-7L-5,4M2,-9L6,4M13,-6L16,4', W.brown, 2.2); }
export function cask(c) { laid(c, 'M-20,-15Q0,-20 20,-15Q27,0 20,15Q0,20 -20,15Q-27,0 -20,-15Z', W.brown, { angle: 0, couch: 0, w: 2.4 }); stem(c, 'M-12,-17Q-17,0 -12,17M12,-17Q17,0 12,17', W.gold, 3); }
export function cheese(c) { laid(c, 'M-22,10L-22,-4L18,-14Q26,-4 24,10Z', W.buff, { angle: 0, couch: 0, w: 2.4 }); stem(c, 'M-22,-4L24,-3', W.ink, 1.8); c.fillStyle = tint(W.gold, -0.25); for (const [x, y, r] of [[-8, 4, 3], [6, 5, 2], [14, 0, 2.4]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
export function onion(c) { laid(c, 'M0,-13C22,-10 20,13 0,13C-20,13 -22,-10 0,-13Z', W.rose, { angle: 1.57, couch: 0, w: 2.2 }); stem(c, 'M0,-13Q2,-22 8,-26M0,-13Q-3,-21 -7,-24', W.sage, 2.6); }

export function gull(c, up) {
  laid(c, 'M-22,2C-10,-9 10,-8 20,-3L29,0L20,3C8,10 -10,9 -22,2Z', W.bone, { angle: 0.1, couch: 0, w: 2 });
  laid(c, up ? 'M-8,-3L-22,-36L2,-22L9,-5Z' : 'M-8,-1L-24,24L2,18L9,1Z', W.blue, { angle: up ? 1.2 : -1, couch: 9, w: 2 });
  c.fillStyle = tint(W.ink); c.beginPath(); c.arc(17, -1.5, 1.6, 0, 7); c.fill();
  stem(c, 'M22,0L30,1', W.gold, 2.4);
}
// A sea beast, 330 long, drawn with the waterline at y 0.
export function whale(c) {
  reseed(21);
  laid(c, 'M-150,26C-130,-10 -70,-52 20,-50C100,-48 150,-20 156,18C158,40 120,60 40,62C-40,64 -100,52 -150,26Z', W.blue, { angle: -0.06, couch: 12, w: 3.4 });
  laid(c, 'M156,18C158,40 120,60 40,62C60,48 110,34 156,18Z', W.buff, { angle: -0.2, couch: 0, w: 2.4 });
  laid(c, 'M-146,26C-170,16 -182,-8 -206,-14C-196,2 -200,12 -212,28C-190,24 -168,36 -146,26Z', W.red, { angle: 0.4, couch: 0, w: 2.6 });
  stem(c, 'M150,16Q120,30 92,26', W.ink, 2.6);
  c.fillStyle = tint(W.bone); c.beginPath(); c.arc(98, -4, 9, 0, 7); c.fill(); stem(c, oval(98, -4, 9, 7), W.ink, 2.2);
  c.fillStyle = tint(W.ink); c.beginPath(); c.arc(100, -5, 3.4, 0, 7); c.fill();
  for (let i = 0; i < 5; i++) stem(c, `M${-90 + i * 32},${-14 - i * 3}q8,-12 18,0`, W.gold, 2.6);
}
// The star with hair.
export function comet(c) {
  reseed(31);
  for (let i = 0; i < 7; i++) stem(c, `M-14,${-9 + i * 3}Q-60,${-16 + i * 5} -112,${-34 + i * 11}`, i % 2 ? W.gold : W.red, 3);
  laid(c, 'M18,0L6,-6L4,-19L-5,-8L-18,-9L-10,0L-18,10L-5,8L4,19L6,6Z', W.gold, { angle: 0.6, couch: 0, edge: W.red, w: 2.8 });
}
export function star(c) { for (const a of [0, 0.785, 1.571, 2.356]) stem(c, `M${Math.cos(a) * 8},${Math.sin(a) * 8}L${-Math.cos(a) * 8},${-Math.sin(a) * 8}`, W.bone, 2); }

function tree(c, x, y, a = W.sage, b = W.red) {
  c.save(); c.translate(x, y);
  laid(c, 'M-7,0C-3,-30 -9,-60 -4,-92L5,-92C8,-60 3,-30 9,0Z', b, { angle: 1.57, couch: 0, w: 2.4 });
  satin(c, 'M0,-88C-30,-96 -36,-124 -14,-130C8,-134 14,-112 -2,-108', a, 8);
  satin(c, 'M2,-88C34,-92 42,-120 22,-130C6,-138 -8,-152 6,-164', W.gold, 7);
  satin(c, 'M-1,-70C-22,-72 -34,-62 -38,-48', a, 6); satin(c, 'M3,-64C22,-66 32,-54 36,-42', W.teal, 6);
  for (const [px, py] of [[-38, -44], [36, -38], [6, -168], [-4, -106]]) laid(c, oval(px, py, 8, 7), a, { angle: 0.5, couch: 0, w: 2 });
  c.restore();
}
// Ground: bands of laid wool, sloping into the water on the side the sea is.
function ground(c, w, depth) {
  const bands = [[W.sage, 0], [W.gold, 26], [W.sage, 50], [W.teal, 82], [W.brown, 124], [W.rose, 236], [W.brown, 262], [W.ink, 372], [W.brown, 398], [W.rose, 520], [W.brown, 548]].filter(([, y]) => y < depth);
  const low = depth + 30, top = (y) => `M-${200 - y * 0.6},${low}C-${110 - y * 0.5},${low * 0.62 + y * 0.3} -40,${y + 6} 90,${y}C180,${y - 8} 300,${y + 6} ${w},${y}`;
  bands.forEach(([col, y], i) => {
    laid(c, `${top(y)}L${w},${low}Z`, col, { angle: 0.03, couch: 15, edge: null });
    stem(c, top(y), W.ink, 3);
  });
}
// The three shores. Each is drawn with the water to the left, and mirrored when it is to the right.
export function hutShore(c, w, depth) {
  reseed(61); ground(c, w, depth);
  tree(c, 420, 2, W.teal);
  laid(c, 'M480,0L480,-62L640,-62L640,0Z', W.buff, { angle: 1.57, couch: 16 });
  laid(c, 'M458,-58Q560,-160 662,-58Z', W.gold, { angle: 0.9, couch: 12 });
  laid(c, 'M540,0L540,-44Q558,-56 576,-44L576,0Z', W.ink, { angle: 1.57, couch: 0 });
}
export function towerShore(c, w, depth) {
  reseed(62); ground(c, w, depth);
  laid(c, 'M452,4Q500,-50 545,-54L645,-54Q690,-50 730,4Z', W.teal, { angle: 0, couch: 14 });
  laid(c, 'M540,-52L540,-150L652,-150L652,-52Z', W.buff, { angle: 0, couch: 18 });
  laid(c, 'M530,-150L530,-176L548,-176L548,-164L566,-164L566,-176L586,-176L586,-164L606,-164L606,-176L626,-176L626,-164L644,-164L644,-176L662,-176L662,-150Z', W.red, { angle: 0, couch: 0 });
  laid(c, 'M580,-52L580,-94Q596,-112 612,-94L612,-52Z', W.ink, { angle: 1.57, couch: 0 });
  for (const x of [558, 634]) laid(c, `M${x - 6},-112L${x - 6},-126Q${x},-134 ${x + 6},-126L${x + 6},-112Z`, W.blue, { angle: 1.57, couch: 0, w: 2.2 });
  tree(c, 420, 2, W.sage, W.blue);
}
export function hallShore(c, w, depth) {
  reseed(63); ground(c, w, depth);
  // what wore off is still down there
  for (const [ch, x, y, r] of [['*', 120, 206, 0.3], ['a', 236, 200, -0.5], ['n', 330, 214, 0.35], ['e', 452, 196, 1.9]]) if (y < depth - 60) { c.save(); c.translate(x, y); c.rotate(r); c.scale(0.7, 0.7); drawLow(c, ch, W.buff); c.restore(); }
  for (const x of [610, 688, 766]) { laid(c, `M${x},0L${x},-96L${x + 12},-96L${x + 12},0Z`, W.red, { angle: 1.57, couch: 0, w: 2.4 }); if (x < 760) stem(c, `M${x + 12},-92Q${x + 45},-134 ${x + 78},-92`, W.ink, 3.4); }
  laid(c, 'M592,-116L804,-116L788,-168L608,-168Z', W.blue, { angle: 1.57, couch: 13 });
  laid(c, 'M592,-116L804,-116L804,-100L592,-100Z', W.gold, { angle: 0, couch: 0 });
  for (const x of [608, 788]) satin(c, `M${x},-168Q${x + (x > 700 ? 10 : -10)},-190 ${x + (x > 700 ? 22 : -22)},-186`, W.gold, 6);
  tree(c, 880, 2, W.teal, W.brown);
}

// The table for two, half round, as they had it. Cloth top at y -44.
export function table(c) {
  reseed(71);
  laid(c, 'M-170,-50Q0,-74 170,-50L170,-30Q0,-6 -170,-30Z', W.bone, { angle: 0, couch: 19 });
  laid(c, 'M-170,-30Q0,-6 170,-30L160,8Q0,34 -160,8Z', W.red, { angle: 1.57, couch: 0 });
  for (let i = 0; i < 9; i++) { const x = -146 + i * 36.5, y = -22 + 13 * (1 - (x / 150) ** 2); stem(c, `M${x},${y}L${x + 9},${y + 13}L${x},${y + 26}L${x - 9},${y + 13}Z`, W.gold, 2.4); }
}
export function bowl(c) { laid(c, 'M-20,-12L20,-12Q17,8 0,8Q-17,8 -20,-12Z', W.blue, { angle: 0, couch: 0, w: 2.6 }); stem(c, 'M-20,-12Q0,-18 20,-12Q0,-6 -20,-12', W.gold, 2.6); satin(c, 'M9,-13L22,-34', W.brown, 3.4); }
export function candle(c) { satin(c, 'M0,0L0,-34', W.bone, 7); satin(c, 'M-9,0L9,0', W.gold, 5); satin(c, 'M0,-38C-7,-46 0,-52 0,-60C0,-52 7,-46 0,-38', W.gold, 4); }

// One repeat of the border, 720 long and 46 high: slanting bars, birds, beasts and leaves between them.
export function border(c, h, flip) {
  reseed(flip ? 82 : 81);
  const cells = 6, w = 720 / cells;
  for (let i = 0; i < cells; i++) {
    const x = i * w, col = [W.red, W.teal, W.gold, W.blue, W.sage, W.red][i];
    for (const o of [0, 11]) stem(c, `M${x + o + (i % 2 ? 0 : 16)},7L${x + o + (i % 2 ? 16 : 0)},${h - 7}`, o ? W.gold : col, 3);
    const m = x + w / 2 + 14, y = h / 2, s = (i + (flip ? 1 : 0)) % 3;
    c.save(); c.translate(m, y); c.scale((i % 2 ? -1 : 1) * h / 46, h / 46);
    if (s === 0) { // a bird that has seen something
      laid(c, 'M-22,4C-12,-10 6,-8 12,-2C12,10 -8,13 -22,4Z', col, { angle: 0.2, couch: 0, w: 1.9 });
      stem(c, 'M10,-2Q18,-6 17,-13Q24,-17 27,-11L33,-9M-2,9L-2,16M4,8L5,16', W.ink, 2); satin(c, 'M-14,1Q-6,-6 4,1', W.gold, 5);
    } else if (s === 1) { // a beast eating its own tail
      laid(c, 'M-24,-2C-14,-9 6,-9 18,-5L18,5C6,3 -14,7 -24,5Z', col, { angle: 0, couch: 0, w: 1.9 });
      stem(c, 'M-20,5L-23,16M-14,5L-12,16M10,4L8,16M16,4L20,16M-24,0C-38,-4 -36,-18 -24,-16C-10,-15 6,-20 20,-15', W.ink, 2);
      laid(c, 'M17,-5L22,-15L27,-10L36,-7L30,0L18,4Z', col, { angle: 0.4, couch: 0, w: 1.9 });
    } else { // a leaf
      satin(c, 'M-26,8C-10,14 -6,-12 10,-6C22,0 14,10 8,6', col, 5); satin(c, 'M-8,-1Q-12,-13 -22,-10M12,-6Q18,-15 28,-12', W.gold, 4.5);
    }
    c.restore();
  }
}

// One repeat of the sea, `w` long: rows of wool, each a different water, tied down like a hanging.
export function sea(c, w, depth) {
  reseed(91);
  const row = [[W.bone, 5], [W.teal, 15], [W.blue, 19], [W.sage, 11], [W.blue, 22], [W.deep, 18], [W.teal, 14], [W.deep, 26], [W.blue, 14], [W.deep, 34]];
  let y = 0, i = 0;
  const wave = (yy, a, n, ph) => (x) => yy + a * Math.sin((x / w) * Math.PI * 2 * n + ph);
  let top = () => 0;
  while (y < depth) {
    let [col, h] = row[i < row.length ? i : 4 + (i % 6)];
    if (i >= row.length) h += 10;
    const next = i === 0 ? (() => h) : wave(y + h, Math.min(5, 1.6 + i * 0.6), 4 + (i * 3) % 5, i * 1.9);
    const f = top;
    c.save(); c.beginPath(); c.moveTo(0, f(0));
    for (let x = 0; x <= w; x += 6) c.lineTo(x, f(x));
    for (let x = w; x >= 0; x -= 6) c.lineTo(x, next(x) + 1);
    c.clip();
    c.fillStyle = tint(col, -0.24); c.fillRect(0, y - 14, w, h + 28);
    for (let q = -8; q < h + 10; q += 2.3) {
      const l = (rnd() - 0.5) * 0.2, t = Math.max(0, Math.min(1, q / h));
      const at = (x) => f(x) * (1 - t) + next(x) * t + (q < 0 ? q : q > h ? q - h : 0);
      const go = () => { c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, at(x)); c.stroke(); };
      c.strokeStyle = tint(col, l); c.lineWidth = 2; go();
      c.strokeStyle = tint(col, l + 0.24, 0.4); c.lineWidth = 0.6; c.save(); c.translate(0, -0.5); go(); c.restore();
    }
    const gap = 16, n = Math.round(w / gap);
    for (let k = 0; k < n; k++) {
      const x = (k + ((i * 0.37) % 1)) * (w / n);
      c.strokeStyle = 'rgba(10,16,24,.2)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + 1, f(x)); c.lineTo(x + 1, next(x)); c.stroke();
      c.strokeStyle = tint(col, i % 2 ? 0.16 : -0.3); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, f(x)); c.lineTo(x, next(x)); c.stroke();
    }
    c.restore();
    if (i) { const p = []; for (let x = -6; x <= w + 6; x += 6) p.push([x, f(x)]); stem(c, [p], i % 3 === 0 ? W.ink : i % 3 === 1 ? W.gold : W.bone, i % 3 === 1 ? 2.6 : 3); }
    top = next; y += h; i++;
  }
}
export { oval, poly, running };
