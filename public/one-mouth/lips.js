// The mouth and its spoon, drawn from a few numbers. Units are its own; centre is 0,0.
import { el } from './glyphs.js?v=2e6dc8d2';

const lerp = (a, b, t) => a + (b - a) * t;
const f = (n) => Math.round(n * 10) / 10;

export const halfWidth = (spread) => lerp(120, 320, spread);

// The lips and the opening between them, as path data.
export function outline(spread, open, hiss = 0, bunch = 0) {
  const W = halfWidth(spread) * (1 - bunch * .12);
  const pucker = Math.min(1, 1 - spread + bunch * .5);
  const jaw = open * 190;
  const hu = hiss * 17 + jaw * 0.62;          // aperture above the middle
  const hl = hiss * 17 + jaw * 1.05;          // and below
  const tu = lerp(62, 104, pucker) * (1 - open * .28) * (1 + bunch * .35);
  const tl = lerp(84, 138, pucker) * (1 - open * .24) * (1 + bunch * .3);
  const a = W * lerp(.86, .7, pucker);
  const parted = Math.min(1, hu / 22);
  const ax = parted * a + (1 - parted) * W * .93;
  const k = lerp(.5, .72, pucker);
  const cy = -(1 - open) * lerp(0, 16, spread);

  // outer outline, with a bow on top
  const top = -(hu + tu), low = hl + tl;
  const bow = `M${f(-W)} ${f(cy)}` +
    `C${f(-W * .74)} ${f(top * .46)} ${f(-W * .5)} ${f(top)} ${f(-W * .22)} ${f(top)}` +
    `C${f(-W * .11)} ${f(top)} ${f(-W * .06)} ${f(top + tu * .26)} 0 ${f(top + tu * .26)}` +
    `C${f(W * .06)} ${f(top + tu * .26)} ${f(W * .11)} ${f(top)} ${f(W * .22)} ${f(top)}` +
    `C${f(W * .5)} ${f(top)} ${f(W * .74)} ${f(top * .46)} ${f(W)} ${f(cy)}`;
  const outer = bow +
    `C${f(W * .8)} ${f(low * .78)} ${f(W * .46)} ${f(low)} 0 ${f(low)}` +
    `C${f(-W * .46)} ${f(low)} ${f(-W * .8)} ${f(low * .78)} ${f(-W)} ${f(cy)}Z`;
  const roof = -hu * (hu < 40 ? .8 : 1.05);
  const hole = `M${f(-ax)} ${f(cy * .5)}` +
    `C${f(-ax)} ${f(-hu * 1.33 * k * 1.2)} ${f(-ax * k)} ${f(-hu * 1.33)} 0 ${f(roof)}` +
    `C${f(ax * k)} ${f(-hu * 1.33)} ${f(ax)} ${f(-hu * 1.33 * k * 1.2)} ${f(ax)} ${f(cy * .5)}` +
    `C${f(ax)} ${f(hl * 1.33 * k)} ${f(ax * k)} ${f(hl)} 0 ${f(hl)}` +
    `C${f(-ax * k)} ${f(hl)} ${f(-ax)} ${f(hl * 1.33 * k)} ${f(-ax)} ${f(cy * .5)}Z`;
  const upper = bow + `L${f(ax)} ${f(cy * .5)}` +
    `C${f(ax)} ${f(-hu * 1.33 * k * 1.2)} ${f(ax * k)} ${f(-hu * 1.33)} 0 ${f(roof + (hu < 2 ? 6 : 0))}` +
    `C${f(-ax * k)} ${f(-hu * 1.33)} ${f(-ax)} ${f(-hu * 1.33 * k * 1.2)} ${f(-ax)} ${f(cy * .5)}Z`;
  return { W, hu, hl, tu, tl, ax, k, cy, jaw, low, top, outer, hole, upper };
}

export function createMouth(parent, { id = 'aperture-clip', spoon: fed = true } = {}) {
  const root = el('g', {}, parent);
  const clipId = id;
  const clip = el('clipPath', { id: clipId }, el('defs', {}, root));
  const clipPath = el('path', {}, clip);

  const chin = el('path', { class: 'chin' }, root);
  const face = el('g', { transform: 'rotate(-3.5) skewX(-3)' }, root);
  const lips = el('path', { class: 'lips' }, face);
  const upper = el('path', { class: 'lip-upper' }, face);
  const cavity = el('path', { class: 'cavity' }, face);
  const inside = el('g', { 'clip-path': `url(#${clipId})` }, face);
  const tongue = el('path', { class: 'tongue' }, inside);
  const groove = el('path', { class: 'groove' }, inside);
  const stain = el('path', { class: 'stain' }, inside);
  const teethTop = el('path', { class: 'teeth' }, inside);
  const gold = el('path', { class: 'gold' }, inside);
  const teethLow = el('path', { class: 'teeth' }, inside);
  const gaps = el('path', { class: 'teeth-gaps' }, inside);
  const gap = el('path', { class: 'tooth-gap' }, inside);
  const seam = el('path', { class: 'seam' }, face);
  const shineLow = el('path', { class: 'shine' }, face);
  const shineUp = el('path', { class: 'shine' }, face);
  const cues = el('path', { class: 'cues' }, face);
  const lick = el('path', { class: 'lick' }, face);
  const lickLine = el('path', { class: 'lick-line' }, face);
  const drip = el('path', { class: 'drip' }, face);

  const stream = el('path', { class: 'stream' }, root);

  // the spoon lies along its own x axis: bowl at the origin, handle away to the right
  const spoon = el('g', { class: 'spoon' }, root);
  if (!fed) spoon.style.display = stream.style.display = 'none';
  el('path', { class: 'handle', d: 'M70 -11C150 -5 220 -20 470 -27C506 -27 506 27 470 27C220 20 150 5 70 11Z' }, spoon);
  el('ellipse', { class: 'bowl', cx: 0, cy: 0, rx: 92, ry: 58 }, spoon);
  el('ellipse', { class: 'hollow', cx: -3, cy: 0, rx: 76, ry: 44 }, spoon);
  const broth = el('g', {}, spoon);
  el('ellipse', { class: 'broth', cx: -4, cy: 2, rx: 70, ry: 38 }, broth);
  el('path', { class: 'glint', d: 'M-52 -10Q-30 -27 4 -26' }, broth);
  el('circle', { class: 'fleck', cx: 18, cy: 12, r: 7 }, broth);
  el('circle', { class: 'fleck', cx: -28, cy: 14, r: 5 }, broth);

  // s: {spread, open, hiss (0..1), broth (0..1 full), phase (dash offset)}
  function draw({ spread, open, hiss, broth: level, phase, licking = 0, dripping = 0, sides = true, pucker: bunch = 0, feed = 0, gone = 0, arrows = true }) {
    const { W, hu, hl, tu, tl, ax, k, cy, jaw, outer, hole, upper: top_ } = outline(spread, open, hiss, bunch);
    lips.setAttribute('d', outer);

    cavity.setAttribute('d', hole);
    clipPath.setAttribute('d', hole);
    cavity.style.display = hu > 1 ? '' : 'none';
    inside.style.display = hu > 1 ? '' : 'none';

    upper.setAttribute('d', top_);

    seam.setAttribute('d', hu > 1 ? '' : `M${f(-W)} ${f(cy)}C${f(-W * .6)} 6 ${f(-W * .24)} -10 0 6C${f(W * .24)} -10 ${f(W * .6)} 6 ${f(W)} ${f(cy)}`);

    // teeth meet for an s and part as the jaw drops
    const toothH = Math.max(0, Math.min(56, 16 + jaw * .2));
    const topY = -hu;
    teethTop.setAttribute('d', `M${f(-ax)} -400H${f(ax)}V${f(topY + toothH * .5)}Q0 ${f(topY + toothH * 1.35)} ${f(-ax)} ${f(topY + toothH * .5)}Z`);
    const lowShow = open < .35;
    const lowY = lowShow ? Math.max(1, hl - toothH) : hl - toothH * .45;
    teethLow.setAttribute('d', `M${f(-ax)} 600H${f(ax)}V${f(lowY + 4)}Q0 ${f(lowY - 6)} ${f(-ax)} ${f(lowY + 4)}Z`);
    let g = '';
    for (const x of [-.47, .24, .52]) g += `M${f(ax * x)} -400V${f(topY + toothH * .9)}`;
    gaps.setAttribute('d', g);
    gap.setAttribute('d', `M${f(-ax * .1)} -400L${f(-ax * .1 - 9)} ${f(topY + toothH * 1.5)}L${f(-ax * .1 + 11)} ${f(topY + toothH * 1.5)}L${f(-ax * .1 + 5)} -400Z`);
    gold.setAttribute('d', `M${f(ax * .24)} -400H${f(ax * .52)}V${f(topY + toothH * .98)}Q${f(ax * .38)} ${f(topY + toothH * 1.14)} ${f(ax * .24)} ${f(topY + toothH * 1.05)}Z`);

    const th = hl * .46;
    stain.setAttribute('d', open > .3 ? `M${f(-ax * .3)} ${f(hl - th * .45)}q14 -13 30 -4t6 17q-17 8 -30 2t-6 -15Z` : '');
    tongue.setAttribute('d', `M${f(-ax * .8)} ${f(hl + 40)}C${f(-ax * .6)} ${f(hl - th * 1.25)} ${f(ax * .6)} ${f(hl - th * 1.25)} ${f(ax * .8)} ${f(hl + 40)}Z`);
    tongue.style.display = open > .12 ? '' : 'none';
    groove.setAttribute('d', open > .3 ? `M0 ${f(hl - th * .72)}Q7 ${f(hl - th * .5)} 2 ${f(hl - th * .28)}` : '');

    shineLow.setAttribute('d', `M${f(-W * .42)} ${f(hl + tl * .56)}Q${f(-W * .2)} ${f(hl + tl * .76)} ${f(W * .02)} ${f(hl + tl * .76)}`);
    shineUp.setAttribute('d', `M${f(-W * .4)} ${f(-hu - tu * .6)}Q${f(-W * .3)} ${f(-hu - tu * .76)} ${f(-W * .18)} ${f(-hu - tu * .74)}`);
    // little arrows say which way the lips will go
    const e = W + 30;
    cues.setAttribute('d', arrows && sides && hiss > 0 && open < .1 ? `M${f(-e)} ${f(cy - 24)}l-22 24 22 24M${f(e)} ${f(cy - 24)}l22 24 -22 24` : '');
    chin.setAttribute('d', fed && open < .1 ? `M-34 ${f(hl + tl + 42)}l34 24 34-24M-34 ${f(hl + tl + 76)}l34 24 34-24` : '');

    // the spoon waits clear of the lips, comes in to the teeth to feed, and goes away again
    const away = Math.max(open * 1.2, gone);
    const restX = sides ? W * .8 + 40 : W * .74 + 34, restY = hl + tl + (sides ? 52 : 78);
    // after the p it goes right off the table to be filled
    const sx = lerp(restX + away * 170 + gone * 900, 74, feed), sy = lerp(restY + away * 130 + gone * 450, hl + 92, feed);
    spoon.setAttribute('transform', `translate(${f(sx)} ${f(sy)}) rotate(${f(52 - feed * 6)}) scale(.86)`);
    broth.setAttribute('transform', `scale(${f(Math.max(.001, level) * 100) / 100})`);

    // one strand of soup, thick at the spoon and thin at the teeth
    if (hiss > .05 && level > .04 && feed > .6) {
      const p = [[sx - 30, sy - 44], [sx - 50, sy - 70], [6, hl + 34], [0, -2]];
      const left = [], right = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, u = 1 - t;
        const at = (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
        const slope = (k) => 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]);
        const len = Math.hypot(slope(0), slope(1)) || 1, nx = -slope(1) / len, ny = slope(0) / len;
        const wave = Math.sin(t * 6 + phase / 14) * 4 * Math.sin(t * Math.PI);
        const half = lerp(21, 6, t) * level ** .25;
        const x = at(0) + nx * wave, y = at(1) + ny * wave;
        left.push(`${f(x + nx * half)} ${f(y + ny * half)}`);
        right.unshift(`${f(x - nx * half)} ${f(y - ny * half)}`);
      }
      stream.setAttribute('d', `M${left.join('L')}L${right.join('L')}Z`);
    } else stream.setAttribute('d', '');

    // afterwards: a lick along the top lip, or a drop that got away
    if (licking > 0 && licking < 1) {
      const x = lerp(-W * .62, W * .62, licking), y = -hu - tu * .3;
      const reach = y * .9 * Math.sin(Math.PI * licking) ** .3, lean = x * .12;
      lick.setAttribute('d', `M${f(x - 56)} 4C${f(x - 50)} ${f(reach * .6)} ${f(x + lean - 40)} ${f(reach)} ${f(x + lean)} ${f(reach)}C${f(x + lean + 40)} ${f(reach)} ${f(x + 50)} ${f(reach * .6)} ${f(x + 56)} 4Q${f(x)} 26 ${f(x - 56)} 4Z`);
      lickLine.setAttribute('d', `M${f(x)} 2Q${f(x + lean * .5)} ${f(reach * .3)} ${f(x + lean)} ${f(reach * .65)}`);
    } else { lick.setAttribute('d', ''); lickLine.setAttribute('d', ''); }
    if (dripping > 0 && dripping < 1) {
      const x = -W * .72, y = hl + tl * .2 + dripping * 190, r = 17;
      drip.setAttribute('d', `M${f(x)} ${f(y - r * 2.4)}Q${f(x + r * 1.3)} ${f(y - r * .2)} ${f(x + r)} ${f(y + r * .3)}A${r} ${r} 0 0 1 ${f(x - r)} ${f(y + r * .3)}Q${f(x - r * 1.3)} ${f(y - r * .2)} ${f(x)} ${f(y - r * 2.4)}Z`);
    } else drip.setAttribute('d', '');
  }

  return { root, draw };
}
