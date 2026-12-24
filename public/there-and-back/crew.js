// The letters. They stand on their own feet, ride, slide, hop, swim, walk, and are unpicked and resewn.
import { WOOL, tint, reseed, sprite } from './thread.js?v=037b1c7f';
import { LOW, drawLow, strokeLength } from './letters.js?v=037b1c7f';
import { G } from './water.js?v=037b1c7f';

export const FOOT = 22; // from the baseline down to the ground: the p's own leg, and everyone else's two
const pics = new Map();
let K = 1;
export const setDensity = (k) => { if (k !== K) { K = k; pics.clear(); } };
const seedOf = (ch) => 100 + ch.charCodeAt(0) * 7;
function pic(ch, wool) {
  const key = ch + wool;
  if (!pics.has(key)) pics.set(key, sprite(LOW[ch][0] + 24, 126, 12, 92, K, (c) => { reseed(seedOf(ch)); drawLow(c, ch, WOOL[wool]); }));
  return pics.get(key);
}

export class Letter {
  constructor(ch, wool, x = 0, y = 0) {
    Object.assign(this, { ch, wool, x, y, vx: 0, vy: 0, rot: 0, off: 0, voff: 0, mode: 'stand', sewn: 1, room: 1, t: 0, step: Math.random() * 6, q: 0.8, hop: 0, tx: x, gone: false });
  }
  get heavy() { return this.ch === 's' || this.ch === 'p'; }
  get w() { return (LOW[this.ch][0] + 3) * this.room; }

  ride(dt, boat, slot, q, water, on) {
    this.t += dt; this.q += (q - this.q) * Math.min(1, dt * 6);
    const u = slot + this.off, deck = boat.y - 1 + Math.sin(boat.rot) * u, at = boat.x + Math.cos(boat.rot) * u;
    if (this.mode === 'deck') {
      const was = this.dy ?? deck, dv = (deck - was) / dt; this.dy = deck;
      const slip = Math.abs(boat.rot) < 0.07 ? 0 : boat.rot;
      this.voff += (G * 1.1 * slip * (this.heavy ? 0.25 : 1) - this.off * 5 - this.voff * 3) * dt; this.off += this.voff * dt;
      this.vy += G * dt; this.y += this.vy * dt;
      if (this.y >= deck || !on) { this.y = deck; this.vy = Math.min(0, dv * (this.heavy ? 0.55 : 1)); }
      this.x = at; this.rot = boat.rot * 0.8 + this.voff * 0.0022;
      if (this.y < deck - 9) { this.mode = 'air'; this.vx = boat.vx * 0.96 + this.voff * 0.6; this.spin = (Math.random() - 0.5) * 1.6; }
      const end = 132;
      if (!this.heavy && Math.abs(u) > end) { this.mode = 'air'; this.vx = boat.vx * 0.55 + Math.sign(u) * 40; this.vy = -150; this.spin = Math.sign(u) * 3; this.over = true; }
      if (this.heavy) this.off = Math.max(-138 - slot, Math.min(138 - slot, this.off));
    } else if (this.mode === 'air') {
      this.vy += G * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.spin * dt;
      const d = this.x - boat.x;
      if (this.heavy) { this.x = boat.x + Math.max(-130, Math.min(130, d)); }
      if (!this.over && this.vy > 0 && this.y >= boat.y - 3 && Math.abs(d) < 140) { this.mode = 'deck'; this.off = this.x - boat.x - slot; this.voff = 0; this.dy = undefined; this.vy = 0; return 'thud'; }
      if (this.y > water.at(this.x) + 16) { this.mode = 'sea'; this.over = false; this.t = 0; this.vx *= 0.3; this.vy = 0; return 'splash'; }
    } else if (this.mode === 'sea') {
      const near = Math.abs(this.x - boat.x);
      this.vx += (Math.tan(Math.atan(water.slope(this.x, 16))) * G * 0.5 + Math.sign(boat.x - this.x) * (this.wild ? 0 : 80) - this.vx * 0.9) * dt;
      this.x += this.vx * dt; this.y = water.at(this.x) + 21; this.rot = Math.sin(this.t * 3 + this.step) * 0.22 + water.slope(this.x, 16) * 0.8;
      if (this.t > (this.wild ? 0 : 0.7) && near < 118 && Math.abs(boat.vx) < (this.wild ? 200 : 130) && !boat.aloft) { this.mode = 'climb'; this.t = 0; this.from = [this.x, this.y]; return 'climb'; }
    } else if (this.mode === 'climb') {
      const k = Math.min(1, this.t / 0.5), tx = boat.x + slot, ty = boat.y - 1;
      this.x = this.from[0] + (tx - this.from[0]) * k; this.y = this.from[1] + (ty - this.from[1]) * k - Math.sin(k * Math.PI) * 52; this.rot *= 0.9;
      if (k === 1) { this.mode = 'deck'; this.off = 0; this.voff = 0; this.dy = undefined; this.vy = 0; this.wild = false; return 'thud'; }
    }
  }
  walk(dt, tx, ty, q) {
    this.q += (q - this.q) * Math.min(1, dt * 5);
    const d = tx - this.x, v = Math.sign(d) * Math.min(Math.abs(d) * 5, 118);
    this.x += v * dt; this.y += (ty - this.y) * Math.min(1, dt * 7); this.rot *= Math.exp(-6 * dt);
    this.busy = Math.abs(d) > 3; if (this.busy) this.step += Math.abs(v) * dt * 0.11; else this.step = 0;
    this.lift = this.busy ? Math.abs(Math.sin(this.step)) * 5 : 0;
  }
  draw(g, legs = true) {
    const { q } = this, y = this.y - (this.lift ?? 0) * q;
    g.save(); g.translate(this.x, y); g.rotate(this.rot); g.scale(q, q);
    const w = LOW[this.ch][0], col = tint(WOOL[this.wool], -0.3);
    g.translate(-w / 2, 0);
    if (legs && this.sewn > 0.6) {
      g.lineCap = 'round';
      const swing = Math.sin(this.step) * 7, kick = this.mode === 'sea' || this.mode === 'air' ? Math.sin(this.t * 16) * 7 : 0;
      const feet = this.ch === 'p' ? [[9, 9, 0]] : this.ch === '*' ? [] : [[w * 0.36, w * 0.3, swing + kick], [w * 0.62, w * 0.66, -swing - kick]];
      for (const [a, b, s] of feet) {
        if (this.ch !== 'p') { g.strokeStyle = 'rgba(48,30,16,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(a + 1, -FOOT - 4); g.lineTo(b + s + 1, 0); g.stroke(); g.strokeStyle = col; g.lineWidth = 4.4; g.beginPath(); g.moveTo(a, -FOOT - 5); g.lineTo(b + s, -2); g.stroke(); }
        g.strokeStyle = tint(WOOL.ink); g.lineWidth = 5.4; g.beginPath(); g.moveTo(b + s - 2, -2); g.lineTo(b + s + 7, -2); g.stroke();
      }
    }
    if (this.sewn >= 1) pic(this.ch, this.wool).at(g, 0, -FOOT);
    else if (this.sewn > 0) {
      g.translate(0, -FOOT); reseed(seedOf(this.ch));
      const tip = drawLow(g, this.ch, WOOL[this.wool], strokeLength(this.ch) * this.sewn);
      if (tip) needle(g, tip[0], tip[1], this.wool);
    }
    g.restore();
  }
}
export function needle(g, x, y, wool, r = -0.7) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  g.strokeStyle = tint(WOOL[wool] ?? wool); g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(16, 10, 30 * Math.cos(r) + 4, 30 * Math.sin(r) - 2); g.stroke();
  g.rotate(r); g.strokeStyle = 'rgba(40,30,20,.35)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(2, 3); g.lineTo(44, 3); g.stroke();
  g.strokeStyle = '#f3f0e6'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(42, 0); g.stroke();
  g.strokeStyle = '#7e7a72'; g.lineWidth = 1; g.beginPath(); g.moveTo(34, 0); g.lineTo(40, 0); g.stroke();
  g.restore();
}
export const makeWord = (text, wools, x, y) => [...text].map((ch, i) => new Letter(ch, Array.isArray(wools) ? wools[i] : wools, x, y));
export const wordWidth = (ls) => ls.reduce((n, l) => n + l.w, 0);
export const spell = (ls) => ls.map((l) => l.ch).join('');
