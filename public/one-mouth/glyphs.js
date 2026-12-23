// Letters drawn for this page: a skeleton per letter, written with a broad nib.
// A letter takes its height and spread from the mouth that made it.

const NS = 'http://www.w3.org/2000/svg';
export const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
};

const f = (n) => Math.round(n * 10) / 10;
const K = 0.5523;

function oval(cx, cy, rx, ry) {
  return `M${f(cx + rx)} ${f(cy)}C${f(cx + rx)} ${f(cy + ry * K)} ${f(cx + rx * K)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}` +
    `C${f(cx - rx * K)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ry * K)} ${f(cx - rx)} ${f(cy)}` +
    `C${f(cx - rx)} ${f(cy - ry * K)} ${f(cx - rx * K)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}` +
    `C${f(cx + rx * K)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ry * K)} ${f(cx + rx)} ${f(cy)}Z`;
}

// h: x-height in px. spread: 0 (pursed) .. 1 (grinning). Baseline is y = 0.
export function glyph(ch, h, spread = 0.5) {
  const wide = 0.5 + spread * 0.75;
  let w, d;
  switch (ch) {
    case 's':
      w = h * 0.7;
      d = `M${f(w * .93)} ${f(-h * .84)}C${f(w * .66)} ${f(-h * 1.08)} ${f(w * .02)} ${f(-h * 1.02)} ${f(w * .06)} ${f(-h * .73)}` +
        `C${f(w * .1)} ${f(-h * .46)} ${f(w * .92)} ${f(-h * .56)} ${f(w * .95)} ${f(-h * .27)}` +
        `C${f(w * .98)} ${f(h * .04)} ${f(w * .3)} ${f(h * .08)} ${f(w * .03)} ${f(-h * .16)}`;
      break;
    case 'o':
      w = h * wide;
      d = oval(w / 2, -h / 2, w / 2, h / 2);
      break;
    case 'u':
      w = h * wide * 0.95;
      d = `M0 ${f(-h)}L0 ${f(-h * .42)}C0 ${f(h * .14)} ${f(w)} ${f(h * .14)} ${f(w)} ${f(-h * .46)}M${f(w)} ${f(-h)}L${f(w)} 0`;
      break;
    case 'a':
      w = h * wide;
      d = oval(w * .48, -h / 2, w * .48, h / 2) + `M${f(w)} ${f(-h)}L${f(w)} 0`;
      break;
    case 'i':
      w = h * (0.16 + spread * 0.5);
      d = `M0 ${f(-h * .96)}L${f(w / 2)} ${f(-h)}L${f(w / 2)} 0M0 0L${f(w)} 0M${f(w / 2)} ${f(-h * 1.42)}l0.1 0`;
      break;
    case 'l':
      w = h * 0.36;
      d = `M0 ${f(-h * 1.55)}L0 ${f(-h * .3)}Q0 ${f(h * .04)} ${f(w)} ${f(-h * .06)}`;
      break;
    case 'r':
      w = h * 0.55;
      d = `M0 ${f(-h)}L0 0M0 ${f(-h * .58)}C${f(w * .1)} ${f(-h)} ${f(w * .7)} ${f(-h * 1.1)} ${f(w)} ${f(-h * .84)}`;
      break;
    case 'p':
      w = h * 0.74;
      d = `M0 ${f(-h * .98)}L0 ${f(h * .6)}M0 ${f(-h * .62)}C${f(w * .16)} ${f(-h * 1.1)} ${f(w)} ${f(-h * 1.1)} ${f(w)} ${f(-h * .51)}` +
        `C${f(w)} ${f(h * .07)} ${f(w * .2)} ${f(h * .1)} 0 ${f(-h * .3)}`;
      break;
    default:
      w = h * 0.3;
      d = '';
  }
  return { d, w };
}

// Broad nib held at a slant: the skeleton is repeated along the nib's edge.
export function ink(parent, d, h, color, weight = 1) {
  const g = el('g', { fill: 'none', stroke: color, 'stroke-width': f(h * .15 * weight), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  const nib = h * .13 * weight;
  const steps = Math.max(4, Math.min(12, Math.round(nib / 2.5)));
  for (let k = 0; k <= steps; k++) {
    const t = k / steps - .5;
    el('path', { d, transform: `translate(${f(t * nib * .8)} ${f(-t * nib * .6)})` }, g);
  }
  return g;
}

// Lay out a run of letters {ch, h, spread, dy, rot} on one line, however long they held it.
export function place(letters) {
  const items = [];
  let x = 0, top = 0, bottom = 0, width = 0;
  for (const l of letters) {
    const { d, w } = glyph(l.ch, l.h, l.spread);
    const pad = l.h * .15, y = l.dy || 0;
    const rise = l.ch === 'l' ? 1.55 : l.ch === 'i' ? 1.42 : 1;
    items.push({ l, d, w, x: x + pad, y });
    top = Math.min(top, y - l.h * (rise + .2));
    bottom = Math.max(bottom, y + l.h * (l.ch === 'p' ? .76 : .18));
    width = Math.max(width, x + pad + w + l.h * .17);
    x += w + pad * 2 + l.h * .02;
  }
  return { items, width, top, bottom };
}

// A word too long for its line is squeezed sideways, and only a little shorter.
export function squeeze(width, height, avail) {
  if (width <= avail) return { w: width, h: height };
  return { w: avail, h: height * (avail / width) ** .35 };
}

export function setWord(parent, letters, color) {
  const root = el('g', {}, parent);
  const laid = place(letters);
  for (const { l, d, w, x, y } of laid.items) {
    const g = el('g', { transform: `translate(${f(x)} ${f(y)}) rotate(${l.rot || 0} ${f(w / 2)} ${f(-l.h / 2)})` }, root);
    ink(g, d, l.h, color);
  }
  return laid;
}
