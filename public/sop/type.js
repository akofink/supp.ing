// The slice: its outline, the words it is set from, and the older words underneath.
// Everything is drawn once per slice and turned into distance fields, so that
// "soaking" can move the true edge of each letter instead of blurring it.

export const TW = 768;
export const TH = 846;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};

// A sandwich loaf in section: domed top that overhangs a little, soft bottom corners.
function outline(ctx, r, inset = 0) {
  const j = () => (r() - 0.5) * 12;
  const i = inset;
  ctx.beginPath();
  ctx.moveTo(92 + i, 250);
  ctx.bezierCurveTo(10 + i + j(), 225, 8 + i, 118 + i + j(), 112 + i, 72 + i + j());
  ctx.bezierCurveTo(230, 8 + i + j(), 525, 6 + i + j(), 652 - i, 68 + i + j());
  ctx.bezierCurveTo(762 - i, 116 + i + j(), 760 - i + j(), 224, 676 - i, 252);
  ctx.bezierCurveTo(664 - i + j(), 420, 692 - i + j(), 640, 690 - i, 774 - i);
  ctx.quadraticCurveTo(688 - i, 826 - i, 634 - i, 828 - i);
  ctx.bezierCurveTo(480, 836 - i + j(), 280, 822 - i + j(), 134 + i, 830 - i);
  ctx.quadraticCurveTo(80 + i, 830 - i, 78 + i, 776 - i);
  ctx.bezierCurveTo(74 + i + j(), 610, 106 + i + j(), 420, 92 + i, 250);
  ctx.closePath();
}

const MODERN = [
  ['SUPPER', 'Anton', 2.35],
  ['the last meal of the day', 'Alfa', 0.8],
  ['PULL UP A CHAIR', 'Anton', 1.25],
  ['bread, salt, a little wine', 'Alfa', 0.78],
  ['THE LAMP IS LIT', 'Anton', 1.4],
  ['something warm in a bowl', 'Alfa', 0.75],
  ['SUP · SIP · SOUP', 'Anton', 1.45],
  ['who is that across from you', 'Alfa', 0.7],
  ['TEAR IT, DO NOT CUT IT', 'Anton', 1.0],
  ['eat it while it is hot', 'Alfa', 0.85],
  ['STAY A LITTLE', 'Anton', 1.35],
  ['it is getting dark out', 'Alfa', 0.8],
  ['SUPPING', 'Anton', 1.9],
];
// Underneath, one set of older words. The French supper words sit at the foot,
// where the wine arrives first; the Old English verb waits in the crown, so only
// a deep dip finds it, and it is the last thing left on the fork.
const OLDER = [
  ['sūpan', 'Fell', 1.7],
  ['sop', 'Fell', 1.2],
  ['soupe', 'Fell', 1.05],
  ['soper', 'Fell', 1.05],
  ['souper', 'Fell', 0.95],
];

const FONT = {
  Anton: (s) => `${s}px SopAnton`,
  Alfa: (s) => `${s}px SopAlfa`,
  Fell: (s) => `italic ${s}px SopFell`,
};

// Set lines as one justified block, each line filling the measure exactly.
function block(lines, w, h, gap) {
  const [c, ctx] = canvas(w, h);
  const total = lines.reduce((s, l) => s + l[2], 0);
  const unit = (h - gap * (lines.length - 1)) / total;
  let y = 0;
  ctx.fillStyle = '#fff';
  for (const [text, font, weight] of lines) {
    const lh = unit * weight;
    ctx.font = FONT[font](100);
    const m = ctx.measureText(text);
    const asc = m.actualBoundingBoxAscent;
    const desc = m.actualBoundingBoxDescent;
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), lh / (asc + desc));
    ctx.fillText(text, m.actualBoundingBoxLeft, asc);
    ctx.restore();
    y += lh + gap;
  }
  return c;
}

// Press a rectangular block of type into the shape of the loaf: every point of
// the slice looks up its own place in the block.
function mould(src, maskData) {
  const inside = (x, y) => maskData[(y * TW + x) * 4 + 3] > 127;
  const left = new Array(TH).fill(-1);
  const right = new Array(TH).fill(-1);
  for (let y = 0; y < TH; y++) {
    for (let x = 0; x < TW; x++) if (inside(x, y)) { left[y] = x; break; }
    for (let x = TW - 1; x >= 0; x--) if (inside(x, y)) { right[y] = x; break; }
  }
  const bottom = left.reduce((low, v, y) => (v >= 0 ? y : low), 0);
  const crown = left.findIndex((v) => v >= 0);
  // the measure: eased where the crown steps in to the body, never past the crust
  const ease = (edge, pick) => edge.map((v, y) => {
    if (v < 0) return v;
    let sum = 0;
    let n = 0;
    for (let k = -26; k <= 26; k++) {
      const u = edge[Math.min(bottom - 6, Math.max(crown + 40, y + k))];
      sum += u;
      n++;
    }
    return pick(sum / n, edge[Math.min(bottom - 6, Math.max(crown + 40, y))]);
  });
  const L = ease(left, Math.max);
  const R = ease(right, Math.min);
  // the first line rides the dome
  const mid = TW / 2;
  const half = (R[crown + 150] - L[crown + 150]) / 2;
  const dome = (x) => crown + 110 * Math.min(1, Math.abs((x - mid) / half)) ** 2.4;

  const sw = src.width;
  const sh = src.height;
  const from = src.getContext('2d').getImageData(0, 0, sw, sh).data;
  const [out, octx] = canvas(TW, TH);
  const img = octx.createImageData(TW, TH);
  const alpha = (x, y) => from[(Math.min(sh - 1, y) * sw + Math.min(sw - 1, x)) * 4 + 3];
  for (let y = crown; y <= bottom; y++) {
    for (let x = L[y] | 0; x <= R[y]; x++) {
      const t = dome(x);
      const v = ((y - t) / (bottom - t)) * (sh - 1);
      const u = ((x - L[y]) / Math.max(1, R[y] - L[y])) * (sw - 1);
      if (v < 0 || v > sh - 1 || u < 0 || u > sw - 1) continue;
      const ix = u | 0;
      const iy = v | 0;
      const fx = u - ix;
      const fy = v - iy;
      const i = (y * TW + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = (alpha(ix, iy) * (1 - fx) + alpha(ix + 1, iy) * fx) * (1 - fy)
        + (alpha(ix, iy + 1) * (1 - fx) + alpha(ix + 1, iy + 1) * fx) * fy;
    }
  }
  octx.putImageData(img, 0, 0);
  // the lowest row, column by column, that the first line of a block reaches
  const foot = (x, share) => {
    const px = Math.max(L[crown + 150], Math.min(R[crown + 150], x * TW));
    return (dome(px) + share * (bottom - dome(px))) / TH;
  };
  // how far down the moulded block a point of the slice falls, 0 to 1
  const where = (x, y) => {
    const px = Math.max(L[crown + 150], Math.min(R[crown + 150], x * TW));
    return Math.max(0, Math.min(1, (y * TH - dome(px)) / (bottom - dome(px))));
  };
  return [out, foot, where];
}

// Exact Euclidean distance transform (Felzenszwalb and Huttenlocher).
function edt(grid, w, h) {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int16Array(n);
  const z = new Float64Array(n + 1);
  const pass = (offset, stride, len) => {
    for (let q = 0; q < len; q++) f[q] = grid[offset + q * stride];
    let k = 0;
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
    for (let q = 0; q < len; q++) grid[offset + q * stride] = d[q];
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  return grid;
}

// Signed distance (positive inside), 8 levels per texel around 128.
function sdf(data, out, channel) {
  const n = TW * TH;
  const inner = new Float64Array(n);
  const outer = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3] / 255;
    outer[i] = a >= 0.999 ? 0 : a <= 0.001 ? 1e12 : Math.max(0, 0.5 - a) ** 2;
    inner[i] = a >= 0.999 ? 1e12 : a <= 0.001 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  edt(outer, TW, TH);
  edt(inner, TW, TH);
  for (let i = 0; i < n; i++) {
    const dist = Math.sqrt(inner[i]) - Math.sqrt(outer[i]);
    out[i * 4 + channel] = Math.max(0, Math.min(255, Math.round(128 + dist * 8)));
  }
}

export async function loadFonts() {
  const faces = [
    ['SopAnton', 'fonts/Anton-Regular.ttf', {}],
    ['SopAlfa', 'fonts/AlfaSlabOne-Regular.ttf', {}],
    ['SopFell', 'fonts/IMFellEnglish-Italic.ttf', { style: 'italic' }],
  ];
  await Promise.all(faces.map(async ([name, url, desc]) => {
    const face = new FontFace(name, `url(${url})`, desc);
    await face.load();
    document.fonts.add(face);
  }));
}

export function makeSlice(seed) {
  const r = rng(seed);
  const shapeSeed = Math.floor(r() * 1e9);

  const [, mctx] = canvas(TW, TH);
  mctx.fillStyle = '#fff';
  outline(mctx, rng(shapeSeed));
  mctx.fill();
  const shape = mctx.getImageData(0, 0, TW, TH).data;

  const [, ictx] = canvas(TW, TH);
  outline(ictx, rng(shapeSeed), 40);
  ictx.fill();
  const inner = ictx.getImageData(0, 0, TW, TH).data;

  const [modern] = mould(block(MODERN, 900, 1000, 9), inner);
  const [older, foot, where] = mould(block(OLDER, 900, 1000, 18), inner);
  const unit = (1000 - 18 * (OLDER.length - 1)) / OLDER.reduce((s, l) => s + l[2], 0);
  const share = (unit * OLDER[0][2]) / 1000;
  // the middles of the gaps between the older words
  let sum = 0;
  const edges = OLDER.slice(0, -1).map((l, k) => {
    sum += l[2];
    return (unit * sum + 18 * k + 9) / 1000;
  });
  const band = (x, y) => edges.filter((e) => where(x, y) > e).length;
  // no tear reaches above this: the crown and its word stay on the fork
  const keep = (x) => foot(x, share) + 0.035;
  const all = MODERN.reduce((s, l) => s + l[2], 0);
  let above = 0;
  const lines = MODERN.map(([text, , weight]) => {
    above += weight;
    return { text, y: foot(0.5, (above - weight / 2) / all) };
  });

  const data = (c) => c.getContext('2d').getImageData(0, 0, TW, TH).data;
  const modernData = data(modern);

  const ink = new Uint8Array(TW * TH * 4);
  sdf(modernData, ink, 0);
  sdf(data(older), ink, 1);
  sdf(shape, ink, 3);
  for (let y = 0; y < TH; y++) {
    for (let x = 0; x < TW; x++) ink[(y * TW + x) * 4 + 2] = Math.round(where((x + 0.5) / TW, (y + 0.5) / TH) * 255);
  }

  // Look of the bread: R crust, G air holes, B crumb mottle, A the small type on the crust.
  const [, cctx] = canvas(TW, TH);
  cctx.fillStyle = '#000';
  cctx.fillRect(0, 0, TW, TH);
  cctx.save();
  outline(cctx, rng(shapeSeed));
  cctx.clip();
  cctx.globalCompositeOperation = 'lighter';
  // crust: stacked strokes give a baked gradient toward the edge
  for (const [wd, a] of [[84, 0.18], [66, 0.25], [50, 0.45], [30, 0.5]]) {
    outline(cctx, rng(shapeSeed), 0);
    cctx.lineWidth = wd;
    cctx.strokeStyle = `rgba(255,0,0,${a})`;
    cctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const big = i < 22;
    const rx = big ? 7 + r() * 17 : 1.5 + r() * 5;
    cctx.fillStyle = `rgba(0,${big ? 210 : 170},0,1)`;
    cctx.beginPath();
    cctx.ellipse(60 + r() * 650, 60 + r() * 750, rx, rx * (0.4 + r() * 0.5), r() * 3, 0, 7);
    cctx.fill();
  }
  for (let i = 0; i < 520; i++) {
    const rad = 8 + r() * 40;
    const x = r() * TW;
    const y = r() * TH;
    const g = cctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(0,0,255,${0.08 + r() * 0.14})`);
    g.addColorStop(1, 'rgba(0,0,255,0)');
    cctx.fillStyle = g;
    cctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  cctx.restore();
  const look = cctx.getImageData(0, 0, TW, TH).data;

  // Small type running round the crust, following the outline.
  const [, tctx] = canvas(TW, TH);
  const path = samplePath(shapeSeed);
  const words = 'BREAD · SALT · SPOON · BOWL · LAMP · CHAIR · KETTLE · DOOR · DUSK · CRUST · ';
  tctx.font = '19px SopAnton';
  tctx.fillStyle = '#fff';
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';
  let s = 0;
  for (let i = 0; s < path.length - 8; i++) {
    const ch = words[i % words.length];
    const wd = tctx.measureText(ch).width + 2.4;
    const p = path.at(s + wd / 2);
    tctx.save();
    tctx.translate(p.x - Math.sin(p.a) * 20, p.y + Math.cos(p.a) * 20);
    tctx.rotate(p.a);
    tctx.fillText(ch, 0, 0);
    tctx.restore();
    s += wd;
  }
  const crustType = tctx.getImageData(0, 0, TW, TH).data;
  for (let i = 0; i < TW * TH; i++) look[i * 4 + 3] = crustType[i * 4 + 3];

  return { ink, look: new Uint8Array(look.buffer), shape, modern: modernData, keep, lines, edges, band };
}

// The outline as a polyline, so type can walk along it.
function samplePath(seed) {
  const pts = [];
  let cur = [0, 0];
  const add = (x, y) => pts.push([x, y]);
  const rec = {
    beginPath() {},
    closePath() { add(pts[0][0], pts[0][1]); },
    moveTo(x, y) { cur = [x, y]; add(x, y); },
    quadraticCurveTo(cx, cy, x, y) {
      for (let t = 0.05; t <= 1.001; t += 0.05) {
        const u = 1 - t;
        add(u * u * cur[0] + 2 * u * t * cx + t * t * x, u * u * cur[1] + 2 * u * t * cy + t * t * y);
      }
      cur = [x, y];
    },
    bezierCurveTo(ax, ay, bx, by, x, y) {
      for (let t = 0.025; t <= 1.001; t += 0.025) {
        const u = 1 - t;
        add(u ** 3 * cur[0] + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * x,
          u ** 3 * cur[1] + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * y);
      }
      cur = [x, y];
    },
  };
  outline(rec, rng(seed));
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return {
    length: acc[acc.length - 1],
    at(s) {
      let i = 1;
      while (i < acc.length - 1 && acc[i] < s) i++;
      const t = (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0) };
    },
  };
}
