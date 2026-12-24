// China, a ladle, chairs. All made here from noise and sine waves: no recordings.
// Off until asked for. hush() throws the whole audio graph away, so nothing already
// scheduled can be heard after it.
(() => {
  let ctx = null;
  let out = null;
  let noise = null;
  const button = document.getElementById('sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const some = (a, b) => a + Math.random() * (b - a);

  const label = () => { button.textContent = ctx ? 'Sound: on' : 'Sound: off'; };

  function wake() {
    ctx = new Audio();
    const limiter = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = .55;
    out.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function hush() {
    if (!ctx) return;
    out.disconnect();
    ctx.close();
    ctx = out = null;
    label();
  }

  // A gain that rises fast and dies away, wired to the output.
  function envelope(at, peak, attack, length) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
    g.connect(out);
    return g;
  }

  function tone(at, type, from, to, peak, length, attack = .003) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(envelope(at, peak, attack, length));
    osc.start(at);
    osc.stop(at + length + .05);
  }

  function hiss(at, filter, from, to, q, peak, length, attack = .004) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + length);
    src.connect(f).connect(envelope(at, peak, attack, length));
    src.start(at, Math.random() * .5);
    src.stop(at + length + .05);
  }

  const sounds = {
    // Porcelain rings on partials that do not agree with each other.
    china(at, loud = 1) {
      const f = some(900, 2100);
      [[1, .16, .5], [2.32, .09, .32], [4.25, .05, .2], [6.6, .025, .12]].forEach(([k, peak, length]) => tone(at, 'sine', f * k, f * k, peak * loud, length * some(.7, 1.2)));
      hiss(at, 'highpass', 4000, 4000, 1, .12 * loud, .03, .001);
    },
    thud(at, loud = 1) {
      tone(at, 'sine', some(105, 130), 42, .5 * loud, .24);
      hiss(at, 'lowpass', 420, 90, .7, .3 * loud, .14, .002);
    },
    ladle(at) {
      hiss(at, 'bandpass', 420, 1500, 3, .22, .85, .18);
      for (let i = 0; i < 9; i++) {
        const t = at + .08 + i * .075 + some(0, .04);
        const f = some(230, 520);
        tone(t, 'sine', f, f * 2.1, .07, .07, .008);
      }
      sounds.china(at + .92, .7);
    },
    // A chair dragged out: a low rasp that catches and slips.
    chair(at) {
      for (let t = 0; t < .5; t += some(.022, .048)) {
        tone(at + t, 'sawtooth', some(78, 118), some(60, 80), .05, .045, .004);
        hiss(at + t, 'bandpass', some(380, 720), 300, 5, .14, .05, .004);
      }
      sounds.thud(at + .56, .35);
    },
    splash(at) {
      hiss(at, 'bandpass', 2600, 700, 1.2, .18, .3);
      for (let i = 0; i < 4; i++) tone(at + .12 + i * some(.04, .1), 'sine', some(600, 900), some(1000, 1500), .04, .05, .005);
    },
    peas(at) {
      let t = at;
      for (let i = 0; i < 16; i++) {
        t += some(.012, .03) + i * .002;
        tone(t, 'triangle', some(1300, 2200), 900, .05 * (1 - i / 20), .03, .001);
      }
    },
    water(at) {
      hiss(at, 'bandpass', 900, 500, .8, .14, .5, .08);
      for (let i = 0; i < 6; i++) {
        const f = some(350, 800);
        tone(at + some(.02, .4), 'sine', f, f * 1.7, .05, .06, .006);
      }
    },
  };

  const play = (name, delay = 0, loud) => { if (ctx) sounds[name](ctx.currentTime + delay + .02, loud); };

  button.addEventListener('click', () => {
    if (ctx) { hush(); return; }
    if (!Audio) return;
    wake();
    label();
    play('china', 0, .8);
  });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  if (!Audio) button.hidden = true;

  window.Sound = {
    hush,
    // One course arriving: `lands` is when it hits the cloth, in seconds from now.
    course(i, course, lands) {
      if (!ctx) return;
      if (i === 0 || i === 4 || i === 8 || i === 11) play('chair', 0);
      if (i === 0) { play('ladle', .45); return; }
      for (let n = 0; n < Math.min(1 + i, 7); n++) play('china', lands - .2 + n * some(.04, .09), .35 + Math.random() * .4);
      play('thud', lands, .5 + Math.min(i, 9) * .07);
      play('china', lands + .01, 1);
      if (['soup', 'casserole', 'trifle'].includes(course.dish)) play('ladle', lands + .2);
      if (course.spill) play('splash', lands + .06);
      if (course.rolls) play('peas', lands + .1);
    },
    washed() {
      play('water');
      play('china', .42, .6);
    },
  };
})();
