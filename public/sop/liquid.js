// Liquid in fiber, on a coarse grid laid over the slice.
// Water only moves on from a cell that is already well filled, and every cell
// takes it at its own pace, so the front is a ragged edge and not a fade.
// Ink that dissolves is carried toward the front and left there.

import { rng, TW, TH } from './type.js?v=fd20dd15';

export const GW = 150;
export const GH = 165;
const N = GW * GH;
export const ROT_SCALE = 8;

// Smooth value noise, stretched along x or y to make streaks.
function noise(r, sx, sy) {
  const cols = Math.ceil(GW / sx) + 2;
  const rows = Math.ceil(GH / sy) + 2;
  const v = Float32Array.from({ length: cols * rows }, r);
  return (x, y) => {
    const fx = x / sx;
    const fy = y / sy;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const a = v[iy * cols + ix];
    const b = v[iy * cols + ix + 1];
    const c = v[(iy + 1) * cols + ix];
    const d = v[(iy + 1) * cols + ix + 1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

export class Liquid {
  constructor(seed, slice) {
    const r = rng(seed ^ 0x5eed);
    this.r = r;
    this.water = new Float32Array(N);
    this.pot = new Float32Array(N);
    this.pig = new Float32Array(N);
    this.tide = new Float32Array(N);
    this.rot = new Float32Array(N);
    this.ink = new Float32Array(N);
    this.inside = new Uint8Array(N);
    this.perm = new Float32Array(N);
    this.grain = new Float32Array(N);
    this.pixels = new Uint8Array(N * 4);
    // cut[x]: lowest row of bread still held; rows below it have torn away.
    this.cut = new Int16Array(GW).fill(GH);
    this.floor = Int16Array.from({ length: GW }, (_, x) => Math.round(slice.keep((x + 0.5) / GW) * GH));

    // which older word lies under each cell, and how far each has surfaced
    this.band = Uint8Array.from({ length: N }, (_, i) => slice.band(((i % GW) + 0.5) / GW, (((i / GW) | 0) + 0.5) / GH));
    this.rise = new Float32Array(slice.edges.length + 1);
    this.risen = this.rise.map(() => 0);

    const broad = noise(r, 22, 22);
    const streak = noise(r, 3, 14);
    const cross = noise(r, 12, 3);
    const fine = noise(r, 2.2, 2.2);
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        const i = y * GW + x;
        const px = Math.floor(((x + 0.5) / GW) * TW);
        const py = Math.floor(((y + 0.5) / GH) * TH);
        const t = (py * TW + px) * 4 + 3;
        this.inside[i] = slice.shape[t] > 60 && x > 0 && x < GW - 1 && y > 0 && y < GH - 1 ? 1 : 0;
        this.ink[i] = slice.modern[t] / 255;
        const p = 0.15 + broad(x, y) * 0.8 + streak(x, y) ** 2 * 1.3 + cross(x, y) ** 3 * 0.8;
        this.perm[i] = p * (0.55 + fine(x, y) * 0.9);
        this.grain[i] = fine(y % GW, x) * 0.6 + broad(x, y) * 0.4;
      }
    }
  }

  // waterAt(x) gives the grid row of the liquid surface for column x.
  step(dt, waterRow) {
    const { water, pot, pig, tide, rot, ink, inside, perm, grain, cut } = this;
    let drinking = 0;
    const { band, rise, risen } = this;
    const all = new Int32Array(rise.length);
    const soaked = new Int32Array(rise.length);
    // Bottom to top, so suction reaches upward through the whole sheet in one pass.
    for (let y = GH - 2; y > 0; y--) {
      const back = y & 1;
      for (let k = 1; k < GW - 1; k++) {
        const x = back ? GW - 1 - k : k;
        const i = y * GW + x;
        if (!inside[i] || y > cut[x]) continue;
        const under = y > waterRow;
        const w = water[i];
        const up = i - GW;
        const dn = i + GW;
        const lf = i - 1;
        const rt = i + 1;
        const cost = 0.04 / Math.min(1.6, perm[i]);
        // Suction: strongest from below, weaker sideways and from above.
        let s = under ? 1 : w * 0.34;
        if (water[dn] > 0.45 && y + 1 <= cut[x]) s = Math.max(s, pot[dn] - cost);
        if (water[lf] > 0.45) s = Math.max(s, pot[lf] - cost * 1.7);
        if (water[rt] > 0.45) s = Math.max(s, pot[rt] - cost * 1.7);
        if (water[up] > 0.45) s = Math.max(s, pot[up] - cost * 0.8);
        pot[i] = s;

        let nw = w;
        if (under) {
          nw = Math.min(1, w + dt * 3.2 * perm[i]);
        } else {
          const fed = water[dn] > 0.55 || water[lf] > 0.55 || water[rt] > 0.55 || water[up] > 0.55;
          const limit = Math.min(1, s * 3);
          if (fed && s > 0.02 && w < limit) nw = Math.min(limit, w + dt * perm[i] * (0.6 + s * 4.2));
          else nw = Math.max(0, w - dt * (w < 0.5 ? 0.02 : 0.045));
        }
        if (nw > w) drinking += nw - w;
        water[i] = nw;

        if (nw > 0.45) {
          // dissolve
          if (ink[i] > 0.02) {
            const d = ink[i] * dt * 0.075;
            ink[i] -= d;
            pig[i] += d * 1.5;
          }
          // lifting rescues the bread: out of the wine it softens on, but never to breaking
          const next = rot[i] + dt * (under ? 1 : 0.14) * (0.75 + grain[i] * 0.5);
          rot[i] = under ? Math.min(ROT_SCALE, next) : Math.max(rot[i], Math.min(4.6, next));
        }
        if (pig[i] > 0.002) {
          if (under) {
            pig[i] *= 1 - dt * 0.22; // lost into the bowl
          }
          // carried on toward drier, weaker suction: it piles up at the front
          let to = up;
          if (pot[lf] < pot[to] && water[lf] > 0.12) to = lf;
          if (pot[rt] < pot[to] && water[rt] > 0.12) to = rt;
          if (inside[to] && water[to] > 0.12 && pot[to] < pot[i] + (under ? 0.01 : 0)) {
            const m = pig[i] * Math.min(0.6, dt * 3.4 * perm[i]);
            pig[i] -= m;
            pig[to] = Math.min(1.4, pig[to] + m);
          }
        }
        all[band[i]]++;
        if (rot[i] > 1.35) soaked[band[i]]++;
        // the edge of the wet leaves a line, and keeps it
        if (!under && nw > 0.25 && inside[up] && (water[up] < 0.2 || water[lf] < 0.2 || water[rt] < 0.2)) {
          tide[i] = Math.min(1, tide[i] + dt * 0.32);
        }
      }
    }
    // once half its crumb has steeped, a word comes up all at once
    for (let k = 0; k < rise.length; k++) {
      if (all[k] && soaked[k] > all[k] * 0.5) risen[k] = 1;
      if (risen[k]) rise[k] = Math.min(1, rise[k] + dt * 1.4);
    }
    return drinking;
  }

  // Rows of well-rotted bread hanging from the sheet; enough of them and it lets go.
  heavy() {
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (this.rot[i] > 6.2 && this.inside[i] && ((i / GW) | 0) <= this.cut[i % GW]) n++;
    }
    return n / GW;
  }

  // Chooses a ragged line at the top of the rot. Returns the old and new cut
  // rows, or null when there is nothing left that may go.
  tear() {
    const { rot, inside, cut, floor, r } = this;
    const line = new Float32Array(GW).fill(-1);
    for (let x = 0; x < GW; x++) {
      for (let y = 1; y <= Math.min(cut[x], GH - 1); y++) {
        if (inside[y * GW + x] && rot[y * GW + x] > 2.6) { line[x] = y; break; }
      }
    }
    const known = [...line].filter((v) => v >= 0).sort((a, b) => a - b);
    if (!known.length) return null;
    const mid = known[Math.floor(known.length * 0.4)];
    const before = Int16Array.from(cut);
    const next = Int16Array.from(cut);
    let walk = 0;
    for (let x = 0; x < GW; x++) {
      let sum = 0;
      let n = 0;
      for (let k = -9; k <= 9; k++) {
        const v = line[x + k];
        if (v >= 0) { sum += v; n++; }
      }
      const low = Math.min(before[x], GH - 3);
      const base0 = n ? sum / n : mid;
      const base = base0 + Math.max(0, low - base0) * 0.42;
      walk = walk * 0.86 + (r() - 0.5) * 2.4;
      const spur = r() < 0.04 ? (r() - 0.5) * 7 : 0;
      const row = Math.round(base * 0.8 + (mid + Math.max(0, low - mid) * 0.42) * 0.2 + walk + spur - 2);
      next[x] = Math.min(before[x], Math.max(Math.round(floor[x] + walk * 0.6 + spur * 0.5), row));
    }
    let gone = 0;
    for (let x = 0; x < GW; x++) {
      const smooth = x > 0 && x < GW - 1 ? (next[x - 1] + next[x] * 2 + next[x + 1]) / 4 : next[x];
      const row = Math.min(before[x], Math.round(smooth));
      gone += Math.max(0, Math.min(before[x], GH - 3) - row);
      cut[x] = row;
    }
    // a few crumbs are not a tear
    if (gone < GW * 7) { cut.set(before); return null; }
    // what is left has been wrung by the fall: it needs soaking again before it gives
    // the bare crown gets longer, so there is time to lift it and keep it
    const hold = this.bare() ? 2.2 : 4.4;
    for (let i = 0; i < N; i++) rot[i] = Math.min(rot[i], hold);
    return { before, after: Int16Array.from(cut) };
  }

  // True once no further tear can take anything worth the name.
  bare() {
    let spare = 0;
    for (let x = 0; x < GW; x++) spare += Math.max(0, Math.min(this.cut[x], GH - 3) - this.floor[x]);
    return spare < GW * 9;
  }

  // Everything still held lets go at once, leaving nothing on the fork.
  drop() {
    const before = Int16Array.from(this.cut);
    this.cut.fill(0);
    return { before, after: Int16Array.from(this.cut) };
  }

  // Leftmost and rightmost columns of bread on a grid row, or null if none is there.
  span(row) {
    if (row < 1 || row > GH - 2) return null;
    const y = Math.floor(row);
    let a = -1;
    let b = -1;
    for (let x = 0; x < GW; x++) {
      if (!this.inside[y * GW + x] || y > this.cut[x]) continue;
      if (a < 0) a = x;
      b = x;
    }
    return a < 0 ? null : [a, b + 1];
  }

  // Fraction of the slice still on the fork.
  held() {
    let all = 0;
    let have = 0;
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        if (!this.inside[y * GW + x]) continue;
        all++;
        if (y <= this.cut[x]) have++;
      }
    }
    return have / all;
  }

  // Lowest row that still has bread.
  lowest() {
    let low = 0;
    for (let x = 2; x < GW - 2; x++) low = Math.max(low, Math.min(this.cut[x], GH - 3));
    return low;
  }

  pack() {
    const { water, pig, tide, rot, pixels } = this;
    for (let i = 0; i < N; i++) {
      pixels[i * 4] = water[i] * 255;
      pixels[i * 4 + 1] = Math.min(255, pig[i] * 255);
      pixels[i * 4 + 2] = tide[i] * 255;
      pixels[i * 4 + 3] = (rot[i] / ROT_SCALE) * 255;
    }
    return pixels;
  }
}
