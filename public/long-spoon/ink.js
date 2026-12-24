// Cut shapes with a hand-made edge. A shape is a list of points; the edge runs smoothly
// through them, and a third value of 1 marks a corner. Every few frames the edge is cut again.
export const cut = { seed: 0, w: 1 };
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return `#${p.map((v, i) => Math.round(lerp(v, q[i], clamp(k))).toString(16).padStart(2, '0')).join('')}`; };

export function shape(c, pts, w = 1.6, id = 0) {
  const n = pts.length, a = w * cut.w;
  const p = pts.map(([x, y, k], i) => [x + (hash(cut.seed * 17 + id * 7 + i * 3.1) - 0.5) * a, y + (hash(cut.seed * 23 + id * 5 + i * 4.7) - 0.5) * a, k]);
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const t = 1 / 6;
    const c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    c.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
  }
  c.closePath();
}
export function fill(c, col, pts, w, id) { shape(c, pts, w, id); c.fillStyle = col; c.fill(); }
export function oval(c, col, x, y, rx, ry = rx, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); c.fillStyle = col; c.fill(); }
export function line(c, col, w, pts, cap = 'round') {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (const q of pts.slice(1)) c.lineTo(q[0], q[1]);
  c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
}
// A limb that changes width along its length: a, b and the bend between them.
export function limb(c, col, a, m, b, wa, wb) {
  const L = [], R = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
    let dx = 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]), dy = 2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]);
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = lerp(wa, wb, t) / 2;
    L.push([x - dy * w, y + dx * w]); R.unshift([x + dy * w, y - dx * w]);
  }
  c.beginPath(); [...L, ...R].forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
  c.fillStyle = col; c.fill();
}
export const INK = '#26102f';
export const C = { skin: '#b9c3f2', skinDark: '#8e97dc', skinInk: '#5b5fb8', nose: '#ee4a5a', blush: '#f39ab8', suit: '#f0552f', suitDark: '#b92f2a', hat: '#3b1a55', band: '#e5305f', white: '#fbf6ee', tooth: '#fff7df', gold: '#f3b51d', soup: '#ff3f7d', soupLight: '#ff86ac', silver: '#e9edf0', silverDark: '#a9b0c6', crust: '#d98a2b', crumb: '#ffe2a0', mint: '#8fdcc0', mintDark: '#58b79a', ear: '#ffb39c' };
