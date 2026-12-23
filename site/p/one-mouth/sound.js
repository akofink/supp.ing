// Whispered mouth noises, made on the spot. Nothing runs until the visitor turns sound on.
let ctx = null, on = false, noise, hiss, hissGain, f1, f2, voiceGain, drip = 0;

function build() {
  ctx = new AudioContext();
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = noise; src.loop = true;

  hiss = ctx.createBiquadFilter(); hiss.type = 'bandpass'; hiss.frequency.value = 6400; hiss.Q.value = 1.4;
  hissGain = ctx.createGain(); hissGain.gain.value = 0;
  src.connect(hiss).connect(hissGain).connect(ctx.destination);

  voiceGain = ctx.createGain(); voiceGain.gain.value = 0;
  f1 = ctx.createBiquadFilter(); f2 = ctx.createBiquadFilter();
  for (const [filter, level] of [[f1, 1], [f2, .6]]) {
    filter.type = 'bandpass'; filter.Q.value = 9;
    const g = ctx.createGain(); g.gain.value = level;
    src.connect(filter).connect(g).connect(voiceGain);
  }
  voiceGain.connect(ctx.destination);
  src.start();
}

export function toggle() {
  on = !on;
  if (on) { if (!ctx) build(); ctx.resume(); }
  else if (ctx) ctx.suspend();
  return on;
}

// A wet bubble: a very short rising chirp.
function bubble(level) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  const base = 280 + Math.random() * 520;
  o.frequency.setValueAtTime(base, t);
  o.frequency.exponentialRampToValueAtTime(base * 2.2, t + .045);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + .006);
  g.gain.exponentialRampToValueAtTime(.001, t + .06);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + .07);
}

export function update(phase, { spread, open }, slurping) {
  if (!on) return;
  const t = ctx.currentTime;
  hissGain.gain.setTargetAtTime(phase === 's' ? .11 : phase === 'vowel' && slurping ? .05 : 0, t, .03);
  f1.frequency.setTargetAtTime(280 + open * 620, t, .03);
  f2.frequency.setTargetAtTime(700 + spread * 1700, t, .03);
  const flutter = slurping ? .4 + .6 * Math.abs(Math.sin(t * 38)) : 1;
  voiceGain.gain.setTargetAtTime(phase === 'vowel' ? 1.5 * flutter : 0, t, .02);
  if (phase !== 'idle' && t > drip) {
    bubble(slurping ? .1 : .035);
    drip = t + (slurping ? .03 : .09) + Math.random() * .12;
  }
}

// Lips closing: everything stops dead, then a small wet pop.
export function pop(size) {
  if (!on) return;
  const t = ctx.currentTime;
  for (const g of [hissGain, voiceGain]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); }
  const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; lp.type = 'lowpass'; lp.frequency.value = 1500;
  g.gain.setValueAtTime(.35 + size * .4, t + .05);
  g.gain.exponentialRampToValueAtTime(.001, t + .09);
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(t + .05); src.stop(t + .1);
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.frequency.setValueAtTime(210, t + .05);
  o.frequency.exponentialRampToValueAtTime(60, t + .14);
  og.gain.setValueAtTime(.3 + size * .3, t + .05);
  og.gain.exponentialRampToValueAtTime(.001, t + .16);
  o.connect(og).connect(ctx.destination);
  o.start(t + .05); o.stop(t + .18);
}
