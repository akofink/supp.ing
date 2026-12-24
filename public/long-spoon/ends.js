// The doorstep, the keepsake and the row of pegs.
import { C, INK, cut, clamp, lerp, mix, ease, fill, oval, line, limb, TAU } from './ink.js?v=7db34a9c';
import { drawGuest, face, drawHand, roll } from './guest.js?v=7db34a9c';
import { drawYou, bowl, knop, WORDS, poly, HEAD } from './room.js?v=7db34a9c';

export function drawStep(c, w, h, g, still) {
  const t = g.et, free = g.free, u = Math.min(w / 390, free / 500), cx = w / 2, gy = free - 132 * u, wall = '#0f6f78', X = (x) => cx + x * u, Y = (y) => gy + y * u;
  c.fillStyle = wall; c.fillRect(0, 0, w, h);
  const br = mix(wall, INK, 0.16);
  for (let r = 0; r * 26 * u < gy; r++) for (let q = -1; q * 78 * u < w + 80; q++) if ((r * 7 + q * 3) % 4 === 0) { c.fillStyle = br; c.fillRect(q * 78 * u + (r % 2) * 39 * u, r * 26 * u, 72 * u, 20 * u); }
  poly(c, '#3b1a55', [[0, Y(0)], [w, Y(0)], [w, h], [0, h]]);
  // light from the window, lying on the path
  poly(c, '#6a3a78', [[X(-150), Y(0)], [X(44), Y(0)], [X(100), h], [X(-260), h]]);
  // the door, shut
  poly(c, INK, [[X(82), Y(0)], [X(82), Y(-262)], [X(188), Y(-262)], [X(188), Y(0)]]); poly(c, C.band, [[X(90), Y(0)], [X(90), Y(-254)], [X(180), Y(-254)], [X(180), Y(0)]]);
  for (const [a, b] of [[-236, -140], [-122, -24]]) poly(c, '#b81f49', [[X(104), Y(a)], [X(166), Y(a)], [X(166), Y(b)], [X(104), Y(b)]]);
  oval(c, C.gold, X(102), Y(-130), 6 * u); for (const i of [2, 1, 0]) poly(c, ['#8f3f86', '#74327a', '#5b2a6c'][i], [[X(70 - i * 26), Y(i * 15)], [X(200 + i * 16), Y(i * 15)], [X(200 + i * 16), Y(i * 15 + 18)], [X(70 - i * 26), Y(i * 15 + 18)]]);
  // the window, and who is in it
  c.save(); poly(c, C.white, [[X(-164), Y(-60)], [X(-164), Y(-344)], [X(50), Y(-344)], [X(50), Y(-60)]]);
  c.beginPath(); c.rect(X(-152), Y(-332), 190 * u, 260 * u); c.fillStyle = '#ffe14a'; c.fill(); c.clip();
  for (let i = 0; i < 24; i++) oval(c, '#eec72f', X(-140 + (i % 6) * 36), Y(-316 + Math.floor(i / 6) * 58), 5 * u, 8 * u);
  c.save(); c.translate(X(-62), Y(-66)); c.scale(u * 0.6, u * 0.6);
  const f = { ...face(t > 1.2 ? 'joy' : 'polite') }; f.tilt += still ? 0 : Math.sin(t * 4) * 0.03;
  drawGuest(c, f, { hat: 'yours', breath: still ? 0 : Math.sin(t * 2), noChair: true, stain: g.stain });
  const a = still ? -0.2 : Math.sin(t * 7) * 0.35;
  limb(c, C.suit, [118, -60], [190, -70], [138, -170], 62, 46); c.save(); c.translate(138, -196); c.rotate(a * 0.6); c.scale(1.05, -1.05); drawHand(c, 1, { pose: 0, flip: -1 }); c.restore();
  c.save(); c.translate(-126, -36); c.rotate(-1.2); c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.lineWidth = 9; c.strokeStyle = C.gold; c.stroke(); line(c, C.gold, 9, [[15, 0], [62, 0]]); line(c, C.gold, 8, [[48, 0], [48, 14]]); line(c, C.gold, 8, [[60, 0], [60, 16]]); c.restore();
  limb(c, C.suit, [-130, 20], [-150, 0], [-132, -10], 60, 46);
  c.restore();
  line(c, C.white, 7 * u, [[X(-57), Y(-344)], [X(-57), Y(-60)]], 'butt'); c.restore();
  poly(c, C.white, [[X(-176), Y(-60)], [X(62), Y(-60)], [X(56), Y(-44)], [X(-170), Y(-44)]]);
  // you, in their hat; your hair has found the holes
  const v = { U: u * 0.98, cx: X(60), h: Y(112) / 0.955 }, st = { ears: -0.3 + (still ? 0 : 0.2 * Math.sin(t)), gulp: 0, lean: 0, hatOn: true, long: true };
  drawYou(c, v, { ...st, part: 'coat' });
  const hx = X(166), hy = Y(84);
  limb(c, '#12939a', [X(170), Y(200)], [X(196), Y(156)], [hx + 4 * u, hy + 26 * u], 66 * u, 48 * u);
  line(c, C.silver, 9 * u, [[hx, hy + 14 * u], [hx, hy - 40 * u]]); bowl(c, hx, hy - 48 * u, Math.PI / 2, u * 0.5, 0);
  oval(c, C.ear, hx, hy, 24 * u, 21 * u); for (const i of [-1, 0, 1]) line(c, '#e27b6c', 3 * u, [[hx - 14 * u, hy + i * 9 * u], [hx + 4 * u, hy + i * 9 * u]]);
  drawYou(c, v, st);
  const k = ease((t - 0.9) / 0.4);
  if (k > 0) { c.save(); c.translate(v.cx + 3 * v.U, v.h * 0.963); c.scale(v.U * HEAD, v.U * HEAD); for (const s of [-1, 1]) { c.save(); c.translate(s * 32, -186); c.scale(s, k); fill(c, C.mint, [[-9, 8, 1], [-12, -20], [-4, -48, 1], [4, -24], [16, -40, 1], [12, -12], [9, 8, 1]], 1.6, 140 + s); c.restore(); } c.restore(); }
}

export function drawKeepsake(cv, n, knops) {
  const W = cv.parentElement.clientWidth, units = (l) => l.reduce((a, s) => a + s.length + 3.6, 0), d = Math.min(2, devicePixelRatio || 1);
  const words = WORDS.slice(0, n), whole = (W - 74) / units(WORDS);
  // where one length would be too small to read, it leaves on the right and comes back on the left
  const rows = whole >= 7.6 || n < 5 ? [words] : [words.slice(0, 4), words.slice(4)], row = rows.length > 1 ? (innerHeight < 620 ? 32 : 42) : Math.min(54, innerHeight < 560 ? 40 : 54);
  const per = rows.length > 1 ? Math.min((W - 54) / units(WORDS.slice(0, 4)), (W - 14) / units(WORDS.slice(4))) : Math.max(whole, Math.min(8.4, (W - 74) / units(words)));
  const H = row * rows.length; cv.style.height = `${H}px`; cv.width = W * d; cv.height = H * d;
  const c = cv.getContext('2d'); c.scale(d, d); c.textAlign = 'center'; c.textBaseline = 'middle';
  let i = 0;
  rows.forEach((list, r) => {
    const y = row * (r + 0.5), hw = row * 0.21, last = r === rows.length - 1, x0 = r ? 0 : 50 * row / 54, x1 = last ? Math.min(W, x0 + per * units(list) + 14) : W;
    c.beginPath(); c.roundRect(x0, y - hw, x1 - x0, hw * 2, last ? [0, hw, hw, 0] : 0); c.fillStyle = C.silver; c.fill();
    c.fillStyle = C.silverDark; c.fillRect(x0, y + hw * 0.62, x1 - x0 - (last ? hw : 0), hw * 0.38);
    if (!r) bowl(c, 40 * row / 54, y, 0, row / 92, 0);
    c.font = `900 ${hw * 1.75}px "Londrina Solid", sans-serif`;
    let x = r ? 14 : x0;
    for (const s of list) { if (i) knop(c, x, y, row / 74, knops[i - 1]); c.fillStyle = INK; const k = clamp(s.length * per / c.measureText(s).width, 0.62, 1.5); c.save(); c.translate(x + (s.length + 3.6) * per / 2, y); c.scale(k, 1); c.fillText(s, 0, hw * 0.06); c.restore(); x += (s.length + 3.6) * per; i++; }
  });
}

// Four pegs, four evenings. An empty peg gives nothing away.
const PEG = {
  step: ['An evening on the step', '<path d="M8 27h18l-2-14q-1-4-4-5l-3-4-3 4q-3 1-4 5z" fill="#8fdcc0"/><path d="M3 28q14-5 28 0-14 5-28 0" fill="#58b79a"/>'],
  rolls: ['An evening with two bread rolls', '<ellipse cx="11" cy="19" rx="8" ry="6" fill="#d98a2b"/><ellipse cx="24" cy="21" rx="8" ry="6" fill="#d98a2b"/><path d="M8 16l2 4M22 18l2 4" stroke="#ffe2a0" stroke-width="2"/>'],
  alone: ['An evening alone', '<path d="M8 12h19v18H8z" fill="#f3b51d"/><path d="M16 12h4v18h-4zM18 12q-9-8-8-1M18 12q9-8 8-1" fill="#e5305f" stroke="#e5305f"/>'],
  fed: ['An evening with the hat off', '<path d="M6 28q-1-12 7-19 0 8 4 17zM28 28q1-12-7-19 0 8-4 17z" fill="#ffe2a0"/><path d="M4 30l2-10 9 1 2 9zM30 30l-2-10-9 1-2 9z" fill="#2aa6a0"/>'],
};
export const peg = (k, on) => `<span class="sr">${on ? PEG[k][0] : 'An evening you have not had'}</span><svg viewBox="0 0 34 38" aria-hidden="true"><path d="M2 3h30" stroke="#c9b6da" stroke-width="3" stroke-linecap="round"/><path d="M17 3v7" stroke="#c9b6da" stroke-width="4" stroke-linecap="round"/>${on ? PEG[k][1] : ''}</svg>`;
