// Mouth noises, made on the spot. Nothing runs until the visitor turns sound on.
import { renderTake } from './voice.js';

let ctx = null, on = false, live = null, last = '';
const playing = new Set();

async function connect() {
  try {
    await ctx.audioWorklet.addModule(new URL('voice-worklet.js', import.meta.url));
    const node = new AudioWorkletNode(ctx, 'mouth-voice', { numberOfInputs: 0, outputChannelCount: [1] });
    node.connect(ctx.destination);
    live = node.port;
  } catch {
    // no worklet here: mouthfuls still play back, the live mouth stays quiet
    live = null;
  }
}

export const isOn = () => on;

export function toggle() {
  on = !on;
  if (on) {
    if (!ctx) { ctx = new AudioContext(); connect(); }
    ctx.resume();
  } else if (ctx) {
    stop();
    live?.postMessage({ set: { mode: 'idle', spread: .5, open: 0, slurp: false } });
    ctx.suspend();
  }
  last = '';
  return on;
}

export function update(mode, { spread, open }, slurp) {
  if (!on || !live) return;
  const set = { mode, spread: Math.round(spread * 50) / 50, open: Math.round(open * 50) / 50, slurp: !!slurp };
  const key = mode === 'idle' ? mode : JSON.stringify(set);
  if (key === last) return;
  last = key;
  live.postMessage({ set });
}

export function pop(size) {
  if (!on || !live) return;
  last = 'idle';
  live.postMessage({ snap: size });
}

// Say one recorded mouthful, `after` seconds from now.
export function say(take, { after = 0, pan = 0, level = 1, seed = 7 } = {}) {
  if (!on) return;
  const samples = renderTake(take, ctx.sampleRate, seed);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer;
  gain.gain.value = level;
  let out = src.connect(gain);
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    out = out.connect(p);
  }
  out.connect(ctx.destination);
  src.start(ctx.currentTime + after);
  playing.add(src);
  src.onended = () => playing.delete(src);
}

export function stop() {
  for (const src of playing) src.stop();
  playing.clear();
}
