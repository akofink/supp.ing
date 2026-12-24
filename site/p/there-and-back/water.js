// The sea is one line of heights. Pushing it from behind raises a swell, and
// the swell runs, breaks in two and comes back off the shores like water.
const DX = 8, G = 760;

export class Water {
  constructor(length) { this.x0 = -240; this.n = Math.ceil((length + 480) / DX); this.h = new Float32Array(this.n); this.v = new Float32Array(this.n); this.length = length; this.t = 0; this.rough = 5; this.still = false; }
  calm() { this.h.fill(0); this.v.fill(0); }
  swell(x, t = this.t) { // the weather, there whether or not anyone pushes
    if (this.still) return 0;
    const edge = Math.max(0, Math.min(1, (x + 40) / 200, (this.length + 40 - x) / 200));
    return this.rough * edge * (Math.sin(x * 0.0135 - t * 0.9) * 0.62 + Math.sin(x * 0.0232 + t * 0.7 + 1) * 0.3 + Math.sin(x * 0.0061 - t * 0.45 + 2) * 0.5);
  }
  at(x) { // up is negative, as on the screen
    const f = Math.max(0, Math.min(this.n - 1.001, (x - this.x0) / DX)), i = f | 0;
    return -(this.h[i] + (this.h[i + 1] - this.h[i]) * (f - i)) - this.swell(x);
  }
  slope(x, d = 6) { return (this.at(x + d) - this.at(x - d)) / (2 * d); }
  // hands: [{x, a, w}] each lifting the cloth to height a over width w
  step(dt, hands) {
    this.t += dt;
    const { h, v, n } = this, c2 = (300 / DX) ** 2;
    for (let i = 1; i < n - 1; i++) v[i] += (c2 * (h[i - 1] + h[i + 1] - 2 * h[i]) - 1.1 * h[i]) * dt;
    for (const q of hands) {
      const a = Math.max(1, Math.floor((q.x - q.w * 2.6 - this.x0) / DX)), b = Math.min(n - 2, Math.ceil((q.x + q.w * 2.6 - this.x0) / DX));
      for (let i = a; i <= b; i++) {
        const g = Math.exp(-(((this.x0 + i * DX - q.x) / q.w) ** 2));
        v[i] += (q.a * g - h[i]) * 95 * g * dt - v[i] * 9 * g * dt;
      }
    }
    const fade = Math.exp(-0.75 * dt);
    for (let i = 1; i < n - 1; i++) { v[i] *= fade; h[i] += v[i] * dt; }
    for (const e of [0, n - 1]) { h[e] = h[e ? n - 2 : 1] * 0.9; v[e] = 0; }
  }
}

export class Boat {
  constructor() { this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.rot = 0; this.vr = 0; this.jolt = 0; this.aloft = false; }
  step(dt, water, dir, tide, light) {
    const half = 92, a = water.at(this.x - half), b = water.at(this.x + half), m = water.at(this.x);
    const float = (a + b + m * 2) / 4, tilt = Math.atan2(b - a, half * 2);
    const deep = this.y - float; // positive: sunk below its line
    this.aloft = deep < -5;
    const lift = this.aloft ? G : -(deep * 70) - (this.vy) * 6.5;
    const was = this.vy;
    this.vy += lift * dt; this.y += this.vy * dt;
    this.jolt = (this.vy - was) / dt;
    this.vr += ((tilt - this.rot) * (this.aloft ? 4 : 46) - this.vr * 7) * dt; this.rot += this.vr * dt;
    const grip = this.aloft ? 0 : 1;
    this.vx += (G * light * 1.25 * Math.tan(tilt) * grip - (this.vx - dir * tide) * 1.05 * (grip ? 1 : 0.15)) * dt;
    this.vx = Math.max(-430, Math.min(430, this.vx));
    this.x += this.vx * dt;
  }
}
export { G };
