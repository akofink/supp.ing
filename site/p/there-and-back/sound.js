// Off until asked for. Everything is made here: water from noise, the rest from short tones.
let ac, out, surf, gain, later;
export const sound = {
  on: false, asleep: false,
  rest(yes) { this.asleep = yes; this.settle(); },
  settle() { // nothing runs in a hidden tab, behind the cloth, or once it is turned off
    if (!ac) return; clearTimeout(later);
    if (this.on && !this.asleep) ac.resume().catch(() => {}); else later = setTimeout(() => ac.suspend().catch(() => {}), document.hidden ? 0 : 350);
  },
  toggle() {
    this.on = !this.on;
    if (this.on && !ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.connect(ac.destination);
      const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0);
      let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = b; }
      const s = ac.createBufferSource(); s.buffer = n; s.loop = true;
      surf = ac.createBiquadFilter(); surf.type = 'lowpass'; surf.frequency.value = 420; gain = ac.createGain(); gain.gain.value = 0.12;
      s.connect(surf); surf.connect(gain); gain.connect(out); s.start();
    }
    if (ac) { this.settle(); out.gain.setTargetAtTime(this.on ? 0.8 : 0, ac.currentTime, 0.08); }
    return this.on;
  },
  water(push) { if (this.on && ac) { gain.gain.setTargetAtTime(0.1 + push * 0.5, ac.currentTime, 0.2); surf.frequency.setTargetAtTime(380 + push * 900, ac.currentTime, 0.2); } },
  tone(f, to, len, type = 'triangle', v = 0.16, late = 0) {
    if (!this.on || this.asleep || !ac) return;
    const t = ac.currentTime + late, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  },
  stitch() { this.tone(900 + Math.random() * 500, 320, 0.05, 'triangle', 0.05); },
  thud() { this.tone(170, 70, 0.14, 'sine', 0.3); },
  splash() { this.tone(520, 90, 0.24, 'sine', 0.2); this.tone(260, 1100, 0.12, 'sine', 0.08, 0.09); },
  climb() { this.tone(280, 620, 0.13, 'sine', 0.12); },
  gull() { this.tone(1250, 760, 0.2, 'sawtooth', 0.05); this.tone(1150, 700, 0.26, 'sawtooth', 0.05, 0.24); },
  deep() { this.tone(70, 118, 1.6, 'sine', 0.35); },
  spoon() { this.tone(1900, 1850, 0.5, 'sine', 0.05); },
};
