// A small mouth made of arithmetic: folds that buzz, a tract with three moving resonances,
// breath, spit and lips. No browser objects in here, so the same code plays live,
// replays a mouthful and can be measured offline.

export const FRAME = 95;                 // ms between recorded mouth shapes

// Where each vowel sits for the hands (spread, open) and in the throat (F1, F2, F3 in Hz).
const VOWELS = [
  { at: [.92, .30], f: [400, 2000, 2650], gain: 1.1 },   // sip
  { at: [.88, .82], f: [720, 1720, 2500], gain: .95 },   // sap
  { at: [.30, .85], f: [720, 1060, 2500], gain: .8 },    // sop
  { at: [.08, .34], f: [320, 870, 2250], gain: 1.15 },   // soup
  { at: [.50, .36], f: [620, 1200, 2500], gain: .9 },    // sup
  { at: [.50, .70], f: [640, 1190, 2450], gain: .9 },    // still sup, further down
];

export function formantsAt(spread, open) {
  const f = [0, 0, 0];
  let gain = 0, sum = 0;
  for (const v of VOWELS) {
    const d = (spread - v.at[0]) ** 2 + (open - v.at[1]) ** 2;
    const w = 1 / (d * d + 1e-6);
    for (let i = 0; i < 3; i++) f[i] += v.f[i] * w;
    gain += v.gain * w;
    sum += w;
  }
  return { f: f.map((x) => x / sum), gain: gain / sum };
}

// A two-pole resonance. Unit gain at 0 Hz when in cascade, unit gain at its peak when alone.
function resonator(sr, peak = false) {
  let a = 1, b = 0, c = 0, y1 = 0, y2 = 0;
  return {
    set(freq, width) {
      const r = Math.exp(-Math.PI * width / sr), w = 2 * Math.PI * Math.min(freq, sr * .45) / sr;
      b = 2 * r * Math.cos(w);
      c = -r * r;
      a = peak ? (1 - r * r) * Math.sin(w) : 1 - b - c;
    },
    run(x) {
      const y = a * x + b * y1 + c * y2;
      y2 = y1; y1 = y;
      return y;
    },
  };
}

export function createVoice(sr, seed = 7) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const noise = () => rnd() * 2 - 1;
  const glide = (ms) => 1 - Math.exp(-1 / (sr * ms / 1000));

  const F = [0, 1, 2, 3, 4].map(() => resonator(sr));
  const airA = resonator(sr, true), airB = resonator(sr, true);
  const hissA = resonator(sr, true), hissB = resonator(sr, true), draw = resonator(sr, true), gurgle = resonator(sr, true);
  let want = { mode: 'idle', spread: .5, open: 0, slurp: false, press: 1 };
  let press = 1;
  let f1 = 500, f2 = 1300, f3 = 2500, gain = 1;
  let voice = 0, hiss = 0, phase = 0, period = 1, jitter = 1, shimmer = 1, vowelTime = 0, sTime = 0;
  let drift = .5, driftTo = .5, driftIn = 0, lastD = 0;
  let wobble = 0, wobbleTo = 0, wobbleIn = 0, flow = 0, prevNoise = 0, lastFlow = 0;
  let closing = -1, burst = null, t = 0, k = 0;
  const grains = [];   // bubbles and clicks: damped, gliding sines
  const lowA = glide(.09);
  let low = 0;

  // a short wet sound, `after` seconds from now
  function grain(after, freq, rise, decay, amp) {
    grains.push({ wait: Math.round(after * sr), ph: 0, freq, mul: Math.pow(rise, 1 / (decay * sr * 3)), env: amp, fall: Math.exp(-1 / (decay * sr)), age: 0 });
  }

  function control() {
    const { mode, spread, open } = want;
    const target = formantsAt(spread, open);
    let [a, b, c] = target.f;
    if (want.slurp) { a = 480; b = 1350; c = 1750; }       // tongue curled back for the r
    if (closing >= 0) { a = 220; b *= .62; c *= .84; }     // lips on their way shut pull every resonance down
    const g = glide(closing >= 0 ? 14 : 24) * 32;
    f1 += (a - f1) * Math.min(1, g);
    f2 += (b - f2) * Math.min(1, g);
    f3 += (c - f3) * Math.min(1, g);
    gain += (target.gain - gain) * Math.min(1, g);
    // no throat holds quite still
    const sway = 1 + (drift - .5) * .07;
    F[0].set(f1 * sway, 90);
    F[1].set(f2 * (2 - sway), 110);
    F[2].set(f3 * sway, 170);
    F[3].set(3500, 250);
    F[4].set(4500, 320);
    airA.set(f2 * sway, 260);
    airB.set(4100 + spread * 600, 1400);
    hissA.set(5400 + spread * 1500, 1100);
    hissB.set(7600 + spread * 900, 2400);
    draw.set(2300 + spread * 500, 700);
    gurgle.set(900 + 500 * wobble, 220);

    // saliva: an uneven flutter, bubbles in the stream
    if (mode === 's' || (mode === 'vowel' && want.slurp)) {
      const p = 32 / sr;
      if (mode === 's') {
        if (rnd() < p * 9) grain(0, 500 + rnd() * 900, 1.7, .006 + rnd() * .012, .05 + rnd() * .09);
        if (rnd() < p * 7) grain(0, 1800 + rnd() * 2600, 1, .0008, .05 + rnd() * .12);
      } else {
        if (rnd() < p * 34) grain(0, 350 + rnd() * 1100, 2.2, .005 + rnd() * .011, .09 + rnd() * .17);
      }
    } else if (mode === 'vowel' && vowelTime < .12 && rnd() < 32 / sr * 16) {
      grain(0, 1400 + rnd() * 2000, 1, .0007, .08);        // lips unsticking
    }
  }

  return {
    set(state) {
      if (state.mode === 's' && want.mode !== 's') { sTime = 0; closing = -1; }
      if (state.mode === 'vowel' && want.mode !== 'vowel') {
        vowelTime = 0; closing = -1;
        const tg = formantsAt(state.spread, state.open);
        [f1, f2, f3] = [260, tg.f[1] * .75, tg.f[2] * .9];   // the lips come apart into the vowel
        gain = tg.gain;
      }
      want = { ...state };
    },

    // lips shut: the sound stops, a beat of held breath, then the wet release
    snap(size = .5) {
      closing = 0;
      burst = { at: Math.round(sr * .11), size };
      want = { ...want, mode: 'idle' };
    },

    render(out, from = 0, to = out.length) {
      for (let n = from; n < to; n++, k++) {
        if (k % 32 === 0) control();
        const { mode, slurp } = want;
        const shut = closing >= 0 ? Math.max(0, 1 - closing / (sr * .045)) : 1;
        voice += ((mode === 'vowel' ? 1 : 0) - voice) * glide(mode === 'vowel' ? 28 : 14);
        hiss += ((mode === 's' ? 1 : 0) - hiss) * glide(mode === 's' ? 45 : 18);
        if (closing >= 0) closing++;
        press += ((want.press ?? 1) - press) * glide(9);

        if (--wobbleIn <= 0) { wobbleTo = rnd(); wobbleIn = sr * (.012 + rnd() * .03); }
        wobble += (wobbleTo - wobble) * glide(7);
        if (--driftIn <= 0) { driftTo = rnd(); driftIn = sr * (.09 + rnd() * .14); }
        drift += (driftTo - drift) * glide(55);

        const white = noise();
        const bright = white - prevNoise;          // tilt towards the top
        prevNoise = white;
        let x = 0;

        // the folds: a breathy pulse whose pitch starts high and settles
        if (voice > .0005) {
          vowelTime += 1 / sr;
          const f0 = (138 + (1 - want.open) * 34 + want.spread * 18) * (1 + .16 * Math.exp(-vowelTime / .16) - .1 * Math.min(1, vowelTime / 2.4))
            * (1 + .012 * Math.sin(vowelTime * 29)) * jitter;
          phase += f0 / sr / period;
          if (phase >= 1) { phase -= 1; jitter = 1 + (rnd() - .5) * .03; shimmer = 1 + (rnd() - .5) * .16; }
          const open = .64;
          const g = phase < open ? (() => { const u = phase / open; return u * u * (1 - u) * 6.75; })() : 0;
          const d = (g - flow) * sr / f0 / 7;      // the change in airflow is what radiates
          flow = g;
          let src = (d + (d - lastD) * 2.4) * shimmer + white * (.04 + .1 * g);
          lastD = d;
          if (slurp) src = src * .5 + white * .2;
          for (const r of F) src = r.run(src);
          const flutter = slurp ? .25 + 1.1 * wobble * Math.abs(Math.sin(2 * Math.PI * 27 * t)) : 1;
          x += src * voice * shut * gain * press * flutter * (slurp ? .3 : .18) * (.86 + .28 * drift);
          // breath that leaks round the voice, strongest while the folds are apart
          x += (airA.run(white) * .09 + airB.run(white) * .05) * voice * shut * (.45 + g);
          if (slurp) x += gurgle.run(white) * voice * shut * wobble * 1.6;
        }

        // the s: air drawn in past the teeth, bright, restless and a little wet
        if (hiss > .0005) {
          sTime += 1 / sr;
          const swell = (.55 + .45 * Math.min(1, sTime / .5)) * (.62 + .76 * wobble);
          x += (hissA.run(white) * .78 + hissB.run(bright) * .38 + draw.run(white) * .13 * (1.2 - wobble)) * hiss * shut * swell * .4;
        }

        // the wet snap
        if (burst && burst.at-- <= 0) {
          const { size } = burst;
          burst = null;
          closing = -1;
          voice = hiss = 0;
          for (const r of F) r.set(500, 90);
          // lips peel apart in little sticky steps, then the cavity pops
          for (let i = 0; i < 5; i++) grain(i * .0028 + rnd() * .002, 900 + rnd() * 2600, .8, .0009, (.12 + rnd() * .14) * (.6 + size));
          grain(.009, 330 - size * 80, .55, .016 + size * .012, .26 + size * .24);
          grain(.009, 1050, .7, .004, .14);
          grain(.085 + rnd() * .05, 700 + rnd() * 500, 2.1, .01, .05 + size * .07);   // one drop left behind
          low = 1;
        }
        if (low > .001) {                             // a puff of air after the release
          lastFlow += (white - lastFlow) * lowA;
          x += lastFlow * low * low * .6;
          low *= .9972;
        }

        for (let i = grains.length - 1; i >= 0; i--) {
          const gr = grains[i];
          if (gr.wait > 0) { gr.wait--; continue; }
          gr.ph += 2 * Math.PI * gr.freq / sr;
          gr.freq *= gr.mul;
          x += Math.sin(gr.ph) * gr.env * Math.min(1, gr.age++ / (sr * .0006));
          gr.env *= gr.fall;
          if (gr.env < .0008) grains.splice(i, 1);
        }

        t += 1 / sr;
        out[n] = Math.tanh(x * 1.1) * .9;
      }
    },
  };
}

// The longest a mouthful is played back for.
export const S_LIMIT = 4000, V_LIMIT = 96;

// Said back, the jaw chews once for every letter: 0.55 as a letter starts, 1 in its middle.
export function chew(vowelMs) {
  const phase = (((vowelMs - FRAME) / (2 * FRAME)) % 1 + 1) % 1;
  return .55 + .45 * Math.sin(Math.PI * phase) ** .6;
}

// A mouthful {s: ms of s, v: ms of vowel, frames: [[spread, open]...], slurp, peak} as samples.
export function renderTake(take, sr, seed = 7) {
  const sMs = Math.min(S_LIMIT, take.s), vMs = Math.min(V_LIMIT * FRAME, take.v);
  const end = sMs + vMs;
  const out = new Float32Array(Math.ceil((end + 520) / 1000 * sr));
  const voice = createVoice(sr, seed);
  const step = Math.round(sr * .01);
  const spread = take.frames[0]?.[0] ?? .5;
  let snapped = false;
  for (let n = 0; n < out.length; n += step) {
    const ms = n / sr * 1000;
    if (ms < sMs) voice.set({ mode: 's', spread, open: 0, slurp: false });
    else if (ms < end && take.frames.length) {
      const [sp, op] = take.frames[Math.min(take.frames.length - 1, Math.floor((ms - sMs) / FRAME))];
      const bite = chew(ms - sMs);
      voice.set({ mode: 'vowel', spread: sp, open: op * (.7 + .3 * bite), slurp: take.slurp, press: bite });
    } else if (!snapped) { snapped = true; voice.snap(take.peak); }
    voice.render(out, n, Math.min(out.length, n + step));
  }
  return out;
}
