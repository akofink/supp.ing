// Everything here is made on the spot, and only after the visitor asks for it.
let ac = null, out = null, on = false, drag = null, noise = null, lastStep = 0;
function setup() {
  ac = new AudioContext(); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.5; out.connect(comp).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const ok = () => on && ac && ac.state === 'running';
function tone(f0, f1, dur, { type = 'sine', vol = 0.3, at = 0, atk = 0.005 } = {}) {
  if (!ok()) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + atk); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(f0, f1, dur, { q = 2, vol = 0.3, at = 0, type = 'bandpass' } = {}) {
  if (!ok()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(a).connect(out); s.start(t); s.stop(t + dur + 0.02);
}
const ting = (f, vol = 0.16, at = 0) => { for (const [k, v] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) tone(f * k, f * k, 0.9 / k + 0.2, { vol: vol * v, at }); };
export const sound = {
  async toggle() { if (!ac) { try { setup(); } catch { return false; } } on = !on; if (on) { await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 400))]); ting(880); } else { this.pull(false); ac.suspend(); } return on; },
  wake() { if (on && ac && ac.state !== 'running') ac.resume(); },
  rest() { if (ac && on) ac.suspend(); },
  pull(go) {
    if (go && ok() && !drag) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 7; a.gain.value = 0.05; s.connect(b).connect(a).connect(out); s.start(); drag = { s, a }; }
    if (!go && drag) { try { drag.a.gain.setTargetAtTime(0, ac.currentTime, 0.03); drag.s.stop(ac.currentTime + 0.15); } catch { /* already gone */ } drag = null; }
  },
  step(phase) { const n = Math.floor(phase / Math.PI); if (n !== lastStep) { lastStep = n; tone(n % 2 ? 330 : 280, 140, 0.05, { vol: 0.13, type: 'triangle' }); } },
  grow(L) { tone(260 + L * 30, 760 + L * 90, 0.28, { type: 'triangle', vol: 0.2 }); ting(980 + L * 60, 0.14, 0.24); },
  shrink(n = 1) { for (let i = 0; i < n; i++) { tone(760 - i * 50, 260, 0.2, { type: 'triangle', vol: 0.16, at: i * 0.11 }); } },
  gasp() { hiss(700, 2400, 0.22, { vol: 0.2 }); },
  sup(L) { const d = 0.28 + L * 0.09; hiss(500, 2600, d, { q: 6, vol: 0.5 }); tone(190, 90, 0.14, { at: d + 0.05, vol: 0.3 }); },
  dip() { tone(300, 620, 0.09, { vol: 0.2 }); }, grab() { hiss(1800, 500, 0.12, { vol: 0.25 }); }, rap() { tone(900, 300, 0.06, { type: 'square', vol: 0.14 }); ting(1300, 0.1); },
  munch() { for (const a of [0, 0.2, 0.4]) hiss(1100, 500, 0.12, { at: a, vol: 0.25 }); },
  clonk(v = 1) { tone(170, 70, 0.22, { vol: 0.5 * v, type: 'triangle' }); hiss(400, 120, 0.12, { vol: 0.4 * v }); ting(420, 0.12 * v, 0.02); },
  crash() { hiss(3000, 700, 0.5, { vol: 0.4, q: 0.8 }); for (const [f, a] of [[2100, 0], [2800, 0.09], [1700, 0.2], [2400, 0.31]]) ting(f, 0.07, a); },
  door() { hiss(300, 90, 0.2, { vol: 0.6 }); tone(110, 50, 0.24, { vol: 0.5 }); },
  tada() { ting(660, 0.14); ting(880, 0.14, 0.13); },
  mutter(n) { const k = Math.min(9, Math.ceil(n / 5)); for (let i = 0; i < k; i++) tone(150 + Math.random() * 90, 120 + Math.random() * 60, 0.09, { type: 'sawtooth', vol: 0.045, at: i * 0.085 }); },
};
