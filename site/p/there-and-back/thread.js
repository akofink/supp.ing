// Wool on linen. Every shape in the piece is made of these four stitches:
// stem (a twisted line), satin (short stitches across a stroke), laid work
// (long threads held down by couching) and running stitch.

let seed = 7;
export const reseed = (n) => { seed = n >>> 0 || 1; };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const jig = (n) => (rnd() - 0.5) * 2 * n;

export const WOOL = {
  ink: [38, 44, 62], blue: [44, 84, 110], teal: [58, 116, 116], sage: [134, 152, 100],
  red: [172, 66, 44], gold: [208, 154, 58], buff: [222, 194, 138], bone: [240, 228, 198],
  deep: [26, 56, 78], brown: [98, 62, 44], rose: [206, 126, 100],
};
export const tint = (c, l = 0, a = 1) => {
  const f = (v) => Math.max(0, Math.min(255, Math.round(l < 0 ? v * (1 + l) : v + (255 - v) * l)));
  return a === 1 ? `rgb(${f(c[0])},${f(c[1])},${f(c[2])})` : `rgba(${f(c[0])},${f(c[1])},${f(c[2])},${a})`;
};

// "M0,0L10,10Q..C..Z" to a list of polylines with points about `step` apart.
const cache = new Map();
export function path(d, step = 2) {
  const key = step + d;
  if (cache.has(key)) return cache.get(key);
  const out = [];
  let cur, x = 0, y = 0, sx = 0, sy = 0;
  const put = (nx, ny) => { cur.push([nx, ny]); x = nx; y = ny; };
  const curve = (f, len) => { const n = Math.max(2, Math.ceil(len / step)); for (let i = 1; i <= n; i++) put(...f(i / n)); };
  for (const [, op, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = (rest.match(/-?[\d.]+/g) || []).map(Number);
    if (op === 'M') { cur = [[v[0], v[1]]]; out.push(cur); [x, y] = v; [sx, sy] = v; }
    const x0 = x, y0 = y;
    if (op === 'L') for (let i = 0; i < v.length; i += 2) { const a = x, b = y, p = v[i], q = v[i + 1]; curve((t) => [a + (p - a) * t, b + (q - b) * t], Math.hypot(p - a, q - b)); }
    if (op === 'Z') { curve((t) => [x0 + (sx - x0) * t, y0 + (sy - y0) * t], Math.hypot(sx - x0, sy - y0)); cur.closed = true; }
    if (op === 'Q') { const [a, b, p, q] = v; curve((t) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * a + t * t * p, u * u * y0 + 2 * u * t * b + t * t * q]; }, Math.hypot(a - x0, b - y0) + Math.hypot(p - a, q - b)); }
    if (op === 'C') for (let i = 0; i < v.length; i += 6) { const X = x, Y = y, [a, b, m, n, p, q] = v.slice(i, i + 6); curve((t) => { const u = 1 - t; return [u * u * u * X + 3 * u * u * t * a + 3 * u * t * t * m + t * t * t * p, u * u * u * Y + 3 * u * u * t * b + 3 * u * t * t * n + t * t * t * q]; }, Math.hypot(a - X, b - Y) + Math.hypot(m - a, n - b) + Math.hypot(p - m, q - n)); }
  }
  cache.set(key, out);
  return out;
}
export const lineLength = (p) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };

// Walk a polyline, calling f(x, y, tx, ty, s) every `gap`.
function walk(pts, gap, f, upto = Infinity) {
  let s = 0, next = gap / 2;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    const tx = (bx - ax) / l, ty = (by - ay) / l;
    while (next <= s + l) {
      if (next > upto) return;
      const k = next - s;
      f(ax + tx * k, ay + ty * k, tx, ty, next);
      next += gap;
    }
    s += l;
  }
}

const seg = (c, a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };

// Stem stitch: overlapping slanted stitches, so the line looks like a rope.
export function stem(c, d, wool, w = 3.4, upto) {
  c.lineCap = 'round';
  for (const p of typeof d === 'string' ? path(d) : d) {
    c.strokeStyle = tint(wool, -0.42); c.lineWidth = w * 1.12; c.lineJoin = 'round';
    if (upto === undefined) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    const len = w * 1.55, k = w * 0.26;
    walk(p, w * 1.12, (x, y, tx, ty) => {
      c.strokeStyle = tint(wool, jig(0.1)); c.lineWidth = w * 0.66;
      seg(c, x - tx * len / 2 - ty * k, y - ty * len / 2 + tx * k, x + tx * len / 2 + ty * k, y + ty * len / 2 - tx * k);
      c.strokeStyle = tint(wool, 0.3, 0.55); c.lineWidth = w * 0.18;
      seg(c, x - tx * len / 3 - ty * k * 0.2, y - ty * len / 3 + tx * k * 0.2, x + tx * len / 3 + ty * k * 1.5, y + ty * len / 3 - tx * k * 1.5);
    }, upto);
  }
}

// Satin stitch across a stroke of width w. `upto` draws only the first stitches.
export function satin(c, d, wool, w, upto) {
  c.lineCap = 'round';
  let left = upto ?? Infinity, tip = null;
  for (const p of path(d, 1.5)) {
    if (left <= 0) return tip;
    const L = lineLength(p);
    walk(p, 1.75, (x, y, tx, ty) => {
      tip = [x, y];
      const a = w / 2 + jig(0.7), nx = -ty, ny = tx, k = 0.24, ux = nx + tx * k, uy = ny + ty * k;
      c.strokeStyle = tint(wool, -0.34 + jig(0.06)); c.lineWidth = 2.3;
      seg(c, x - ux * a, y - uy * a, x + ux * a, y + uy * a);
      c.strokeStyle = tint(wool, jig(0.09)); c.lineWidth = 1.5;
      seg(c, x - ux * a * 0.86, y - uy * a * 0.86, x + ux * a * 0.86, y + uy * a * 0.86);
      const hi = ny > 0 ? -1 : 1;
      c.strokeStyle = tint(wool, 0.3, 0.5); c.lineWidth = 0.7;
      seg(c, x + ux * a * 0.15 * hi, y + uy * a * 0.15 * hi, x + ux * a * 0.7 * hi, y + uy * a * 0.7 * hi);
    }, left);
    left -= L;
  }
  return tip;
}

// Laid work: long threads at an angle, tied down by couching, inside an outline.
export function laid(c, d, wool, { angle = 0, gap = 2.3, couch = 13, edge = WOOL.ink, w = 3, tie = -0.34 } = {}) {
  const ps = path(d);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  c.save(); c.beginPath();
  for (const p of ps) { p.forEach(([x, y], i) => { i ? c.lineTo(x, y) : c.moveTo(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); c.closePath(); }
  c.clip('evenodd');
  c.fillStyle = tint(wool, -0.2); c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4;
  c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate(angle); c.lineCap = 'butt';
  for (let y = -R; y < R; y += gap) {
    const l = jig(0.1);
    c.strokeStyle = tint(wool, l); c.lineWidth = gap * 0.86; seg(c, -R, y + jig(0.2), R, y + jig(0.2));
    c.strokeStyle = tint(wool, l + 0.22, 0.5); c.lineWidth = gap * 0.24; seg(c, -R, y - gap * 0.16, R, y - gap * 0.16);
  }
  if (couch) for (let x = -R + (couch * rnd()); x < R; x += couch) {
    c.strokeStyle = 'rgba(20,18,20,.2)'; c.lineWidth = 2.4; seg(c, x + 1, -R, x + 1 + jig(1), R);
    c.strokeStyle = tint(wool, tie); c.lineWidth = 1.5; seg(c, x, -R, x + jig(1), R);
    c.strokeStyle = tint(wool, 0.24); c.lineWidth = 1.2;
    for (let y = -R + rnd() * 9; y < R; y += 9) seg(c, x - 1.7, y, x + 1.7, y + 0.6);
  }
  c.restore();
  if (edge) stem(c, ps, edge, w);
}

export function running(c, d, wool, w = 3, on = 9, off = 6) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const p of typeof d === 'string' ? path(d) : d) {
    const go = () => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    c.setLineDash([on - w, off + w]);
    c.strokeStyle = 'rgba(40,28,18,.28)'; c.lineWidth = w * 1.1; c.save(); c.translate(0.6, 1.2); go(); c.restore();
    c.strokeStyle = tint(wool, -0.1); c.lineWidth = w; go();
    c.strokeStyle = tint(wool, 0.28, 0.6); c.lineWidth = w * 0.3; go();
  }
  c.restore();
}

// An offscreen picture with its own origin, drawn at the density of the screen.
export function sprite(w, h, ox, oy, k, draw, lift = true) {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.ceil(w * k)); el.height = Math.max(1, Math.ceil(h * k));
  const c = el.getContext('2d');
  c.setTransform(k, 0, 0, k, ox * k, oy * k);
  draw(c);
  let out = el;
  if (lift) { // wool stands proud of the cloth
    out = document.createElement('canvas'); out.width = el.width; out.height = el.height;
    const o = out.getContext('2d');
    o.shadowColor = 'rgba(48,30,16,.55)'; o.shadowBlur = 2.4 * k; o.shadowOffsetX = 0.9 * k; o.shadowOffsetY = 1.7 * k;
    o.drawImage(el, 0, 0);
    el.width = 0;
  }
  return { el: out, w, h, ox, oy, at(g, x, y, sx = 1, sy = 1, rot = 0) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(out, -ox, -oy, w, h); g.restore(); } };
}

// A square of linen: warp and weft, a little uneven, with the odd slub.
export function linen(size, k, base = [205, 186, 146]) {
  reseed(41);
  const el = document.createElement('canvas'); el.width = el.height = Math.round(size * k);
  const c = el.getContext('2d'), n = el.width, t = Math.max(2, Math.round(1.7 * k));
  c.fillStyle = tint(base, -0.05); c.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += t) {
    c.fillStyle = tint(base, 0.1 + jig(0.12), 0.55); c.fillRect(i, 0, t * 0.62, n);
    c.fillStyle = tint(base, -0.13 + jig(0.06), 0.4); c.fillRect(i + t * 0.62, 0, t * 0.38, n);
  }
  for (let i = 0; i < n; i += t) {
    c.fillStyle = tint(base, 0.14 + jig(0.14), 0.5); c.fillRect(0, i, n, t * 0.6);
    c.fillStyle = tint(base, -0.24 + jig(0.06), 0.42); c.fillRect(0, i + t * 0.6, n, t * 0.4);
  }
  for (let y = 0; y < n; y += t) for (let x = (y / t) % 2 ? t : 0; x < n; x += t * 2) { c.fillStyle = `rgba(74,50,22,${0.05 + rnd() * 0.07})`; c.fillRect(x, y, t, t); }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * n, y = Math.floor(rnd() * n / t) * t, l = (8 + rnd() * 34) * k;
    c.fillStyle = tint(base, rnd() < 0.5 ? 0.35 : -0.25, 0.3); c.fillRect(x, y, l, t * 0.8); if (x + l > n) c.fillRect(x - n, y, l, t * 0.8);
  }
  return el;
}
