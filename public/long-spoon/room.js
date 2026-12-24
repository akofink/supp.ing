// The room: one table in plain one-point perspective. z is distance down the table from the
// visitor (0) to the guest (D). When the spoon grows, D grows, and everything has to move back.
import { C, INK, cut, clamp, lerp, mix, ease, hash, fill, oval, line, limb, shape, TAU } from './ink.js?v=655d634d';
import { drawGuest, drawHand, roll, yourHat, theirHat } from './guest.js?v=655d634d';

const K = 0.5;
export const HEAD = 0.86;
// how large the guest's end of the table looks, for each length of spoon
const FAR = [0.6, 0.53, 0.43, 0.35, 0.29, 0.243, 0.207, 0.176];
const at = (a, L) => { const i = clamp(Math.floor(L), 0, a.length - 2); return lerp(a[i], a[i + 1], L - i); };
export const depthOf = (L) => (1 / Math.max(0.12, at(FAR, L)) - 1) / K;

export const WORDS = ['HE MUST', 'HAVE A', 'LONG', 'SPOON', 'THAT MUST', 'EAT WITH', 'THE', 'DEVIL'];

export function camera(w, h, L, cap = 90) {
  const D = depthOf(L), s1 = 1 / (1 + K * D), t = clamp(L / 7);
  const U = Math.min(h * 0.00166, w * 0.0037);
  const Y0 = h * 0.905, far = h * (L < 1 ? lerp(0.54, 0.505, clamp(L)) : lerp(0.505, 0.372, ease((L - 1) / 6)));
  const H = (far - Y0 * s1) / (1 - s1);
  const W = Math.min(w * 0.64, U * 262);
  const S = (z) => 1 / (1 + K * Math.max(z, -1.7));
  return { G: Math.min(lerp(0.88, 1.34, ease(t)), (far - cap - 4) / (506 * U * s1)), w, h, U, D, H, Y0, W, L, S, cx: w / 2, y: (z) => H + (Y0 - H) * S(z), x: (x, z) => w / 2 + x * W * S(z), far, s1 };
}

const WALL = ['#e2d53c', '#e0cd3b', '#d6b346', '#c99a56', '#b07a6e', '#8a5f88', '#61528c', '#46498c'];
const colAt = (a, L) => { const i = clamp(Math.floor(L), 0, a.length - 2); return mix(a[i], a[i + 1], L - i); };

export function drawRoom(c, v, st) {
  const { w, h, cx } = v, wall = colAt(WALL, clamp(v.L, 0, 7));
  const side = mix(wall, INK, 0.13), ceil = mix(wall, INK, 0.3), floor = mix('#9b2f55', INK, clamp(v.L / 7) * 0.45);
  const zw = v.D + 0.75, sw = v.S(zw), R = Math.max(2.15, w / v.W * 0.62);
  const xr = (z, k = 1) => R * v.W * v.S(z) * k, yf = (z) => v.H + (v.Y0 + h * 0.5 - v.H) * v.S(z), yc = (z) => v.H - (h * 0.98) * v.S(z);
  c.fillStyle = side; c.fillRect(0, 0, w, h);
  // ceiling and floor
  const near = -1.2;
  poly(c, ceil, [[cx - xr(near), yc(near)], [cx + xr(near), yc(near)], [cx + xr(zw), yc(zw)], [cx - xr(zw), yc(zw)]]);
  poly(c, floor, [[cx - xr(near), yf(near)], [cx + xr(near), yf(near)], [cx + xr(zw), yf(zw)], [cx - xr(zw), yf(zw)]]);
  // floorboards
  const fl = mix(floor, INK, 0.18);
  for (let i = -7; i <= 7; i++) { const a = i / 7.5; line(c, fl, 2, [[cx + a * xr(near), yf(near)], [cx + a * xr(zw), yf(zw)]]); }
  // panels down both walls; a longer table needs more of them
  const pan = mix(side, INK, 0.14);
  for (let i = 0; i < 16; i++) {
    const z0 = i * 0.82 - 0.7, z1 = z0 + 0.5; if (z1 > zw) break;
    for (const s of [-1, 1]) {
      const X0 = cx + s * xr(z0), X1 = cx + s * xr(z1), f = (z, k) => lerp(yc(z), yf(z), k);
      poly(c, pan, [[X0, f(z0, 0.14)], [X1, f(z1, 0.14)], [X1, f(z1, 0.56)], [X0, f(z0, 0.56)]]);
      if (i % 2 === 1) portrait(c, (X0 + X1) / 2, (f(z0, 0.35) + f(z1, 0.35)) / 2, Math.abs(X0 - X1) * 0.62, (f(z0, 0.42) - f(z0, 0.2)), i * 2 + (s > 0 ? 1 : 0), st, v);
    }
  }
  // end wall
  const bx = xr(zw), top = yc(zw), bot = yf(zw);
  c.save();
  poly(c, wall, [[cx - bx, top], [cx + bx, top], [cx + bx, bot], [cx - bx, bot]]); c.clip();
  const g = v.U * sw * 1.9, dot = mix(wall, INK, 0.11);
  for (let r = -1; r < 14; r++) for (let q = -12; q <= 12; q++) {
    const X = cx + (q + (r % 2 ? 0.5 : 0)) * 62 * g, Y = v.far + 60 * g - r * 54 * g; if (X < -40 || X > w + 40 || Y < -40) continue;
    c.beginPath(); c.ellipse(X, Y - 9 * g, 6 * g, 9 * g, 0, 0, TAU); c.fillStyle = dot; c.fill(); line(c, dot, 3 * g, [[X, Y], [X, Y + 17 * g]]);
  }
  // door, right; the visitor's hat on its peg, left
  const u = v.U * sw * 1.12, dx = cx + Math.min(300 * u, bx * 0.74 - 40 * u);
  st.doorX = dx;
  poly(c, mix('#0f7f86', INK, clamp(v.L / 9)), [[dx - 70 * u, bot], [dx - 70 * u, v.far - 300 * u], [dx + 70 * u, v.far - 300 * u], [dx + 70 * u, bot]]);
  if (st.doorOpen > 0) poly(c, INK, [[dx - 60 * u, bot], [dx - 60 * u, v.far - 288 * u], [dx - 60 * u + 120 * u * st.doorOpen, v.far - 288 * u], [dx - 60 * u + 120 * u * st.doorOpen, bot]]);
  else { oval(c, C.gold, dx - 50 * u, v.far - 110 * u, 6 * u); line(c, INK, 2 * u, [[dx - 44 * u, v.far - 280 * u], [dx + 44 * u, v.far - 280 * u], [dx + 44 * u, v.far - 160 * u], [dx - 44 * u, v.far - 160 * u], [dx - 44 * u, v.far - 280 * u]]); }
  const px = cx - Math.min(255 * u, bx * 0.72, w / 2 - 78 * u);
  fill(c, INK, [[px - 46 * u, v.far - 296 * u, 1], [px + 46 * u, v.far - 300 * u, 1], [px + 46 * u, v.far - 284 * u, 1], [px - 46 * u, v.far - 280 * u, 1]], 0.8, 97); for (const k of [-30, 4, 32]) oval(c, C.gold, px + k * u, v.far - 290 * u, 6 * u);
  if (st.hatOnPeg) { c.save(); c.translate(px, v.far - 262 * u); c.rotate(0.12); c.scale(u * 0.72, u * 0.72); c.translate(0, 372); yourHat(c, {}, null); c.restore(); }
  c.restore();
}
function poly(c, col, p) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = col; c.fill(); }

// Relatives, presumably. They look at whoever is moving.
export function portrait(c, x, y, w, h, id, st, v) {
  if (w < 3) return;
  c.save(); c.translate(x, y); c.scale(w / 60, h / 90);
  poly(c, C.gold, [[-32, -46], [32, -46], [32, 46], [-32, 46]]); poly(c, ['#0f7f86', '#9b2f55', '#3b1a55', '#58b79a'][id % 4], [[-26, -39], [26, -39], [26, 39], [-26, 39]]);
  c.beginPath(); c.rect(-26, -39, 52, 78); c.clip();
  oval(c, INK, 0, 44, 25, 22); oval(c, ['#b9c3f2', '#f39ab8', '#8fdcc0', '#ffd9a0'][(id * 3) % 4], 0, 4, 13 + (id % 3) * 2, 20);
  const lx = clamp((v.cx - x) / 200, -1, 1) * 1.6, ly = st.pull > 0.05 ? 1.4 : -0.6;
  for (const s of [-1, 1]) { oval(c, C.white, s * 6, 0, 4.4); oval(c, INK, s * 6 + lx, ly, 2.2); }
  if (id % 3 === 0) poly(c, INK, [[-20, -12], [20, -12], [13, -17], [11, -34], [-11, -34], [-13, -17]]);
  if (id % 3 === 1) line(c, INK, 4, [[-8, 13], [0, 9], [8, 13]]);
  c.restore();
}

let sheet = null;
export function drawShadow(cc, v, f, st) {
  const m = cc.getTransform(); sheet ||= document.createElement('canvas');
  if (sheet.width !== cc.canvas.width || sheet.height !== cc.canvas.height) { sheet.width = cc.canvas.width; sheet.height = cc.canvas.height; }
  const c = sheet.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, sheet.width, sheet.height); c.setTransform(m);
  const u = v.U * v.S(v.D + 0.6) * v.G, k = st.shadow;
  c.save(); c.beginPath(); c.rect(0, 0, v.w, v.far + 80 * u); c.clip();
  c.translate(v.cx + (44 + k * 60) * u, v.far + 10); c.scale(u * (1.13 + k * 0.5), u * (1.13 + k * 0.5));
  drawGuest(c, { ...f, hatY: 0 }, { flat: INK, bib: false, hat: st.under === 'none' ? 'own' : 'off', under: st.under });
  if (k > 0.02) for (const s of [-1, 1]) {   // its hands go up; nobody else's do
    c.save(); c.translate(s * 118, -120 - k * 190); c.rotate(s * (0.25 + k * 0.2)); c.scale(1.5, -1.5 * k);
    for (let i = -2; i <= 2; i++) limb(c, INK, [i * 11, 0], [i * 16, 34], [i * 13 - i * i * 1.5 * Math.sign(i), 66 - Math.abs(i) * 7], 15, 5);
    oval(c, INK, 0, -6, 32, 26); c.restore(); limb(c, INK, [s * 110, -40], [s * 160, -60 - k * 60], [s * 118, -120 - k * 190], 60, 42);
  }
  c.restore();
  cc.save(); cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalAlpha = 0.3 + k * 0.32; cc.drawImage(sheet, 0, 0); cc.restore();
}
// Shadow puppets: a rabbit, a dog, and one that takes no hands at all.
export function drawPuppet(c, v, k, n = 0) {
  const u = v.U * v.S(v.D + 0.6) * k * v.G;
  const ink = mix('#d9cb3a', INK, 0.42);
  c.save(); c.translate(v.cx - 225 * u, v.far - 215 * u); c.scale(u * 1.3, u * 1.3);
  if (n === 0) {
  fill(c, ink, [[-46, 20], [-40, -22], [-10, -36], [34, -20], [48, 8], [20, 26], [30, 80], [-30, 84]], 2, 90);
  limb(c, ink, [-22, -26], [-46, -70], [-34, -112], 24, 12); limb(c, ink, [2, -30], [6, -80], [30, -106], 24, 12);
  oval(c, C.white, 16, -8, 5);
  } else if (n === 1) {
    c.scale(-0.86, 0.86); fill(c, ink, [[-60, 84, 1], [-52, 10], [-34, -28], [-30, -74, 1], [-8, -40], [26, -34], [72, -22], [76, -6, 1], [30, 2, 1], [66, 20, 1], [58, 30], [16, 34], [2, 84, 1]], 2, 90); oval(c, C.white, 6, -16, 5);
  } else {
    fill(c, ink, [[-44, 84, 1], [-50, 10], [-40, -34], [-46, -92, 1], [-20, -56], [20, -56], [46, -92, 1], [40, -34], [50, 10], [44, 84, 1]], 2, 90); for (const e of [-1, 1]) oval(c, C.white, e * 16, -10, 5);
  }
  c.restore();
}

export function drawTable(c, v, st) {
  const { cx } = v, tl = v.x(-1, v.D), tr = v.x(1, v.D), n = -0.55, yb = v.y(n);
  // chairs nobody asked for, one pair for each stretch of table
  const seat = mix('#5a2468', INK, 0.2);
  for (let i = 9; i >= 0; i--) {
    const z = 1.15 + i * 1.0; if (z > v.D - 0.5) continue;
    for (const s of [-1, 1]) {
      const u = v.U * v.S(z), X = v.x(s * 1.2, z), Y = v.y(z);
      const X2 = v.x(s * 1.2, z + 0.42), Y2 = v.y(z + 0.42), u2 = v.U * v.S(z + 0.42), o = s * 16;
      line(c, seat, 15 * u, [[X, Y + 190 * u], [X + o * u, Y - 150 * u]]); line(c, seat, 15 * u2, [[X2, Y2 + 190 * u2], [X2 + o * u2, Y2 - 150 * u2]]);
      for (const k of [-128, -88, -48]) line(c, seat, 12 * u, [[X + o * u * 0.9, Y + k * u], [X2 + o * u2 * 0.9, Y2 + k * u2]]);
      poly(c, mix(seat, INK, 0.3), [[X - s * 6 * u, Y + 60 * u], [X2 - s * 6 * u2, Y2 + 60 * u2], [X2 - s * 90 * u2, Y2 + 60 * u2], [X - s * 90 * u, Y + 60 * u]]);
    }
  }
  const cloth = '#3f1a55', edge = '#2b103c', light = '#5b2a75';
  poly(c, edge, [[tl, v.far], [tr, v.far], [v.x(1, n) + 22 * v.U, yb], [v.x(1, n) + 22 * v.U, yb + 200], [v.x(-1, n) - 22 * v.U, yb + 200], [v.x(-1, n) - 22 * v.U, yb]]);
  poly(c, cloth, [[tl, v.far], [tr, v.far], [v.x(1, n), yb], [v.x(-1, n), yb]]);
  // a hem of cut triangles, and a runner
  poly(c, light, [[v.x(-0.3, v.D), v.far], [v.x(0.3, v.D), v.far], [v.x(0.3, n), yb], [v.x(-0.3, n), yb]]);
  for (let z = n; z < v.D - 0.05; z += 0.24) for (const s of [-1, 1]) {
    const a = v.y(z), b = v.y(Math.min(v.D, z + 0.24)), m = v.y(z + 0.12);
    poly(c, C.band, [[v.x(s, z), a], [v.x(s, Math.min(v.D, z + 0.24)), b], [v.x(s * 0.87, z + 0.12), m]]);
    poly(c, cloth, [[v.x(s * 0.3, z), a], [v.x(s * 0.3, Math.min(v.D, z + 0.24)), b], [v.x(s * 0.24, z + 0.12), m]]);
  }
  for (const d of st.spills) { if (d.z > v.D - 0.15) continue; const q = flatAt(v, d.x, d.z); oval(c, C.soup, q.x, q.y, d.r * q.u, d.r * q.u * q.e); if (d.r > 9) oval(c, C.soup, q.x + d.r * 1.5 * q.u, q.y + d.r * 0.4 * q.u, d.r * 0.3 * q.u); }
}
export function flatAt(v, x, z) { const s = v.S(z); return { x: v.x(x, z), y: v.y(z), s, u: v.U * s, e: 0.5 + 0.14 * s }; }

const shade = (c, q, r, dy = 4) => { c.globalAlpha = 0.35; oval(c, '#1b0826', q.x + 5 * q.u, q.y + dy * q.u, r * q.u, r * q.u * q.e); c.globalAlpha = 1; };

export function drawThing(c, v, name, x, z, o = {}) {
  const q = flatAt(v, x, z), u = q.u, lift = (o.lift || 0) * u;
  if (!o.held) shade(c, q, o.sh || 34);
  c.save(); c.translate(q.x, q.y - lift);
  if (name === 'plate') { oval(c, C.white, 0, 0, 56 * u, 56 * u * q.e); oval(c, '#ddd3ea', 0, 1 * u, 40 * u, 40 * u * q.e); oval(c, C.white, 0, 2 * u, 38 * u, 38 * u * q.e); }
  if (name === 'roll') { c.translate(0, -10 * u); roll(c, u * 1.05, o.done); }
  if (name === 'glass') {
    c.scale(u, u); const full = o.done ? 1 : 0.55, wine = o.done ? C.gold : '#c02a52';
    oval(c, C.silver, 0, 0, 24, 9); line(c, C.silver, 5, [[0, 0], [0, -40]]);
    fill(c, '#d9e4f5', [[-24, -104, 1], [-27, -70], [-14, -42], [0, -37], [14, -42], [27, -70], [24, -104, 1]], 1, 80);
    const t = -42 - 48 * full; fill(c, wine, [[-26, t, 1], [-24, -66], [-12, -46], [0, -42], [12, -46], [24, -66], [26, t, 1]], 1, 81); line(c, C.white, 4, [[-15, -94], [-18, -74], [-14, -62]]);
  }
  if (name === 'napkin') {
    c.scale(u, u);
    if (o.done) { fill(c, C.white, [[-40, -2], [-34, -26], [-6, -28], [30, -54, 1], [34, -18], [24, 4], [-20, 8]], 1.4, 82); limb(c, C.white, [-26, -16], [-62, -48], [-36, -78], 20, 11); limb(c, C.white, [-37, -79], [-28, -92], [-52, -84], 12, 10); fill(c, C.gold, [[-50, -90], [-68, -80, 1], [-50, -78]], 0.8, 83); oval(c, INK, -43, -86, 2.6); line(c, '#d5cbe2', 3, [[-8, -18], [10, -26], [26, -44]]); line(c, '#d5cbe2', 3, [[-6, -6], [14, -12], [30, -26]]); }
    else { fill(c, C.white, [[-40, 14, 1], [-32, -20, 1], [34, -24, 1], [42, 12, 1]], 1.4, 82); line(c, '#d5cbe2', 3, [[-34, -2], [4, -6], [38, -8]]); line(c, C.band, 4, [[-36, 8], [4, 5], [40, 4]]); }
  }
  if (name === 'key') { c.scale(u, u); c.rotate(-0.5); c.beginPath(); c.arc(-26, 0, 13, 0, TAU); c.lineWidth = 8; c.strokeStyle = C.gold; c.stroke(); line(c, C.gold, 8, [[-13, 0], [36, 0]]); line(c, C.gold, 7, [[22, 0], [22, 13]]); line(c, C.gold, 7, [[34, 0], [34, 15]]); }
  if (name === 'salt') { c.scale(u, u); fill(c, C.white, [[-15, 0], [-12, -40], [0, -50], [12, -40], [15, 0], [0, 6]], 1, 85); for (const a of [-4, 4]) oval(c, INK, a, -40, 1.8); fill(c, C.band, [[-14, -8, 1], [14, -8, 1], [14, -16, 1], [-14, -16, 1]], 1, 86); }
  if (name === 'candle') {
    c.scale(u, u); oval(c, C.gold, 0, 0, 26, 11); fill(c, C.white, [[-9, 0, 1], [-9, -96, 1], [9, -92, 1], [9, 0, 1]], 1, 87);
    if (o.lit !== false) { const k = Math.sin((o.t || 0) * 9 + x * 5) * 3 * cut.w; fill(c, '#ffb52e', [[-10, -112], [k, -150, 1], [10, -112], [0, -98]], 1.6, 88); fill(c, C.white, [[-4, -110], [k * 0.4, -126, 1], [4, -110], [0, -102]], 1, 89); }
  }
  if (name === 'parcel') { c.scale(u * 1.15 * (o.k || 1), u * 1.15 * (o.k || 1)); fill(c, C.gold, [[-52, 6, 1], [-50, -58, 1], [50, -62, 1], [54, 4, 1]], 1.4, 91); fill(c, C.band, [[-9, 6, 1], [-8, -60, 1], [10, -61, 1], [11, 5, 1]], 1, 92); limb(c, C.band, [0, -62], [-44, -100], [-34, -66], 8, 14); limb(c, C.band, [0, -62], [46, -102], [34, -68], 8, 14); }
  c.restore();
}

export function drawPot(c, v, z, level, t) {
  const q = flatAt(v, 0, z), u = q.u; shade(c, q, 104, 22);
  c.save(); c.translate(q.x, q.y); c.scale(u, u);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 98, -44, 19, 0, TAU); c.lineWidth = 11; c.strokeStyle = '#0f7f86'; c.stroke(); }
  fill(c, '#12939a', [[-98, -66, 1], [-94, -14], [-58, 24], [0, 34], [58, 24], [94, -14], [98, -66, 1]], 2, 95);
  fill(c, '#0f7f86', [[20, 30], [58, 24], [94, -14], [98, -66, 1], [70, -50], [54, -4]], 2, 96);
  for (let i = -3; i <= 3; i++) oval(c, C.gold, i * 26, -18 + (9 - i * i) * 1.3, 6);
  oval(c, C.white, 0, -66, 101, 38); oval(c, '#0a4d55', 0, -65, 91, 32);
  c.beginPath(); c.ellipse(0, -65, 91, 32, 0, 0, TAU); c.clip();
  if (level > 0.01) { const y = -65 + (1 - level) * 40; oval(c, C.soup, 0, y, 91 - (1 - level) * 22, 32 - (1 - level) * 8); oval(c, C.soupLight, -30, y - 6, 26, 6, -0.1); const b = Math.sin(t * 1.7); oval(c, C.white, 34 + b * 3, y + 6, 13, 6); }
  c.restore();
}
export function drawSteam(c, v, z, t, a) {
  const tall = v.L < 1.5 ? 4 : 9;
  if (a <= 0) return; const q = flatAt(v, 0, z), u = q.u; c.save(); c.translate(q.x, q.y - 100 * u); c.scale(u, u); c.globalAlpha = 0.55 * a;
  for (const i of [-1, 0, 1]) { const p = t * 1.4 + i * 2; c.beginPath(); for (let k = 0; k <= tall; k++) { const y = -k * 8, x = i * 34 + Math.sin(p + k * 0.55) * (4 + k * 0.6); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = C.white; c.stroke(); }
  c.restore(); c.globalAlpha = 1;
}

// ---------- spoons ----------
const letters = (n) => WORDS.slice(0, n).map((w) => w.length + 3.5);
// The visitor's spoon: from its bowl (b) back through the fist (hand), and on past the shoulder.
export function spoonPoint(b, hand, z) { const k = (b.z - z) / Math.max(0.05, b.z - hand.z); return b.x + (hand.x - b.x) * k; }
export function drawSpoon(c, v, b, hand, len, L, knops, load, o = {}) {
  const segs = clamp(Math.floor(L + 1e-3) + 1, 1, 8), frac = L + 1 - segs, end = Math.max(b.z - len, -1.45);
  const P = (d) => { const z = b.z - d, s = v.S(z), lift = (b.lift || 0) * clamp(1 - d / Math.max(0.2, b.z - hand.z)); return { x: v.x(spoonPoint(b, hand, z), z), y: v.y(z) - lift * v.U * v.S(b.z), s }; };
  const hw = (s) => Math.max(2.2, 11.5 * v.U * s);
  // the handle, tapering away
  const A = [], B = [], N = 46, tot = b.z - end;
  for (let i = 0; i <= N; i++) { const d = tot * Math.pow(i / N, 1), p = P(d), q = P(d + 0.02), a = Math.atan2(q.y - p.y, q.x - p.x), w = hw(p.s); A.push([p.x - Math.sin(a) * w, p.y + Math.cos(a) * w]); B.unshift([p.x + Math.sin(a) * w, p.y - Math.cos(a) * w]); }
  if (!o.noShade) { c.save(); c.globalAlpha = 0.3; c.translate(7 * v.U, 9 * v.U); poly(c, '#1b0826', [...A, ...B]); c.restore(); }
  poly(c, C.silver, [...A, ...B]);
  poly(c, C.silverDark, [...A, ...A.map((p, i) => { const q = B[B.length - 1 - i]; return [lerp(p[0], q[0], 0.2), lerp(p[1], q[1], 0.2)]; }).reverse()]);
  // the engraving: a word for every notch
  const w = letters(segs); if (frac > 0.02 && segs < 8) w.push((WORDS[segs].length + 3.5) * frac);
  const sum = w.reduce((a, n) => a + n, 0) + 1.2, per = Math.min(L < 1.6 ? 0.075 : 1, (len - 0.4) / sum); let d = 1.4 * per;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  w.forEach((n, i) => {
    const kd = d - 0.2 * per;
    if (kd < tot && i > 0) { const p = P(kd); knop(c, p.x, p.y, Math.max(0.16, v.U * p.s * 0.92) * (i === segs - 1 && o.fresh ? 1 + Math.sin(o.fresh * Math.PI) * 1.3 : 1), knops[i - 1]); }
    [...WORDS[i]].forEach((ch, j) => {
      const e = d + (j + 1.9) * per; if (e > tot || j > n - 1.5) return;
      const p = P(e), q = P(e + per), a = Math.atan2(q.y - p.y, q.x - p.x), step = Math.hypot(q.x - p.x, q.y - p.y), fs = hw(p.s) * 1.72; if (fs < 5) return;
      c.save(); c.translate(p.x, p.y); c.rotate(a); c.scale(clamp(step / (fs * 0.5), 0.3, 1.9), 1); c.font = `900 ${fs}px "Londrina Solid", sans-serif`; c.fillStyle = o.fresh > 0.05 && i === segs - 1 ? C.band : INK; c.fillText(ch, 0, fs * 0.04); c.restore();
    });
    d += n * per;
  });
  const p0 = P(0), p1 = P(0.03);
  bowl(c, p0.x, p0.y, Math.atan2(p1.y - p0.y, p1.x - p0.x), v.U * p0.s * (o.big || 1), load, o.t || 0);
  return P;
}
export function bowl(c, x, y, a, u, load, t = 0) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(u, u);
  fill(c, C.silver, [[22, -10], [8, -26], [-24, -36], [-60, -28], [-76, 0], [-60, 28], [-24, 36], [8, 26], [22, 10]], 1.2, 100);
  fill(c, C.silverDark, [[8, -14], [-22, -26], [-54, -20], [-66, 0], [-54, 20], [-22, 26], [8, 14]], 1.2, 101);
  if (load > 0.02) { c.save(); c.translate(-28, 0); c.scale(lerp(0.3, 1, load), lerp(0.3, 1, load)); const m = Math.sin(t * 8) * 2 * cut.w; fill(c, C.soup, [[36, -8], [8, -25 - m], [-24, -20], [-37, 0], [-24, 20], [8, 25 + m], [36, 8]], 1.6, 102); oval(c, C.soupLight, -10, -9, 12, 5, 0.2); c.restore(); }
  c.restore();
}
// A knop for each doubt, cast in silver.
export function knop(c, x, y, k, kind = 'bud') {
  c.save(); c.translate(x, y); c.scale(k, k); oval(c, C.silverDark, 2, 3, 24, 21); oval(c, C.silver, 0, 0, 23, 20);
  const I = INK, W = 4;
  if (kind === 'roll') { fill(c, I, [[-14, 5], [-9, -8], [9, -8], [14, 5], [0, 8]], 0.6, 110); line(c, C.silver, 2.4, [[-4, -5], [-2, 4]]); line(c, C.silver, 2.4, [[4, -5], [6, 4]]); }
  else if (kind === 'eye') { fill(c, I, [[-15, 0, 1], [0, -10], [15, 0, 1], [0, 10]], 0.6, 111); oval(c, C.silver, 0, 0, 5); }
  else if (kind === 'glass') { fill(c, I, [[-9, -13, 1], [9, -13, 1], [5, 0], [-5, 0]], 0.6, 112); line(c, I, W, [[0, 0], [0, 11]]); line(c, I, W, [[-7, 12], [7, 12]]); }
  else if (kind === 'napkin') fill(c, I, [[-13, 9, 1], [0, -13, 1], [13, 9, 1]], 0.6, 113);
  else if (kind === 'shadow') { for (const i of [-1, 0, 1]) line(c, I, W, [[i * 7, 10], [i * 10, -10]]); line(c, I, W + 2, [[-8, 10], [8, 10]]); }
  else if (kind === 'key') { c.beginPath(); c.arc(-7, 0, 5.5, 0, TAU); c.lineWidth = W; c.strokeStyle = I; c.stroke(); line(c, I, W, [[-1, 0], [14, 0]]); line(c, I, W, [[11, 0], [11, 7]]); }
  else if (kind === 'lips') { fill(c, I, [[-14, 0, 1], [-5, -7], [0, -4], [5, -7], [14, 0, 1], [0, 9]], 0.6, 114); }
  else oval(c, I, 0, 0, 6, 9);
  c.restore();
}

// ---------- the visitor, from behind ----------
export function drawYou(c, v, st) {
  const coat = st.part === 'coat', u = v.U * (coat ? 1 : HEAD), x = v.cx, y = v.h * (coat ? 0.955 : 0.963) + st.gulp * 10 * u - st.lean * 40 * u, e = st.ears;
  c.save(); c.translate(x, y); c.scale(u, u);
  if (st.part === 'coat') { fill(c, '#12939a', [[-172, 140, 1], [-150, 46], [-60, 14], [60, 14], [150, 46], [172, 140, 1], ...(st.long ? [[172, 500, 1], [-172, 500, 1]] : [])], 2, 120); fill(c, '#0f7f86', [[-46, 20, 1], [0, 34], [46, 20, 1], [40, st.long ? 500 : 140, 1], [-40, st.long ? 500 : 140, 1]], 1.6, 121); }
  else {
    for (const s of [-1, 1]) { c.save(); c.translate(s * 62, -14); c.rotate(s * (-e * 0.5)); fill(c, C.ear, [[s * -8, 18], [s * -6, -18], [s * 16, -28], [s * 26, -8], [s * 12, 18]], 1.4, 123 + s); line(c, '#e27b6c', 3.5, [[s * 6, -14], [s * 15, -8], [s * 8, 6]]); c.restore(); }
    if (st.chew > 0.02) for (const s of [-1, 1]) oval(c, C.ear, s * 58, 17, 17 + st.chew * (7 + 5 * Math.sin((st.t || 0) * 15 + s)), 17);
    fill(c, C.ear, [[-34, 60, 1], [-32, 20], [32, 20], [34, 60, 1]], 1.4, 126);
    fill(c, C.mint, [[0, -84], [-44, -72], [-68, -30], [-60, 16], [-34, 44], [-14, 34], [0, 48], [16, 34], [36, 44], [60, 16], [68, -30], [44, -72]], 2.2, 127);
    for (const [a, b, d] of [[-22, -40, -34], [4, -52, 2], [28, -38, 38]]) line(c, C.mintDark, 5, [[a * 0.4, -60], [a, b + 20], [d, 12]]);
    if (!st.hatOn) fill(c, C.mint, [[-8, -76], [-14, -104], [6, -94], [20, -108], [14, -78]], 1.6, 128);
    if (st.hatOn) { c.save(); c.translate(0, 268); theirHat(c, { hatDroop: 0 }, null); c.restore(); }
  }
  c.restore();
}
export function drawFist(c, v, hand, st) {
  const X = v.x(hand.x, hand.z), Y = v.y(hand.z) - 6 * v.U, u = v.U;
  limb(c, '#12939a', [v.cx + 118 * u, v.h + 40 * u], [v.cx + 200 * u, v.h - 10 * u], [X + 34 * u, Y + 26 * u], 74 * u, 52 * u);
  c.save(); c.translate(X, Y); c.scale(u, u); c.rotate(-0.35);
  fill(c, C.white, [[14, 8, 1], [32, -6, 1], [52, 26, 1], [30, 42, 1]], 1.2, 130);
  fill(c, C.ear, [[-24, 6], [-18, -20], [10, -26], [28, -8], [26, 18], [2, 28]], 1.6, 131);
  for (const i of [0, 1, 2]) line(c, '#e27b6c', 3, [[-17 + i * 9, -8 + i * -3], [-12 + i * 9, 2 - i * 2], [-13 + i * 9, 12]]);
  c.restore();
}

// ---------- the guest's arms ----------
// hand: {x, z} on the table, or null for resting at the edge.
export function drawArm(c, v, side, hand, o = {}) {
  const gu = v.U * v.s1 * v.G, sh = [v.cx + side * 128 * gu + (o.dx || 0) * gu, v.far - 62 * gu];
  const q = hand.sx !== undefined ? { x: hand.sx, y: hand.sy, u: hand.su } : flatAt(v, hand.x, hand.z), lift = (hand.lift || 0) * q.u;
  const wr = [q.x, q.y - 40 * q.u - lift], far = Math.hypot(wr[0] - sh[0], wr[1] - sh[1]);
  const m = [lerp(sh[0], wr[0], 0.4) + side * Math.min(far * 0.3, 90 * v.U), lerp(sh[1], wr[1], 0.42) - far * 0.06];
  limb(c, C.suit, sh, m, wr, 58 * gu, 46 * q.u);
  const n = Math.round(clamp(far / (30 * v.U) - 1.4, 0, 9));
  for (let i = 1; i <= n; i++) { const t = i / (n + 1), e = 1 - t, X = e * e * sh[0] + 2 * e * t * m[0] + t * t * wr[0], Y = e * e * sh[1] + 2 * e * t * m[1] + t * t * wr[1]; let dx = 2 * e * (m[0] - sh[0]) + 2 * t * (wr[0] - m[0]), dy = 2 * e * (m[1] - sh[1]) + 2 * t * (wr[1] - m[1]); const k = Math.hypot(dx, dy) || 1, r = lerp(58 * gu, 46 * q.u, t) * 0.5; dx /= k; dy /= k; line(c, C.suitDark, r * 0.24, [[X - dy * r * 0.86, Y + dx * r * 0.86], [X + dx * r * 0.5, Y + dy * r * 0.5], [X + dy * r * 0.86, Y - dx * r * 0.86]]); }
  c.save(); c.translate(q.x, q.y - 8 * q.u - lift); drawHand(c, q.u * 0.92, { pose: hand.pose || 0, walk: hand.walk ?? null, flip: side }); c.restore();
}
export { poly };
