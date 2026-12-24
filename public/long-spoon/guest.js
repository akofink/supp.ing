// The guest. One face, a couple of dozen numbers, and a mood is a set of them.
import { C, INK, clamp, lerp, fill, oval, line, limb, shape, TAU } from './ink.js?v=655d634d';

const base = { open: 0.82, openR: 0, lid: 0, px: 0, py: 0, pupil: 1, joy: 0, browY: 0, brow: 0, browSkew: 0, mw: 1, curve: 0.25, gape: 0, teeth: 0, pucker: 0, tongue: 0, blush: 0.15, hatY: 0, hatTilt: 0, hatDroop: 0, ears: 0, tilt: 0, dx: 0, dy: 0, sweat: 0, cheeks: 0 };
export const MOODS = {
  polite: { curve: 0.4, open: 0.78 },
  sly: { open: 0.5, lid: 0.25, curve: 0.75, mw: 1.15, brow: -0.35, browSkew: 0.5, teeth: 0.55, gape: 0.12, ears: -0.25, tilt: 0.05 },
  innocent: { open: 1.08, px: 0.5, py: -0.85, pupil: 0.8, browY: -14, brow: 0.3, pucker: 1, mw: 0.4, ears: 0.35, tilt: -0.09, hatY: -5, sweat: 1, blush: 0.6 },
  startled: { open: 1.28, pupil: 0.45, browY: -22, gape: 0.35, mw: 0.55, curve: -0.2, ears: 0.6, hatY: -26, dy: -9, sweat: 1 },
  hurt: { open: 0.72, py: 0.35, brow: 0.95, browY: -3, curve: -0.75, mw: 0.75, ears: -0.7, hatDroop: 1, tilt: 0.07, dy: 7 },
  offended: { open: 0.42, px: -0.6, brow: -0.85, browY: 5, curve: -0.5, mw: 0.85, ears: -0.15, tilt: -0.12 },
  hopeful: { open: 1.12, py: 0.4, pupil: 1.3, brow: 0.6, browY: -10, gape: 0.24, mw: 0.62, curve: 0.3, ears: 0.45, tongue: 0.6, dy: -3 },
  eating: { open: 0.9, py: 0.5, brow: 0.4, browY: -8, gape: 1, mw: 0.8, ears: 0.3, tongue: 1, dy: -5 },
  joy: { joy: 1, open: 0, browY: -12, brow: 0.35, curve: 1, mw: 1.12, blush: 1, ears: 0.5, cheeks: 1, tilt: 0.06, hatY: -4 },
  hungry: { dy: 11, tilt: 0.06, open: 0.88, py: 0.7, brow: 0.8, browY: -4, curve: -0.35, mw: 0.6, ears: -0.35, hatDroop: 0.5 },
  tender: { open: 0.62, brow: 0.55, browY: -6, curve: 0.6, mw: 0.9, blush: 0.8, ears: 0.1, pupil: 1.35, tilt: 0.06 },
};
export const face = (m) => ({ ...base, ...MOODS[m] });

// Origin: the middle of the table's far edge. Up is negative. About 440 tall in the hat.
export function drawGuest(c, f, o = {}) {
  const { under = 'none', hat = 'own', breath = 0, bib = true, flat = null } = o;
  const col = (k) => flat || k;
  c.save();
  // chair back
  if (!flat && !o.noChair) {
    fill(c, INK, [[-118, 10, 1], [-124, -190], [-96, -214], [96, -214], [124, -190], [118, 10, 1]], 2, 1);
  }
  // napkin ends, tied behind the neck
  c.save(); c.translate(f.dx * 0.6, f.dy * 0.5);
  if (bib) {
    fill(c, col(C.white), [[-34, -138], [-112, -176, 1], [-88, -132], [-104, -104, 1], [-36, -118]], 2, 2);
    fill(c, col(C.white), [[34, -138], [106, -182, 1], [90, -138], [112, -108, 1], [36, -118]], 2, 3);
  }
  c.restore();
  // body
  const b = breath * 3;
  fill(c, col(C.suit), [[-158, 24, 1], [-164, -34], [-136, -92 - b], [-60, -124 - b], [0, -130 - b], [60, -124 - b], [136, -92 - b], [164, -34], [158, 24, 1]], 2.4, 4);
  if (!flat) {
    fill(c, C.suitDark, [[-56, -122 - b, 1], [-92, -92, 1], [-70, -78, 1], [-82, -62, 1], [-14, 24, 1], [14, 24, 1], [82, -62, 1], [70, -78, 1], [92, -92, 1], [56, -122 - b, 1]], 1.6, 5);
    if (bib) {
      fill(c, C.white, [[-54, -128 - b, 1], [-66, -70], [-44, -18], [0, 6], [44, -18], [66, -70], [54, -128 - b, 1]], 2, 6);
      line(c, '#dcd2e6', 3, [[-26, -96], [-30, -60], [-18, -30]]); line(c, '#dcd2e6', 3, [[30, -100], [34, -66], [22, -28]]);
      if (o.stain) oval(c, C.soup, 12, -58, 9, 7, 0.4);
    }
  }
  // head
  c.translate(f.dx, f.dy); c.translate(0, -140); c.rotate(f.tilt); c.translate(0, 140);
  const ch = f.cheeks * 6 + f.gape * -3, jaw = f.gape * 26;
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 74, -244); c.rotate(s * (-f.ears * 0.6)); c.scale(s, 1);
    fill(c, col(C.skin), [[-14, 26], [-12, -22], [18, -46], [52, -50], [66, -34], [54, -4], [26, 24]], 1.8, 7 + s);
    if (!flat) fill(c, C.skinDark, [[4, 10], [6, -14], [26, -32], [48, -36], [44, -12], [24, 8]], 1, 9 + s);
    c.restore();
  }
  fill(c, col(C.skin), HEAD(ch, jaw), 2.4, 11);
  if (!flat) {
    // the side of the face away from the lamp
    c.save(); shape(c, HEAD(ch, jaw), 2.4, 11); c.clip();
    fill(c, C.skinDark, [[30, -390, 1], [44, -330], [26, -290, 1], [64, -262], [58, -226, 1], [70, -196], [98, -170], [60, -140 + jaw * 0.5], [66, -112 + jaw], [20, -96 + jaw, 1], [150, -80, 1], [150, -390, 1]], 2.4, 12);
    for (let i = 0; i < 5; i++) line(c, C.skinInk, 2.6, [[-90 + i * 9, -226 + i * 3], [-92 + i * 9, -214 + i * 4]]);
    c.restore();
  }
  if (!flat) {
    if (f.blush > 0.02) { c.globalAlpha = clamp(f.blush) * 0.85; oval(c, C.blush, -62, -186, 23, 17, -0.2); oval(c, C.blush, 62, -186, 23, 17, 0.2); c.globalAlpha = 1; }
    mouth(c, f, jaw);
    eyes(c, f);
    // the nose has been to more suppers than you have
    fill(c, C.skinDark, [[-9, -276], [-13, -228], [-24, -196], [-34, -168], [-20, -146], [2, -152], [12, -182], [14, -226], [11, -276]], 1.6, 13);
    fill(c, C.nose, [[-24, -196], [-35, -168], [-21, -145], [1, -151], [9, -174], [-6, -192]], 1.6, 14);
    oval(c, C.white, -22, -176, 3.6, 6.5, 0.45);
    line(c, C.skinInk, 3, [[-15, -290], [-9, -286], [-11, -280]]); line(c, C.skinInk, 3, [[15, -292], [10, -286], [12, -280]]);
    brows(c, f);
    if (f.sweat > 0.3) { c.globalAlpha = clamp(f.sweat); fill(c, '#bdeaf5', [[68, -306, 1], [76, -290], [68, -281], [60, -290]], 1, 15); c.globalAlpha = 1; }
  }
  drawUnder(c, under, flat);
  if (hat !== 'off') { c.save(); c.translate(2, f.hatY - 26); c.translate(0, -318); c.rotate(f.hatTilt - 0.05); c.translate(0, 318); (hat === 'yours' ? yourHat : ownHat)(c, f, flat); c.restore(); }
  c.restore();
}

const HEAD = (ch, jaw) => [[4, -376], [-40, -368], [-66, -322], [-72, -250], [-92 - ch, -194], [-84 - ch, -142 + jaw * 0.4], [-46, -110 + jaw], [2, -100 + jaw], [50, -110 + jaw], [90 + ch, -144 + jaw * 0.4], [94 + ch, -198], [76, -252], [70, -324], [48, -366]];

function eyes(c, f) {
  for (const s of [-1, 1]) {
    const x = s * 35, y = -262, open = f.open + (s > 0 ? f.openR : 0);
    if (f.joy > 0.5) { line(c, INK, 7.5, [[x - 21, y + 7], [x, y - 23], [x + 21, y + 7]]); continue; }
    const big = s < 0 ? 1.12 : 0.94, ry = 29 * clamp(open, 0.05, 1.3), rx = 26 * big * clamp(0.85 + open * 0.15, 0.8, 1.05);
    c.save();
    shape(c, [[x - rx, y], [x - rx * 0.6, y - 25 * Math.max(1, open)], [x + rx * 0.6, y - 25 * Math.max(1, open)], [x + rx, y], [x + rx * 0.6, y + 24], [x - rx * 0.6, y + 24]], 1.4, 20 + s);
    c.fillStyle = s < 0 ? C.skinDark : C.skinInk; c.fill(); c.clip();
    c.save(); c.translate(x, y + 25 - ry); c.rotate(f.lid * s * -0.5);
    c.beginPath(); c.rect(-40, 0 - (ry - 25) * 0 - (open > 1 ? 14 : 0), 80, 80); c.fillStyle = C.white; c.fill(); c.clip(); c.rotate(f.lid * s * 0.5); c.translate(-x, -(y + 25 - ry));
    const r = 11.5 * f.pupil, qx = x + f.px * 13, qy = y + 3 + f.py * 12;
    oval(c, INK, qx, qy, r, r * 1.12); oval(c, C.white, qx - r * 0.3, qy - r * 0.42, r * 0.3);
    c.restore(); c.restore();
    if (open < 1) { const ly = y + 25 - ry * 1; line(c, INK, 4.5, [[x - rx * 0.96, ly + f.lid * s * 7], [x, ly - 2], [x + rx * 0.96, ly - f.lid * s * 7]]); }
  }
}
function brows(c, f) {
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 37, -308 + f.browY + (s > 0 ? -f.browSkew * 12 : 0)); c.rotate(s * f.brow * 0.42);
    c.scale(s, 1);
    fill(c, INK, [[-28, 8, 1], [-24, -8], [2, -14], [22, -9], [40, 4, 1], [8, 3]], 1.6, 24 + s);
    c.restore();
  }
}
function mouth(c, f, jaw) {
  const y = -130 + jaw * 0.35, w = 48 * f.mw, k = f.curve * 15;
  if (f.pucker > 0.5) { fill(c, INK, [[-11, y], [0, y - 10], [11, y], [0, y + 11]], 1, 30); oval(c, C.skinInk, 0, y, 4.5, 4.5); return; }
  const g = f.gape * 34 + f.teeth * 11;
  if (g < 3) { line(c, INK, 6.5, [[-w, y - k], [0, y + k * 1.3], [w, y - k]]); }
  else {
    c.save();
    shape(c, [[-w, y - k, 1], [0, y + k * 0.7 - g * 0.45], [w, y - k, 1], [w * 0.62, y + k * 0.6 + g * 0.6], [0, y + k + g], [-w * 0.62, y + k * 0.6 + g * 0.6]], 1.4, 31);
    c.fillStyle = INK; c.fill(); c.clip();
    if (f.tongue > 0.1) oval(c, C.soup, 0, y + g * 1.05 + k * 0.4, w * 0.55, g * 0.55);
    if (f.teeth > 0.05 || f.gape > 0.1) {
      const n = 7; for (let i = 0; i < n; i++) {
        const x = lerp(-w, w, (i + 0.5) / n), u = (x / w), top = y - k * u * u + (k * 0.55 - g * 0.36) * (1 - u * u);
        c.beginPath(); const tw = w / n * 0.94, th = 8 + f.teeth * 9;
        c.moveTo(x - tw, top - 9); c.lineTo(x + tw, top - 9); c.lineTo(x + tw * 0.72, top + th * 0.7); c.lineTo(x, top + th * (i % 2 ? 1.15 : 0.8)); c.lineTo(x - tw * 0.72, top + th * 0.7); c.closePath();
        c.fillStyle = i === 5 ? C.gold : C.tooth; c.fill();
      }
    }
    c.restore();
  }
  if (f.curve > 0.55 && f.pucker < 0.5) for (const s of [-1, 1]) line(c, INK, 4, [[s * (w + 2), y - k - 7], [s * (w + 8), y - k], [s * (w + 3), y - k + 6]]);
}

function drawUnder(c, under, flat) {
  if (under === 'none') return;
  c.save(); c.translate(3, -34);
  const p = (k) => flat || k;
  if (under === 'rolls') {
    for (const s of [-1, 1]) { c.save(); c.translate(s * 30, -356); c.rotate(s * 0.12); roll(c, 1.0); c.restore(); }
  }
  if (under === 'horns') {
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 40, -322); c.scale(s * 1.45, 1.45);
      fill(c, p(C.band), [[-15, 6, 1], [-10, -22], [8, -44], [24, -60, 1], [22, -32], [14, 8, 1]], 1.4, 40 + s);
      // knitted covers
      fill(c, p('#2aa6a0'), [[-19, 6], [-17, -9], [-12, -20], [14, -17], [20, -5], [18, 10]], 2, 42 + s);
      if (!flat) { for (let i = 0; i < 2; i++) line(c, C.white, 2.4, [[-15 + i * 2, 1 - i * 9], [-8 + i * 2, -4 - i * 9], [-2 + i * 2, 1 - i * 9], [5 + i * 2, -4 - i * 9], [13 + i, 1 - i * 9]]); }
      c.restore();
    }
    line(c, INK, 3.5, [[-7, -343], [-13, -359], [-3, -367]]); line(c, INK, 3.5, [[3, -344], [7, -358], [16, -361]]);
  }
  c.restore();
}
export function roll(c, k = 1, half = false) {
  c.save(); c.scale(k, k);
  fill(c, C.crust, [[-34, 8], [-26, -14], [0, -22], [26, -14], [34, 8], [20, 16], [-20, 16]], 1.4, 50);
  if (half) { fill(c, C.crumb, [[-32, 6], [-18, -6], [12, -8], [32, 6], [18, 15], [-18, 15]], 1.2, 51); fill(c, C.gold, [[-14, 0], [2, -4], [16, 2], [4, 8], [-10, 7]], 1.2, 52); }
  else { line(c, C.crumb, 4, [[-14, -10], [-9, -4], [-10, 4]]); line(c, C.crumb, 4, [[2, -14], [7, -6], [5, 3]]); line(c, C.crumb, 4, [[17, -9], [20, -3], [17, 4]]); }
  c.restore();
}
function ownHat(c, f, flat) {
  const d = f.hatDroop, p = (k) => flat || k;
  // two points in the crown that nobody has mentioned
  fill(c, p(C.hat), [[-64, -318, 1], [-62, -372], [-61 - d * 8, -402 + d * 16], [-49 - d * 6, -424 + d * 18], [-41 - d * 12, -430 + d * 22], [-32 - d * 34, -456 + d * 50, 1], [-23, -431 + d * 18], [0, -427 + d * 20], [23, -431 + d * 18], [32 + d * 34, -456 + d * 50, 1], [41 + d * 12, -430 + d * 22], [49 + d * 6, -424 + d * 18], [61 + d * 8, -402 + d * 16], [62, -372], [64, -318, 1]], 2, 60);
  if (!flat) { fill(c, C.band, [[-64, -322, 1], [-63, -346, 1], [0, -339], [63, -346, 1], [64, -322, 1], [0, -314]], 1.4, 61); line(c, '#6a3f8c', 3.5, [[-40, -398 + d * 10], [-46, -374], [-44, -356]]); }
  fill(c, p(C.hat), [[-110, -314], [-62, -328], [0, -322], [62, -328], [110, -314], [66, -304], [0, -300], [-66, -304]], 2, 62);
}
// The visitor's own hat: a small round one, hanging by the door until it is not.
export function yourHat(c, f, flat) {
  const p = (k) => flat || k;
  fill(c, p(C.mintDark), [[-58, -318, 1], [-58, -360], [-30, -388], [30, -388], [58, -360], [58, -318, 1]], 1.6, 64);
  if (!flat) fill(c, C.gold, [[-58, -320, 1], [-59, -336, 1], [59, -336, 1], [58, -320, 1]], 1.2, 65);
  fill(c, p(C.mintDark), [[-88, -318], [-50, -326], [50, -326], [88, -318], [50, -306], [-50, -306]], 1.6, 66);
}
export const theirHat = ownHat;

// A hand, fingers toward the visitor. pose: 0 flat, 1 closed; walk: phase of the two walking fingers.
export function drawHand(c, k, { pose = 0, walk = null, flip = 1 } = {}) {
  c.save(); c.scale(k * flip, k);
  if (walk !== null) {
    const a = Math.sin(walk) * 0.55;
    for (const [x, r, l] of [[-9, a, 46], [9, -a, 46]]) { c.save(); c.translate(x, 8); c.rotate(r); limb(c, C.skin, [0, 0], [r * 10, l * 0.5], [-r * 14, l], 17, 13); oval(c, C.nose, -r * 14, l + 1, 4.5, 6); c.restore(); }
    fill(c, C.skin, [[-26, -22], [-28, 4], [-16, 20], [16, 20], [28, 4], [26, -22]], 1.4, 70);
    for (const x of [-22, 22]) fill(c, C.skinDark, [[x - 8, 2], [x - 5, 20], [x + 5, 20], [x + 8, 2]], 1, 71 + x);
  } else {
    const l = lerp(44, 16, pose);
    [[-23, -0.22, 0.82], [-8, -0.07, 1], [8, 0.07, 1.04], [23, 0.24, 0.8]].forEach(([x, r, m]) => { c.save(); c.translate(x, 10); c.rotate(-r); limb(c, C.skin, [0, 0], [0, l * m * 0.5], [0, l * m], 16, 13); if (pose < 0.7) oval(c, C.nose, 0, l * m + 2, 4.5, 6); c.restore(); });
    fill(c, C.skin, [[-30, -20], [-32, 8], [-20, 22], [20, 22], [32, 8], [30, -20]], 1.4, 72);
    if (pose > 0.5) for (const x of [-15, 0, 15]) line(c, C.skinDark, 3, [[x, 14], [x, 22], [x, 26]]);
  }
  fill(c, C.white, [[-30, -34, 1], [-32, -14, 1], [0, -10], [32, -14, 1], [30, -34, 1]], 1.4, 73);
  c.restore();
}
