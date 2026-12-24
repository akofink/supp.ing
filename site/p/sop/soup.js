// Alphabet soup. Letters that leave the bread swim in the wine. They can be
// stirred, and when the slice is lifted after a tear, the letters that sank come
// together as a line from the part that was lost.

const LIMIT = 40; // loose letters; the oldest go under as new ones arrive
const INK = '241, 220, 192';

// What the bowl says back, in the order it would rather say it.
const REPLIES = ['STAY A LITTLE', 'PULL UP A CHAIR', 'eat it while it is hot', 'something warm in a bowl', 'who is that across from you', 'THE LAMP IS LIT'];

export class Soup {
  // Positions are x in shares of the width, y in shares of the wine's depth.
  constructor(canvas, { still, say }) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.still = still;
    this.say = say;
    this.loose = [];
    this.line = null; // the gathered, or gathering, reply
    this.owed = null; // a reply waiting for the slice to be out of the way
    this.spoken = new Set();
    this.view = null;
    this.time = 0;
    this.restless = 0; // seconds of drifting left
    this.hidden = 0; // how far the bread standing in the wine covers what is under it
    this.block = null;
    this.drops = []; // wine thrown up by what falls in, in pixels
  }

  layout(view) {
    this.view = view;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(view.width * dpr);
    this.canvas.height = Math.round(view.height * dpr);
    this.dpr = dpr;
    this.draw();
  }

  // where a line is spoken, clear of the caption on a short screen
  get row() { return this.view.height < 520 ? 0.3 : 0.48; }

  get depth() { return this.view.height - this.view.water; }

  // One letter comes off a line of the slice, at x pixels along the surface.
  leach(text, x) {
    const letters = [...text.replace(/[^\p{L}]/gu, '')];
    if (!letters.length) return;
    this.add(letters[Math.floor(Math.random() * letters.length)], x / this.view.width, 0.08);
    this.restless = 6;
  }

  add(ch, x, y) {
    const out = Math.random() < 0.5 ? -1 : 1;
    this.loose.push({
      ch: ch.toUpperCase(),
      x: Math.min(0.97, Math.max(0.03, x)),
      y,
      vx: out * (0.01 + Math.random() * 0.06),
      vy: 0.02 + Math.random() * 0.12,
      a: (Math.random() - 0.5) * 2.4,
      va: (Math.random() - 0.5) * 0.6,
      phase: Math.random() * 7,
      size: 0.92 + Math.random() * 0.2,
      age: this.still.matches ? 9 : 0,
    });
    while (this.loose.length > LIMIT) this.loose.shift();
  }

  // A piece has sunk, taking these lines with it. x0..x1 is where it went in.
  sink(lost, x0, x1) {
    const { width } = this.view;
    const chars = [...lost.join('').replace(/[^\p{L}]/gu, '')];
    for (let i = 0; i < Math.min(26, chars.length); i++) {
      const ch = chars[Math.floor((i * chars.length) / Math.min(26, chars.length))];
      const x = (x0 + Math.random() * (x1 - x0)) / width;
      this.add(ch, x, 0.1 + Math.random() * 0.5);
      if (this.still.matches) Object.assign(this.loose.at(-1), this.scatter());
    }
    const reply = REPLIES.find((r) => lost.includes(r) && !this.spoken.has(r));
    if (reply) this.owed = reply;
    this.restless = 9;
    return reply?.toLowerCase();
  }

  // Somewhere clear of the slice and the words at the foot.
  scatter() {
    const x = 0.04 + Math.random() * 0.28;
    return { x: Math.random() < 0.5 ? x : 1 - x, y: 0.12 + Math.random() * 0.5 };
  }

  gather() {
    const text = this.owed.toUpperCase();
    this.spoken.add(this.owed);
    this.owed = null;
    this.release();
    const { g, view } = this;
    let size = Math.min(30, Math.max(17, view.width * 0.024));
    g.font = `${size}px SopAlfa`;
    const wide = g.measureText(text).width + text.length * size * 0.12;
    size *= Math.min(1, (view.width * 0.9) / wide);
    g.font = `${size}px SopAlfa`;
    const total = g.measureText(text).width + text.length * size * 0.12;
    let x = (view.width - total) / 2;
    const letters = [];
    [...text].forEach((ch, i) => {
      const w = g.measureText(ch).width + size * 0.12;
      if (ch !== ' ') {
        // borrow the same letter from the bowl if one is swimming
        const at = this.loose.findIndex((l) => l.ch === ch);
        const from = at >= 0 ? this.loose.splice(at, 1)[0] : { ...this.scatter(), a: (Math.random() - 0.5) * 3 };
        letters.push({ ch, fx: from.x, fy: from.y, fa: from.a, x: (x + w / 2) / view.width, wait: i * 0.05 + Math.random() * 0.25 });
      }
      x += w;
    });
    this.line = { letters, size, t: this.still.matches ? 9 : 0 };
    this.restless = 9;
    this.say(`In the wine, the letters that sank come together: ${text.toLowerCase()}.`);
  }

  // The gathered line lets go and its letters drift off.
  release() {
    if (!this.line) return;
    for (const l of this.line.letters) {
      this.add(l.ch, l.x, 0.5);
      Object.assign(this.loose.at(-1), {
        a: (Math.random() - 0.5) * 2.6,
        va: (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.6) * 0.5,
        age: 9,
      });
      if (this.still.matches) Object.assign(this.loose.at(-1), this.scatter());
    }
    this.line = null;
  }

  // A hand or pointer through the wine pushes what is near it.
  stir(x, y, dx, dy) {
    const { view } = this;
    if (!view || this.still.matches || y < view.water - 10) return;
    for (const l of this.loose) {
      const lx = l.x * view.width;
      const ly = view.water + l.y * this.depth;
      const near = 1 - Math.hypot(lx - x, ly - y) / 90;
      if (near <= 0) continue;
      l.vx += (dx / view.width) * near * 6;
      l.vy += (dy / this.depth) * near * 6;
      l.va += (Math.random() - 0.5) * near * 3;
      this.restless = Math.max(this.restless, 4);
    }
  }

  // Something heavy has gone in between x0 and x1.
  splash(x0, x1) {
    if (this.still.matches) return;
    const big = this.view.height / 900;
    for (let i = 0; i < 46; i++) {
      const x = x0 + Math.random() * (x1 - x0);
      const out = (x - (x0 + x1) / 2) / (x1 - x0);
      this.drops.push({ x, y: this.view.water, vx: (out * 260 + (Math.random() - 0.5) * 90) * big, vy: -(130 + Math.random() * 330) * big, r: (1.4 + Math.random() * 3.2) * Math.max(0.7, big) });
    }
    this.restless = Math.max(this.restless, 2);
  }

  // block: [left, right] pixels of bread standing in the wine, or null.
  step(dt, block) {
    let changed = false;
    if (this.owed && !block) { this.gather(); changed = true; }
    if (block && this.line) this.release();
    // letters under the bread are hidden by it, so its words stay clear
    const hiding = block ? 1 : 0;
    const was = this.hidden;
    this.hidden = Math.max(0, Math.min(1, this.hidden + (this.still.matches ? hiding - this.hidden : (hiding ? 4 : -2) * dt)));
    this.block = block ?? this.block;
    if (was !== this.hidden) this.restless = Math.max(this.restless, 0.5);
    const speaking = this.line && this.line.t < 9;
    if (this.still.matches) {
      // no drifting, but what has changed is still shown
      if (changed || was !== this.hidden) this.draw();
      return false;
    }
    if (this.restless <= 0 && !speaking) return false;
    this.restless -= dt;
    this.time += dt;
    if (this.line) this.line.t += dt;
    for (const d of this.drops) {
      d.vy += 1100 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    this.drops = this.drops.filter((d) => d.vy < 0 || d.y < this.view.water);
    for (const l of this.loose) {
      l.age += dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.a += l.va * dt;
      const drag = Math.exp(-dt * 0.9);
      l.vx *= drag;
      l.vy *= drag;
      l.va *= drag;
      if (l.x < 0.02 || l.x > 0.98) { l.vx *= -0.6; l.x = Math.min(0.98, Math.max(0.02, l.x)); }
      if (l.y < 0.07 || l.y > 0.68) { l.vy *= -0.6; l.y = Math.min(0.68, Math.max(0.07, l.y)); }
    }
    this.draw();
    return true;
  }

  draw() {
    const { g, view, time } = this;
    if (!view) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, view.width, view.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#4a0a1c';
    for (const d of this.drops) {
      g.beginPath();
      // drawn out along the way it is going
      g.ellipse(d.x, d.y, d.r, d.r * (1 + Math.min(1, Math.abs(d.vy) / 500)), Math.atan2(-d.vx, d.vy), 0, 7);
      g.fill();
    }
    const put = (ch, x, y, angle, size, alpha, afloat = 1) => {
      const bob = Math.sin(time * 1.6 + x * 0.05) * 1.6 * afloat;
      g.save();
      g.translate(x, y + bob);
      // lying on the surface, so seen a little foreshortened
      g.scale(1, 0.8);
      g.rotate(angle);
      g.font = `${size}px SopAlfa`;
      g.fillStyle = `rgba(10, 0, 4, ${alpha * 0.6})`;
      g.fillText(ch, 1.5, 3.5);
      g.fillStyle = `rgba(${INK}, ${alpha})`;
      g.fillText(ch, 0, 0);
      g.restore();
    };
    const base = Math.min(19, Math.max(13, view.width * 0.014));
    for (const l of this.loose) {
      const x = l.x * view.width;
      let alpha = Math.min(1, l.age / 1.2) * (0.62 - l.y * 0.35);
      if (this.hidden && this.block) {
        const inside = Math.min(x - this.block[0], this.block[1] - x);
        alpha *= 1 - this.hidden * Math.min(1, Math.max(0, (inside + 24) / 30));
      }
      // and they stand back from a line that is being spoken
      const y = view.water + l.y * this.depth;
      if (this.line) alpha *= Math.min(1, 0.15 + Math.max(0, Math.abs(y - view.water - this.row * this.depth) - 18) / 50);
      if (alpha > 0.01) put(l.ch, x, y, l.a, base * l.size, alpha);
    }
    if (!this.line) return;
    const row = this.row;
    for (const l of this.line.letters) {
      const k = Math.min(1, Math.max(0, (this.line.t - l.wait - 0.8) / 2.2));
      const e = k * k * (3 - 2 * k);
      put(l.ch, (l.fx + (l.x - l.fx) * e) * view.width, view.water + (l.fy + (row - l.fy) * e) * this.depth,
        l.fa * (1 - e), this.line.size * (0.65 + 0.35 * e), 0.45 + 0.5 * e, 1 - e);
    }
  }
}
