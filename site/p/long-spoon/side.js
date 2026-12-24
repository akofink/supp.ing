// The one moment seen from the side: two spoons too long for whoever holds them.
import { C, INK, clamp, lerp, mix, ease, fill, oval, line, limb, TAU } from './ink.js';
import { poly, portrait, WORDS } from './room.js';

// k: how far the spoons have come, 0 at the pot, 1 in each other's mouths. ate: 0..1 after that.
export function drawSide(c, w, h, k, ate, t, stain) {
  const u = Math.min(w / 540, h / 690), W = w / u / 2, X = Math.min(W - 62, 395), cx = w / 2, ty = h * 0.63;
  const wall = mix('#d9b84a', '#e2d53c', ate);
  c.fillStyle = wall; c.fillRect(0, 0, w, h);
  c.save(); c.translate(cx, ty); c.scale(u, u);
  const top = -ty / u, bot = (h - ty) / u, dot = mix(wall, INK, 0.11);
  for (let r = 0; r * 54 < -top; r++) for (let q = -Math.ceil(W / 62) - 1; q <= W / 62 + 1; q++) { const x = (q + (r % 2 ? 0.5 : 0)) * 62, y = -r * 54 - 30; oval(c, dot, x, y - 9, 6, 9); line(c, dot, 3, [[x, y], [x, y + 17]]); }
  for (let i = -2; i <= 2; i++) if (Math.abs(i * 150) < W - 40) { c.save(); c.translate(i * 150, -300 + (i % 2) * 14); portrait(c, 0, 0, 74, 104, i + 7, { pull: 1 }, { cx: 0 }); c.restore(); }
  c.fillStyle = '#9b2f55'; c.fillRect(-W - 5, 118, W * 2 + 10, bot);
  // chairs all along the far side, still empty
  for (let x = -X + 118; x <= X - 100; x += 74) { for (const s of [-17, 17]) line(c, '#4a1d5a', 8, [[x + s, 100], [x + s, -58]]); for (const y of [-48, -30, -12]) line(c, '#4a1d5a', 7, [[x - 17, y], [x + 17, y]]); }
  const j = ease(k), open = ease((k - 0.45) / 0.4) * (1 - ease(ate * 3)), chew = ate > 0 ? Math.sin(t * 13) * 0.12 * (1 - ate) : 0;
  person(c, -X, 1, open + Math.max(0, chew), ate, you); person(c, X, -1, open + Math.max(0, chew), ate, them, stain);
  // table
  poly(c, '#2b103c', [[-X + 34, 0], [X - 34, 0], [X - 34, 60], [-X + 34, 60]]);
  poly(c, '#3f1a55', [[-X + 22, -7], [X - 22, -7], [X - 22, 6], [-X + 22, 6]]);
  for (let x = -X + 34; x < X - 40; x += 17) poly(c, C.band, [[x, 60], [Math.min(X - 34, x + 17), 60], [x + 8.5, 76]]);
  for (const s of [-1, 1]) line(c, '#2b103c', 13, [[s * (X - 62), 60], [s * (X - 54), 190]]);
  for (const x of [-0.52, 0.52]) { const q = x * X; if (X > 150) { fill(c, C.white, [[q - 5, -8, 1], [q - 5, -52, 1], [q + 5, -50, 1], [q + 5, -8, 1]], 1, 200); fill(c, '#ffb52e', [[q - 6, -58], [q + Math.sin(t * 9) * 1.6, -80, 1], [q + 6, -58], [q, -51]], 1, 201); } }
  fill(c, '#12939a', [[-46, -44, 1], [-42, -16], [-22, -6], [22, -6], [42, -16], [46, -44, 1]], 1.4, 202); for (let i = -2; i <= 2; i++) oval(c, C.gold, i * 16, -25, 3.6); fill(c, C.white, [[-50, -46], [50, -46], [49, -39], [-49, -39]], 1, 203);
  // spoons: each longer than the table, and each going the wrong way
  const load = ate > 0 ? 0 : 1;
  spoon(c, [X - 46, -34], [lerp(26, -X + 44, j), lerp(-62, -71, j) - Math.sin(j * 3.1) * 16], 1, load, false);
  spoon(c, [-X + 46, -34], [lerp(-26, X - 44, j), lerp(-62, -73, j) - Math.sin(j * 3.1) * 24], -1, load, true, X);
  fist(c, X - 46, -34, C.skin, C.suit, X, -1); fist(c, -X + 46, -34, C.ear, '#12939a', -X, 1);
  c.restore();
}
function spoon(c, hand, b, s, load, words, X) {
  const dx = hand[0] - b[0], dy = hand[1] - b[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, back = [hand[0] + ux * 170, hand[1] + uy * 170];
  line(c, C.silverDark, 9, [[b[0], b[1] + 1.5], [back[0], back[1] + 1.5]]); line(c, C.silver, 7.5, [b, back]);
  if (words && d > 120) { const str = WORDS.join('  '), n = str.length; c.save(); c.fillStyle = INK; c.font = '900 9px "Londrina Solid", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const step = Math.min(8.5, (d - 40) / n), a = Math.atan2(-uy, -ux); if (step > 3.6) [...str].forEach((ch, i) => { const q = 22 + i * step; c.save(); c.translate(hand[0] - ux * q, hand[1] - uy * q); c.rotate(a); c.fillText(ch, 0, 0.5); c.restore(); }); c.restore(); }
  c.save(); c.translate(b[0], b[1]); c.scale(s, 1);
  if (load) fill(c, C.soup, [[-27, -3], [-12, -9], [6, -4], [4, 2], [-24, 2]], 1.4, 210);
  fill(c, C.silver, [[8, -4, 1], [-2, 9], [-15, 12], [-27, 6], [-32, -4, 1], [-20, -1], [-8, -1]], 0.8, 211); c.restore();
}
function fist(c, x, y, skin, sleeve, bx, s) {
  limb(c, sleeve, [bx + s * 2, 6], [bx + s * 26, 14], [x - s * 12, y + 12], 40, 27);
  c.save(); c.translate(x, y); c.scale(s, 1); fill(c, C.white, [[-20, 4, 1], [-9, -3, 1], [-3, 17, 1], [-15, 24, 1]], 1, 220); fill(c, skin, [[-12, 4], [-8, -11], [9, -11], [13, 3], [6, 13], [-7, 14]], 1.2, 221); for (const i of [0, 1, 2]) line(c, mix(skin, INK, 0.3), 2, [[-5 + i * 5, -8], [-4 + i * 5, 2]]); c.restore();
}
function person(c, x, s, open, ate, who, stain) { c.save(); c.translate(x, 0); c.scale(s, 1); who(c, open, ate, stain); c.restore(); }
const seat = (c) => { line(c, INK, 11, [[-42, 190], [-46, -74]]); line(c, INK, 11, [[-42, 74], [40, 74]]); line(c, INK, 11, [[34, 74], [34, 190]]); };
// Both face right; the guest is turned round.
function you(c, open, ate) {
  seat(c);
  fill(c, '#12939a', [[-34, 78, 1], [-40, 20], [-26, -26], [4, -36], [30, -14], [36, 30], [34, 78, 1]], 1.6, 230); limb(c, '#0f7f86', [-6, 66], [40, 60], [48, 120], 34, 26); line(c, INK, 20, [[48, 110], [50, 186]]);
  c.save(); c.translate(0, -34); c.rotate(-0.06 + ate * 0.05);
  jaw(c, C.ear, [[-22, -30, 1], [36, -38, 1], [38, -28], [27, -12], [4, -4], [-18, -8]], open);
  fill(c, C.ear, [[-24, -26], [-34, -70], [-10, -106], [22, -98], [35, -76], [36, -66], [49, -58], [47, -49], [37, -47], [37, -38, 1], [-10, -34, 1]], 1.4, 231);
  fill(c, C.mint, [[-20, -8], [-46, -26], [-54, -72], [-32, -114], [2, -124], [32, -106], [34, -88], [14, -90], [2, -72], [-2, -46], [-10, -20]], 1.8, 232);
  fill(c, C.mint, [[-22, -112], [-34, -138], [-14, -128], [-6, -144], [0, -114]], 1.4, 233);
  fill(c, C.ear, [[-14, -64], [-10, -78], [4, -76], [4, -56], [-6, -50]], 1.2, 234); line(c, '#e27b6c', 3, [[-7, -68], [-1, -64], [-6, -58]]);
  eye(c, 23, -73, ate); line(c, C.mintDark, 5, [[14, -90], [23, -95], [31, -90]]);
  if (ate > 0) oval(c, '#ff8d7c', 14, -44, 11 + 3 * Math.sin(ate * 20), 9);
  c.restore();
}
function them(c, open, ate, stain) {
  seat(c);
  fill(c, C.suit, [[-36, 78, 1], [-44, 20], [-30, -30], [2, -42], [34, -18], [40, 30], [36, 78, 1]], 1.6, 240); limb(c, C.suitDark, [-6, 66], [40, 60], [48, 120], 36, 28); line(c, INK, 20, [[48, 110], [50, 186]]);
  fill(c, C.white, [[-8, -46, 1], [26, -40, 1], [42, -12], [38, 16], [22, 20], [6, -10]], 1.4, 241); fill(c, C.white, [[-14, -44, 1], [-44, -58, 1], [-36, -42], [-46, -30, 1], [-16, -34]], 1.2, 242);
  if (stain) oval(c, C.soup, 27, -2, 5, 4);
  c.save(); c.translate(0, -36); c.rotate(-0.04 + ate * 0.05);
  jaw(c, C.skin, [[-30, -34, 1], [36, -40, 1], [40, -28], [32, -6], [6, 4], [-24, -4]], open, true);
  fill(c, C.skin, [[-30, -22], [-42, -64], [-38, -118], [-8, -146], [26, -138], [35, -108], [37, -92], [36, -40, 1], [-10, -34, 1]], 1.6, 243);
  fill(c, C.skinDark, [[-30, -22], [-42, -64], [-38, -118], [-20, -138], [-24, -90], [-16, -50], [-10, -34, 1]], 1.4, 244);
  fill(c, C.skinDark, [[30, -104], [42, -84], [58, -66], [60, -54], [44, -50], [34, -62]], 1.2, 245); fill(c, C.nose, [[46, -76], [60, -66], [64, -54], [54, -46], [43, -51]], 1.2, 246);
  fill(c, C.skin, [[-10, -62], [-22, -88], [-44, -108], [-46, -88], [-32, -62], [-18, -52]], 1.4, 247); fill(c, C.skinInk, [[-18, -66], [-26, -86], [-38, -96], [-36, -84], [-26, -66]], 1, 248);
  eye(c, 20, -95, ate); fill(c, INK, [[6, -114, 1], [16, -122], [34, -117, 1], [18, -113]], 1, 249);
  if (ate > 0) oval(c, C.blush, 14, -58, 13 + 3 * Math.sin(ate * 20 + 1), 10);
  c.save(); c.translate(-6, -132); c.rotate(-0.1);
  fill(c, C.hat, [[-34, 4, 1], [-35, -42], [-24, -56], [-14, -74, 1], [-7, -58], [8, -58], [15, -74, 1], [24, -56], [35, -42], [34, 4, 1]], 1.4, 250); fill(c, C.band, [[-35, 2, 1], [-35, -12, 1], [35, -12, 1], [35, 2, 1]], 1, 251); fill(c, C.hat, [[-62, 6], [-34, -2], [34, -2], [62, 6], [34, 12], [-34, 12]], 1.4, 252); c.restore();
  c.restore();
}
function jaw(c, skin, pts, open, teeth) {
  c.save(); c.translate(-14, -34); c.rotate(clamp(open) * 0.44); c.translate(14, 34); fill(c, INK, [[-8, -38, 1], [36, -46, 1], [35, -26, 1], [0, -24, 1]], 0.6, 260); fill(c, skin, pts, 1.4, 261);
  if (teeth && open > 0.1) for (const i of [0, 1, 2]) poly(c, i === 1 ? C.gold : C.tooth, [[14 + i * 8, -37], [21 + i * 8, -38], [17.5 + i * 8, -46]]);
  c.restore();
  if (open > 0.1) { c.save(); c.translate(-14, -34); c.rotate(clamp(open) * 0.22); c.translate(14, 34); poly(c, INK, [[-6, -36], [33, -42], [30, -28], [0, -28]]); oval(c, C.soup, 14, -31, 14, 5); c.restore(); }
  else line(c, INK, 3.4, [[18, -38], [28, -35], [37, -40]]);
}
function eye(c, x, y, ate) { if (ate > 0.08) line(c, INK, 4.4, [[x - 8, y + 2], [x, y - 9], [x + 8, y + 2]]); else { oval(c, C.white, x, y, 9, 11); oval(c, INK, x + 3.5, y + 2, 4.6, 5.4); oval(c, C.white, x + 2, y, 1.5); } }
