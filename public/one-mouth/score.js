// From a recorded mouthful to words on a page: letters, rows, the poster and the link.
import { place } from './glyphs.js?v=1ce47c92';
import { outline } from './lips.js?v=1ce47c92';
import { FRAME, S_LIMIT, V_LIMIT } from './voice.js?v=1ce47c92';

export const COLORS = { sp: '#e9e4ff', i: '#ffe14d', a: '#c4f56a', o: '#ffc58f', u: '#ff9d42', ou: '#8ff0d2', slurp: '#ffb0c8' };
// A straight pull is sup at any easy depth; sop is all the way down, or down and pursed.
export const vowelAt = (spread, open) => spread > .62 ? (open >= .5 ? 'a' : 'i')
  : spread < .35 ? (open >= .5 ? 'o' : 'ou')
  : open >= .9 ? 'o' : 'u';
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const B = 100;                 // letters are set on a base of 100, then scaled to fit
const S_LETTER = 170;          // ms of s for each letter

// Everything is rounded to what the link can carry, so a sent mouthful reads the same.
const step15 = (v) => Math.round(clamp(v) * 15) / 15;
export function quantize(t) {
  const s = clamp(Math.round(t.s / 25) * 25, 0, S_LIMIT);
  const frames = t.frames.slice(0, V_LIMIT).map(([a, b]) => [step15(a), step15(b)]);
  const v = frames.length ? clamp(Math.round(t.v / 50) * 50, 50, 12750) : 0;
  return { s, v, frames, slurp: !!t.slurp, peak: step15(t.peak) };
}

// one sound every second frame: the letters
function samplesOf(frames) {
  const out = [];
  for (let i = Math.min(1, frames.length - 1); i >= 0 && i < frames.length && out.length < 32; i += 2) {
    const [spread, open] = frames[i];
    out.push({ v: vowelAt(spread, open), spread, open, at: i * FRAME });
  }
  return out;
}

// the jaw passes through other shapes on its way down; forget single steps before it settles
function tidy(samples) {
  const s = samples.slice();
  while (s.length > 2 && s[0].v !== s[1].v) s.shift();
  return s;
}

function letters(sMs, samples, slurp, peak, end) {
  const out = [];
  const ns = clamp(Math.round(sMs / S_LETTER), 1, 12);
  for (let i = 0; i < ns; i++) out.push({ ch: 's', h: B * .8, spread: .5, dy: Math.sin(i * 1.9) * B * .05, at: i * sMs / ns });
  const push = (ch, s, delay = 0) => {
    const i = out.length;
    // no two mouthfuls of a held note sit quite alike
    out.push({ ch, h: B * (.6 + s.open * .85) * (1 + Math.sin(i * 2.3) * .055), spread: s.spread, at: sMs + s.at + delay,
      rot: Math.round(Math.sin(i * 1.7) * 5), dy: slurp ? Math.sin(i * 1.35) * B * .22 : Math.sin(i * 2.9) * B * .045 });
  };
  if (slurp && samples.length) push('l', samples[0]);
  for (let i = 0; i < samples.length;) {
    let j = i;
    while (j < samples.length && samples[j].v === samples[i].v) j++;
    const v = samples[i].v, n = j - i;
    for (let m = 0; m < n; m++) {
      if (slurp) push('u', samples[i + m]);
      else if (v === 'ou') {
        if (n === 1) { push('o', samples[i]); push('u', samples[i], 70); }
        else push(m < Math.ceil(n / 2) ? 'o' : 'u', samples[i + m]);
      } else push(v, samples[i + m]);
    }
    i = j;
  }
  if (slurp && samples.length) push('r', samples[samples.length - 1], 90);
  if (end !== null) out.push({ ch: 'p', h: B * (.66 + peak * .9), spread: .5, at: end });
  return out;
}

// the mouthful still in the mouth
export function liveLetters(sMs, frames, now, slurp, peak) {
  const samples = samplesOf(frames);
  if (now) samples.push({ ...now, v: vowelAt(now.spread, now.open), at: frames.length * FRAME });
  return letters(sMs, samples, slurp, peak, null);
}

function name(samples, slurp) {
  if (!samples.length) return { word: 'sp', key: 'sp' };
  if (slurp) return { word: 'slurp', key: 'slurp' };
  const runs = [];
  for (const s of samples) {
    const last = runs[runs.length - 1];
    if (last && last.v === s.v) last.n++; else runs.push({ v: s.v, n: 1 });
  }
  const main = runs.reduce((a, r) => r.n > a.n ? r : a);
  const held = runs.filter((r) => r.n >= 3).map((r) => r.v).filter((v, i, a) => v !== a[i - 1]);
  const vs = held.length > 1 ? held.slice(0, 3) : [main.v];
  return { word: 's' + vs.join('') + 'p', key: main.v, mixed: vs.length > 1 };
}

function remark(n, count, sMs, vMs) {
  const pick = (list) => list[count % list.length];
  if (n.key === 'sp') return sMs < 260 ? 'All spoon, no soup.' : 'Mostly air.';
  if (vMs > 3000) return 'Somebody check on them.';
  if (n.key === 'slurp') return pick(['Heard two tables away.', 'The whole table looked up.', 'No shame. Good.']);
  if (n.mixed) return 'Changed their mind halfway.';
  if (sMs > 1400) return 'A very long run-up.';
  return pick({
    i: ['Testing the temperature.', 'Polite. Suspiciously polite.'],
    a: ['Wide open. Faintly tree.', 'Mostly teeth.'],
    o: ['The bread went in first.', 'Soaked right through.'],
    u: ['An honest mouthful.', 'The whole spoon, no fuss.'],
    ou: ['Still too hot. Blow on it.', 'Kissed the spoon first.'],
  }[n.key]);
}

// A finished mouthful as an entry of the score. `count` is how many came before it.
export function compose(take, count, first) {
  const samples = tidy(samplesOf(take.frames));
  const n = name(samples, take.slurp);
  const set = letters(take.s, samples, take.slurp, take.peak, take.s + take.v);
  const secs = ((take.s + take.v) / 1000).toFixed(1);
  // a first tap with no drag is told how to get a vowel
  const note = n.key === 'sp' && first ? 'All spoon, no soup. Hold, then drag down.' : remark(n, count, take.s, take.v);
  return { take, set, key: n.key, color: COLORS[n.key], word: n.word, secs, note };
}

// ---------- rows ----------
// Set mouthfuls in rows that fill `width` exactly, near `k` pixels per unit. A mouthful
// too long for a row runs on to the next, like a sentence.
export function justify(sets, width, k, gap, least = k) {
  const rows = [];
  let row = [], sum = 0;
  const close = (last) => {
    if (!row.length) return;
    const fill = (width - gap * (row.length - 1)) / sum;
    finish(row, last ? Math.min(k * 1.12, fill) : fill);
    row = []; sum = 0;
  };
  const finish = (parts, scale) => rows.push({ parts, k: scale,
    top: Math.min(-1.25 * B, ...parts.flatMap((p) => p.lines.map((l) => l.top))),
    bottom: Math.max(B * .7, ...parts.flatMap((p) => p.lines.map((l) => l.bottom))) });
  sets.forEach((set, i) => {
    const laid = place(set);
    if (laid.width * k > width) {
      close(true);
      if (width / laid.width >= least) { finish([{ i, lines: [laid], width: laid.width }], width / laid.width); return; }
      const count = Math.ceil(laid.width * k / width), per = laid.width / count;
      const lines = [];
      let from = 0;
      for (let j = 1; j <= set.length; j++) {
        if (j === set.length || laid.items[j].x + laid.items[j].w / 2 > per * (lines.length + 1)) { lines.push(place(set.slice(from, j))); from = j; }
      }
      const widest = Math.max(...lines.map((l) => l.width));
      finish([{ i, lines, width: widest }], Math.min(k * 1.3, width / widest));
      return;
    }
    const part = { i, lines: [laid], width: laid.width };
    const need = (n, w) => (width - gap * n) / w;
    if (row.length && need(row.length, sum + laid.width) < k) {
      // take it in and shrink, or leave it out and grow: whichever stays nearer
      if (k / need(row.length, sum + laid.width) < need(row.length - 1, sum) / k) { row.push(part); sum += laid.width; close(false); return; }
      close(false);
    }
    row.push(part); sum += laid.width;
  });
  close(true);
  return rows;
}

// ---------- the poster ----------
function strokeLetter(c, l, d, w, x, y, color) {
  const path = new Path2D(d), nib = l.h * .13;
  c.strokeStyle = color; c.lineWidth = l.h * .15; c.lineCap = c.lineJoin = 'round';
  for (let step = 0; step <= 12; step++) {
    const t = step / 12 - .5;
    c.save();
    c.translate(x + t * nib * .8 + w / 2, y - t * nib * .6 - l.h / 2);
    c.rotate((l.rot || 0) * Math.PI / 180);
    c.translate(-w / 2, l.h / 2);
    c.stroke(path);
    c.restore();
  }
}

// a print of the mouth at its widest for one mouthful
function print(c, entry, x, y, scale) {
  const wide = entry.take.frames.reduce((a, f) => f[1] > a[1] ? f : a, entry.take.frames[0] || [.5, 0]);
  const m = outline(wide[0], wide[1]);
  c.save();
  c.translate(x, y - (m.top + m.low) / 2 * scale);
  c.scale(scale, scale);
  c.fillStyle = entry.color; c.fill(new Path2D(m.outer));
  if (m.hu > 1) {
    const hole = new Path2D(m.hole);
    c.fillStyle = '#2a0626'; c.fill(hole);
    c.clip(hole);
    c.fillStyle = '#fff8ea'; c.fillRect(-m.ax, -400, m.ax * 2, 400 - m.hu + 14 + m.jaw * .16);
  } else {
    c.strokeStyle = '#2334bd'; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-m.W, m.cy); c.quadraticCurveTo(0, 14, m.W, m.cy); c.stroke();
  }
  c.restore();
}

export async function poster(entries, date) {
  await document.fonts.load('100px Sniglet');
  const W = 1600, H = 2400, pad = 100, inner = W - pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = '#2334bd'; c.fillRect(0, 0, W, H);

  c.fillStyle = '#fff3c4'; c.font = '800 190px Sniglet, sans-serif';
  c.fillText('one mouth.', pad - 8, 250);
  const seconds = entries.reduce((a, e) => a + +e.secs, 0).toFixed(1);
  c.fillStyle = '#c3ccff'; c.font = '800 46px Sniglet, sans-serif';
  c.fillText(`${entries.length} ${entries.length === 1 ? 'mouthful' : 'mouthfuls'}, ${seconds} seconds at the table`, pad, 340);

  // the mouth's own notation: every mouthful as the widest shape it took
  const per = Math.min(10, Math.max(5, Math.ceil(entries.length / 4)));
  const shown = entries.slice(-per * 5), lines = Math.ceil(shown.length / per);
  const cell = Math.min(inner / per, 210), printH = cell * .72;
  const printsTop = H - 170 - lines * printH;
  shown.forEach((e, i) => {
    const line = Math.floor(i / per), here = Math.min(per, shown.length - line * per);
    // a longer mouthful leaves a larger print
    const size = .7 + .3 * Math.min(1, Math.sqrt(+e.secs / 4));
    print(c, e, (W - here * cell) / 2 + cell * (i % per + .5), printsTop + printH * (line + .5), cell * size / 640);
  });

  // the poem fills everything between
  const top = 420, room = printsTop - 40 - top, gap = 46;
  const sets = entries.map((e) => e.set);
  const tall = (rows) => rows.reduce((a, r) => a + (r.bottom - r.top) * r.k * (1 + .92 * (r.parts[0].lines.length - 1)), 0);
  const set_ = (k) => justify(sets, inner, k, gap, .5);
  let lo = .05, hi = 8;
  for (let n = 0; n < 24; n++) {
    const mid = (lo + hi) / 2;
    if (tall(set_(mid)) <= room) lo = mid; else hi = mid;
  }
  const rows = set_(lo);
  const fit = Math.min(1, room / tall(rows));
  const spare = Math.max(0, room - tall(rows) * fit);
  const air = Math.min(90, spare / (rows.length + 1));
  let y = top + (spare - air * (rows.length - 1)) / 2;
  for (const r of rows) {
    const k = r.k * fit, whole = (r.bottom - r.top) * k, lineH = whole * .92;
    let x = pad;
    // a short last row sits in the middle rather than hanging from the left
    const used = r.parts.reduce((a, p) => a + p.width * k, gap * (r.parts.length - 1));
    x += Math.max(0, inner - used) / 2;
    for (const p of r.parts) {
      p.lines.forEach((line, n) => {
        c.save();
        c.translate(x, y + lineH * n - r.top * k * .86);
        c.scale(k, k);
        for (const { l, d, w, x: lx, y: ly } of line.items) strokeLetter(c, l, d, w, lx, ly, entries[p.i].color);
        c.restore();
      });
      x += p.width * k + gap;
    }
    y += whole + lineH * (r.parts[0].lines.length - 1) + air;
  }

  c.fillStyle = '#ffe14d'; c.font = '800 60px Sniglet, sans-serif';
  c.fillText('supp.ing', pad, H - 80);
  c.fillStyle = '#c3ccff'; c.font = '800 40px Sniglet, sans-serif';
  c.textAlign = 'right';
  c.fillText(date, W - pad, H - 84);
  return canvas;
}

// ---------- the link ----------
export const SEND_LIMIT = 40;

export function pack(takes) {
  const sent = takes.slice(-SEND_LIMIT);
  const bytes = [2, sent.length];       // the count shows a cut-off link for what it is
  for (const t of sent) {
    bytes.push(Math.round(t.s / 25), Math.round(t.v / 50), (Math.round(t.peak * 15) << 1) | (t.slurp ? 1 : 0), t.frames.length);
    for (const [a, b] of t.frames) bytes.push((Math.round(a * 15) << 4) | Math.round(b * 15));
  }
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Anything that is not exactly a list of mouth shapes is ignored whole.
export function unpack(text) {
  if (!text || text.length > 9000 || !/^[\w-]+$/.test(text)) return [];
  let bytes;
  try { bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0)); }
  catch { return []; }
  if (bytes[0] !== 2) return [];
  const takes = [];
  for (let i = 2; i < bytes.length;) {
    const [s, v, flags, n] = bytes.subarray(i, i + 4);
    i += 4;
    if (n === undefined || n > V_LIMIT || i + n > bytes.length || s * 25 > S_LIMIT || flags > 31 || takes.length >= SEND_LIMIT) return [];
    const frames = Array.from(bytes.subarray(i, i + n), (b) => [(b >> 4) / 15, (b & 15) / 15]);
    i += n;
    takes.push(quantize({ s: s * 25, v: v * 50, frames, slurp: flags & 1, peak: (flags >> 1) / 15 }));
  }
  return takes.length === bytes[1] ? takes : [];
}
