// Not Yet: a bowl that cools in real time. Restraint is the only skill.
(() => {
  'use strict';

  // Seconds of patience at which each word has fully surfaced. [time, text, line]
  const WORDS = [ // a quick first sentence, then longer and longer between
    [5, 'SOMEONE', 0], [7, 'MADE', 0], [8.5, 'THIS', 0],
    [10.5, 'WHILE', 1], [12, 'YOU', 1], [13.5, 'WERE', 1],
    [16, 'SOMEWHERE', 2], [19, 'ELSE.', 2],
    [31, 'THEY', 3], [37, 'LIFTED', 3], [44, 'A SPOON,', 3],
    [57, 'BLEW', 4], [63, 'ON IT,', 4],
    [78, 'TASTED,', 5], [90, 'ADDED', 5], [97, 'SALT,', 5],
    [122, 'AND', 6], [134, 'WOULD', 6], [141, 'NOT', 6], [149, 'START', 6],
    [166, 'WITHOUT', 7], [180, 'YOU.', 7],
  ];
  const TURN = 17;              // index where the cold line departs from the warm one
  const COLD_WORDS = ['FINALLY', 'STARTED'];
  const READY = 186;            // seconds of patience before it can be sipped
  const SKIN_FROM = 420;        // a film begins
  const COLD = 720;             // skinned over, and the last line has changed
  const NEW_EVENING = 8 * 3600; // after this long it is a fresh bowl
  const RISE = 4;               // seconds a word spends coming up
  const KEY = 'supping.not-yet.v1';
  const SIPPED_LEVEL = 0.875;  // what is left after one spoonful

  const $ = (id) => document.getElementById(id);
  const sign = $('sign'), bowl = $('bowl'), soup = $('soup'), steam = $('steam'), spoon = $('spoon');
  const sipBtn = $('sip'), blowBtn = $('blow'), headL = $('headL'), headR = $('headR');
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reducedQuery.matches;
  sign.hidden = false;

  // ---------- what the bowl remembers ----------
  const params = new URLSearchParams(location.search);
  const preview = params.has('age'); // ?age=200 looks ahead without saving anything
  const fresh = () => ({ served: Date.now(), blown: 0, rewind: 0, sipped: 0, sippedCold: false, chips: [], seen: Date.now() });
  let st = fresh();
  let returnedAfter = 0;
  if (!preview) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && Number.isFinite(saved.served) && !params.has('fresh')) {
        if (Date.now() - saved.served < NEW_EVENING * 1000) {
          st = Object.assign(fresh(), saved);
          returnedAfter = (Date.now() - saved.seen) / 1000;
        } else st.chips = saved.chips || [];
      }
    } catch { /* storage unavailable: the bowl simply starts over */ }
  } else st.served = Date.now() - Math.max(0, Number(params.get('age')) || 0) * 1000;

  const save = () => {
    if (preview) return;
    st.seen = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ignore */ }
  };
  save();

  const coolTime = () => (Date.now() - st.served) / 1000 + st.blown;
  const patience = () => {
    const p = coolTime() - st.rewind;
    return coolTime() >= COLD ? Math.max(p, READY) : Math.max(0, p);
  };
  const mode = () => st.sipped ? 'sipped' : coolTime() >= COLD ? 'cold' : patience() >= READY ? 'ready' : 'hot';

  // ---------- colour of the soup as it cools ----------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const PALETTE = [ // cooling seconds: dark, base, cloud, crest
    [0, '#cf1408', '#f2390f', '#ff7a12', '#ffc22e'],
    [80, '#ad150c', '#da3315', '#f2681b', '#fb9b32'],
    [190, '#8c2112', '#b83a1c', '#cf5f28', '#dc8040'],
    [420, '#742619', '#933a27', '#a55136', '#b26848'],
    [720, '#66302a', '#7b4035', '#8a5044', '#955d50'],
  ].map((r) => [r[0], r.slice(1).map(hex)]);
  const colours = (t) => {
    let i = 0;
    while (i < PALETTE.length - 2 && t > PALETTE[i + 1][0]) i++;
    const [a, ca] = PALETTE[i], [b, cb] = PALETTE[i + 1];
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return ca.map((c, j) => c.map((v, n) => v + (cb[j][n] - v) * k));
  };
  const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
  const heatAt = (t) => Math.exp(-t / 125);
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  // ---------- lettering, drawn once into a texture the broth can disturb ----------
  const TS = 1024;
  const textCanvas = document.createElement('canvas');
  textCanvas.width = textCanvas.height = TS;
  const tc = textCanvas.getContext('2d', { willReadFrequently: true });
  const shown = WORDS.map(() => 0);       // how far up each word is, 0..1
  const coldShown = COLD_WORDS.map(() => 0);
  let finalShown = 0, textSig = '', layout = null, coldSince = 0;

  const font = (px) => `${px}px "League Gothic", "Oswald", "Arial Narrow", sans-serif`;
  function layoutWords() {
    const lines = [];
    WORDS.forEach((w, i) => (lines[w[2]] ||= []).push(i));
    let size = 150, rows;
    for (; size > 60; size -= 2) {
      tc.font = font(size);
      const lh = size * 0.99, gap = size * 0.2;
      rows = lines.map((ids, n) => {
        const y = TS / 2 + (n - (lines.length - 1) / 2) * lh;
        const widths = ids.map((i) => tc.measureText(WORDS[i][1]).width);
        const total = widths.reduce((a, b) => a + b, 0) + gap * (ids.length - 1);
        const reach = Math.abs(y - TS / 2) + lh * 0.34;
        const chord = 2 * Math.sqrt(Math.max(0, (TS * 0.47) ** 2 - reach ** 2));
        return { ids, y, widths, total, gap, chord, lh };
      });
      if (rows.every((r) => r.total <= r.chord)) break;
    }
    const boxes = [];
    rows.forEach((r) => {
      let x = TS / 2 - r.total / 2;
      r.ids.forEach((i, k) => {
        boxes[i] = { x: x + r.widths[k] / 2, y: r.y, w: r.widths[k] + r.gap, h: r.lh };
        x += r.widths[k] + r.gap;
      });
    });
    // the two cold words share the room of "WOULD NOT START"
    const row = rows[6];
    tc.font = font(size);
    const cw = COLD_WORDS.map((w) => tc.measureText(w).width);
    const andW = row.widths[0];
    const total = andW + cw[0] + cw[1] + row.gap * 2;
    const squeeze = Math.min(1, row.chord / total);
    let x = TS / 2 - total * squeeze / 2;
    const andCold = { x: x + andW * squeeze / 2, y: row.y, w: (andW + row.gap) * squeeze, h: row.lh };
    x += (andW + row.gap) * squeeze;
    const cold = cw.map((w) => {
      const box = { x: x + w * squeeze / 2, y: row.y, w: (w + row.gap) * squeeze, h: row.lh, squeeze };
      x += (w + row.gap) * squeeze;
      return box;
    });
    layout = { size, boxes, cold, andCold };
    textSig = '';
  }

  function drawWord(text, box, e) {
    if (e <= 0.004) return;
    // blue channel: how far up this patch is. red channel: the letters.
    tc.globalCompositeOperation = 'lighter';
    tc.fillStyle = `rgb(0,0,${Math.round(e * 255)})`;
    tc.fillRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h);
    tc.fillStyle = '#f00';
    tc.save();
    tc.translate(box.x, box.y + layout.size * 0.04);
    tc.scale(box.squeeze || 1, 1);
    tc.fillText(text, 0, 0);
    tc.restore();
  }

  function drawText(finalText) {
    const sig = [...shown, ...coldShown, finalShown].map((v) => Math.round(v * 200)).join() + finalText;
    if (sig === textSig) return false;
    textSig = sig;
    tc.globalCompositeOperation = 'source-over';
    tc.fillStyle = '#000';
    tc.fillRect(0, 0, TS, TS);
    tc.textAlign = 'center';
    tc.textBaseline = 'middle';
    tc.font = font(layout.size);
    const turned = coldShown[0] > 0;
    const poem = 1 - smooth(0, 0.6, finalShown);
    WORDS.forEach((w, i) => {
      const box = i === TURN - 1 && coolTime() >= COLD && !st.sipped ? layout.andCold : layout.boxes[i];
      drawWord(w[1], box, shown[i] * poem);
    });
    COLD_WORDS.forEach((w, i) => drawWord(w, layout.cold[i], coldShown[i] * poem));
    if (finalShown > 0) {
      const parts = finalText.split(' ');
      const size = parts.length > 1 ? 290 : 350;
      tc.font = font(size);
      parts.forEach((p, i) => drawWord(p, { x: TS / 2, y: TS / 2 + (i - (parts.length - 1) / 2) * size * 0.93, w: TS * 0.9, h: size * 0.93 }, smooth(0.45, 1, finalShown)));
    }
    return true;
  }

  // ---------- the broth ----------
  const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uText;
uniform float uBubbles, uTime, uPhase, uSkin, uWind, uFlash, uNumb, uLevel, uPx;
uniform vec2 uWindDir, uDrift;
uniform vec3 uRipple, uScoop;
uniform vec3 uDark, uBase, uCloud, uCrest;

float hash(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p+34.345); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p+19.19)); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 3.1; a *= 0.5; }
  return s/0.9375;
}
float band(float x, float at){ return smoothstep(at-uPx*2.2, at+uPx*2.2, x); }
float letters(vec2 t){ return texture2D(uText, t).r; }

void main(){
  vec2 p = v;                          // -1..1, y up
  float r = length(p);
  // breath: ripples run across from the blower's side
  float wave = sin(dot(p, uWindDir)*34.0 - uTime*20.0 + noise(p*5.0)*3.0);
  float gust = uWind * smoothstep(1.5, 0.1, length(p + uWindDir*0.75));
  p += uWindDir * gust * 0.022 * wave;

  vec2 q = p*1.5 - uDrift;
  vec2 warp = vec2(fbm(q + vec2(0.0, uPhase*0.21)), fbm(q + vec2(5.2, 1.3) - vec2(uPhase*0.17, 0.0))) - 0.5;
  vec2 w = p + warp*0.85;
  float ragged = fbm(w*5.5 + uPhase*0.13) - 0.5;

  // blooms well up from below, spread, and sink
  float bloom = 0.0;
  for (int i = 0; i < 9; i++){
    float fi = float(i);
    float c = uPhase*0.085 + fi*0.618;
    float k = floor(c), f = fract(c);
    vec2 centre = (hash2(vec2(fi*7.0, k)) - 0.5)*1.65 + uDrift*0.15*f;
    float rad = 0.04 + sqrt(f)*0.46;
    float d = length(w - centre) + ragged*0.27;
    float body = smoothstep(rad, rad*0.25, d);
    bloom = max(bloom, body * smoothstep(0.0, 0.12, f) * (1.0 - f*f));
  }
  float h = fbm(w*2.4 - uPhase*0.06)*0.72 + bloom*0.62;

  vec3 col = uDark;
  col = mix(col, uBase, band(h, 0.34));
  col = mix(col, uCloud, band(h, 0.60));
  col = mix(col, uCrest, band(h, 0.86));

  // bubbles swell, burst, and grow rarer as it cools
  for (int i = 0; i < 7; i++){
    float fi = float(i);
    float c = uTime*(0.23 + fi*0.017) + fi*0.37;
    float k = floor(c), f = fract(c);
    if (hash(vec2(k, fi*3.1)) > uBubbles) continue;
    vec2 at = (hash2(vec2(k, fi)) - 0.5)*1.45;
    float d = length(p - at);
    float size = 0.022 + hash(vec2(fi, k))*0.038;
    if (f < 0.72){
      float rr = size*smoothstep(0.0, 0.72, f);
      col = mix(col, uCloud, 1.0 - smoothstep(rr-uPx, rr+uPx, d));
      col = mix(col, uCrest*1.12, 1.0 - smoothstep(0.006, 0.006+uPx*2.0, abs(d - rr)));
      col = mix(col, vec3(1.0,0.95,0.82), 1.0 - smoothstep(rr*0.2, rr*0.2+uPx*2.0, length(p - at - vec2(-rr, rr)*0.4)));
    } else {
      float o = (f - 0.72)/0.28;
      col = mix(col, uCrest*1.12, (1.0 - smoothstep(0.004, 0.004+uPx*2.0, abs(d - size*(1.0+o*1.7))))*(1.0-o));
    }
  }

  // meniscus
  col = mix(col, uDark*0.72, smoothstep(uLevel-0.045-uPx, uLevel-0.045+uPx, r));
  col = mix(col, uCrest, (1.0-smoothstep(0.004, 0.012, abs(r - (uLevel-0.045))))*0.55);
  col = mix(col, col*1.22 + 0.03, gust*band(wave, 0.86)*0.8);

  // the skin, closing in from the edge
  float skin = 0.0;
  if (uSkin > 0.0){
    float edge = r + fbm(v*3.3)*0.55 - 0.27;
    skin = smoothstep(-0.02, 0.02, edge - (1.12 - uSkin*1.45));
    vec2 s = v*2.1 + vec2(fbm(v*1.6), fbm(v*1.6+7.0))*1.7;
    float ridge = abs(noise(s*1.35) - 0.5) + abs(noise(s*3.1+4.0) - 0.5)*0.25;
    float crease = 1.0 - smoothstep(0.012, 0.034, ridge);
    float lit = 1.0 - smoothstep(0.05, 0.075, ridge);
    vec3 film = mix(vec3(0.74,0.51,0.41), vec3(0.79,0.57,0.46), band(fbm(v*1.7+2.0), 0.52));
    film = mix(film, vec3(0.85,0.64,0.52), lit*(1.0-crease));
    film = mix(film, vec3(0.62,0.39,0.31), crease);
    col = mix(col, film, skin*mix(0.72, 1.0, smoothstep(0.7, 1.0, uSkin)));
  }

  // lettering, rising out of the broth
  vec2 t = vec2(v.x, -v.y)*0.5 + 0.5;
  float up = texture2D(uText, t).b;
  float deep = 1.0 - up;
  vec2 bend = warp*(deep*deep*0.085 + uNumb*0.016) + uWindDir*gust*wave*0.004;
  bend += vec2(sin(t.y*46.0 + uTime*3.0), cos(t.x*41.0 - uTime*2.3))*(deep*0.006 + uNumb*0.005);
  bend += vec2(fbm(v*4.0)-0.5, fbm(v*4.0+9.0)-0.5)*skin*0.012;
  vec2 tb = t + bend;
  float blur = deep*0.011 + uNumb*0.003;
  float a = letters(tb)*0.4 + (letters(tb+vec2(blur, blur*0.6)) + letters(tb-vec2(blur, blur*0.6)) + letters(tb+vec2(-blur*0.6, blur)) + letters(tb-vec2(-blur*0.6, blur)))*0.15;
  if (up > 0.003){
    float surf = smoothstep(0.62, 0.98, up);
    float halo = 0.0;
    for (int i = 0; i < 8; i++){
      float an = float(i)*0.7854;
      halo = max(halo, letters(tb + vec2(cos(an), sin(an))*0.0075));
    }
    float shade = letters(tb - vec2(0.008, 0.010));
    vec3 ink = vec3(0.16, 0.02, 0.01);
    vec3 ghost = mix(vec3(1.0,0.86,0.62), vec3(0.25,0.08,0.05), skin);
    col = mix(col, ghost, clamp(a*smoothstep(0.0, 0.7, up)*0.8, 0.0, 1.0)*(1.0-surf));
    col = mix(col, ink, max(halo*0.7, shade)*surf*0.85*(1.0 - skin));
    vec3 face = mix(vec3(0.99,0.97,0.92), vec3(0.13,0.02,0.01), skin);
    col = mix(col, vec3(0.98,0.88,0.80), halo*surf*skin*0.92);
    col = mix(col, face, a*surf);
  }

  // the spoon's ripple
  if (uRipple.z < 2.5){
    float d = length(v - uRipple.xy) - uRipple.z*0.8;
    float ring = (1.0 - smoothstep(0.012, 0.022, abs(d))) + (1.0 - smoothstep(0.006, 0.014, abs(d+0.11)));
    col = mix(col, uCrest*1.15, ring*(1.0 - uRipple.z/2.5)*0.8);
  }

  col = mix(col, vec3(1.0, 0.93, 0.72), uFlash);

  // where the spoon went in: through the skin, if there is one
  if (uScoop.z > 0.0 && uSkin > 0.0){
    float d = length(v - uScoop.xy*0.745) + (noise(v*11.0) - 0.5)*0.05;
    float hole = (1.0 - smoothstep(0.115-uPx*2.0, 0.115+uPx*2.0, d))*uScoop.z;
    float lip = (1.0 - smoothstep(0.015, 0.022, abs(d - 0.128)))*uScoop.z;
    col = mix(col, uBase*0.85, hole);
    col = mix(col, vec3(0.93,0.76,0.65), lip);
  }

  // below the old level: bare enamel, the old tide mark, and the smear of one spoonful
  float dry = smoothstep(uLevel-uPx, uLevel+uPx, r);
  float tide = 1.0 - smoothstep(0.014, 0.022, abs(r - 0.978 - (noise(v*14.0)-0.5)*0.008));
  float aim = dot(v/max(r, 0.001), uScoop.xy) + (noise(v*9.0)-0.5)*0.05;
  float smear = smoothstep(0.958, 0.966, aim) * (1.0 - smoothstep(0.95-uPx, 0.95+uPx, r));
  vec3 wall = mix(vec3(0.89,0.91,0.90), uBase, max(tide, smear*0.9));
  col = mix(col, wall, dry);
  gl_FragColor = vec4(col, 1.0);
}`;

  let gl = null, uniforms = {}, texture = null, ctx2d = null;
  function initGL() {
    gl = soup.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: false });
    if (!gl) return false;
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = make(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = vec4(a,0.0,1.0); }');
    const fs = make(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uScoop', 'uText', 'uBubbles', 'uTime', 'uPhase', 'uSkin', 'uWind', 'uFlash', 'uNumb', 'uLevel', 'uPx', 'uWindDir', 'uDrift', 'uRipple', 'uDark', 'uBase', 'uCloud', 'uCrest']
      .forEach((n) => { uniforms[n] = gl.getUniformLocation(prog, n); });
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    textSig = '';
    return true;
  }

  // ---------- state that moves ----------
  let phase = 11 + coolTime() * 0.25, last = performance.now(), numbUntil = 0, flash = 0, wind = 0, level = 1;
  let ripple = [0, 0, 9], breath = 1, blowing = false, sipAt = 0, burnUntil = 0, drift = [0, 0], saveAt = 0;
  let windDir = [1, 0];

  function advanceWords(now, dt) {
    const p = patience(), m = mode();
    const rate = reduced ? 1e3 : dt / 1.4;
    const quick = reduced ? 1e3 : dt / 0.6;
    const next = WORDS.findIndex((w) => w[0] > p);
    WORDS.forEach((w, i) => {
      let target = smooth(w[0] - RISE, w[0], p);
      if (i === 0) target = p >= w[0] ? 1 : 0; // the first word arrives cleanly, never as a smudge
      if (i === next && blowing && breath > 0) target = Math.max(target, 0.5); // blowing parts the broth for a peek
      if (reduced) target = target >= 1 ? 1 : target > 0 ? 0.55 : 0;
      // after an absence the words come up one behind another, not all at once
      if (target > shown[i] && !reduced && i > 0 && target - shown[i] > 0.4 && shown[i - 1] < 0.16) return;
      shown[i] += Math.max(-rate * 1.6, Math.min(i === 0 ? quick : rate, target - shown[i]));
    });
    // much later the last line changes, in front of you
    const turning = coolTime() >= COLD && (!st.sipped || st.sippedCold);
    if (turning) {
      if (!coldSince && shown[WORDS.length - 1] > 0.95) coldSince = now;
      if (coldSince && (now - coldSince > 3200 || reduced)) {
        for (let i = TURN; i < 20; i++) shown[i] = Math.max(0, shown[i] - (reduced ? 1 : dt / 0.8));
        if (reduced || now - coldSince > 4600) COLD_WORDS.forEach((_, i) => { coldShown[i] = Math.min(1, coldShown[i] + (reduced ? 1 : dt / 1.2)); });
      }
    } else { coldSince = 0; coldShown.fill(0); }
    if (m === 'sipped') {
      if (reduced || now - sipAt > 900) finalShown = Math.min(1, finalShown + (reduced ? 1 : dt / 3));
    } else finalShown = 0;
  }

  const finalText = () => st.sippedCold ? 'STILL YOURS.' : 'GOOD?';

  // ---------- words around the bowl ----------
  let headKey = '';
  const measure = document.createElement('canvas').getContext('2d');
  function fitHead() {
    const pair = [[headL, geo.headL], [headR, geo.headR]];
    measure.font = font(100);
    const cap = measure.measureText('H').actualBoundingBoxAscent || 70;
    const size = Math.min(geo.maxHead, ...pair.map(([el, box]) => Math.min(box.w / measure.measureText(el.textContent).width * 100, box.h * 0.94 / cap * 100)));
    for (const [el, box] of pair) {
      const m = measure.measureText(el.textContent);
      // centre the capitals themselves, not the line box
      const asc = m.fontBoundingBoxAscent ?? 90, desc = m.fontBoundingBoxDescent ?? 25;
      const baseline = (100 - asc - desc) / 2 + asc;
      el.style.fontSize = `${size}px`;
      el.style.left = `${box.x}px`;
      el.style.width = `${box.w}px`;
      el.style.top = `${box.y + box.h / 2 - (baseline - cap / 2) * size / 100}px`;
    }
  }

  function updateChrome(now) {
    const m = mode();
    const burnt = now < burnUntil;
    const [l, r] = burnt ? ['TOO', 'SOON'] : { hot: ['NOT', 'YET'], ready: ['NOW', 'SIP'], cold: ['TOO', 'LATE'], sipped: ['SUPP.', 'ING'] }[m];
    const key = l + r;
    if (key !== headKey) {
      headKey = key;
      // the bowl stands in for the dot
      headL.textContent = m === 'sipped' && !burnt ? 'SUPP' : l;
      headR.textContent = r;
      if (geo) fitHead();
    }
    sign.classList.toggle('ready', m === 'ready');
    sign.classList.toggle('cold', m === 'cold');
    const over = m === 'sipped' || m === 'cold';
    const word = over ? 'ANOTHER BOWL' : 'BLOW';
    if ($('blowWord').textContent !== word) {
      $('blowWord').textContent = word;
      $('blowHow').hidden = over;
      blowBtn.classList.toggle('again', over);
      $('blowWord').style.fontSize = over ? '27px' : '';
    }
    sipBtn.setAttribute('aria-disabled', String(burnt));
    if (m === 'sipped' && document.activeElement === sipBtn) blowBtn.focus();
    sign.classList.toggle('done', m === 'sipped');
    $('drops').style.display = m === 'sipped' ? '' : 'none';
    // the SIP plate glows as hot as the soup until it is safe
    const glow = m === 'hot' ? css(colours(coolTime())[1]) : '';
    if (sipBtn.dataset.glow !== glow) { sipBtn.dataset.glow = glow; sipBtn.style.setProperty('--glow', glow || 'var(--white)'); }
    sign.classList.toggle('hot', m === 'hot');
    let note = '';
    if (burnt) note = 'You burnt your tongue.';
    else if (m === 'sipped') note = 'sup, from Old English <span lang="ang">sūpan</span>: to sip, drink, taste';
    else if (m === 'cold') note = 'It has a skin on it now.';
    else if (returnedAfter > 25 && now < 6000) note = 'It kept cooling while you were gone.';
    else if (m === 'ready') note = st.chips.length ? 'It’s ready.' : 'You waited.';
    else if (blowing && breath <= 0) note = 'Out of breath.';
    else if (coolTime() < 22) note = 'Served just now.';
    else if (patience() < 95) note = 'Still too hot. Wait.';
    else if (patience() < 150) note = 'Cooling. Keep waiting.';
    else note = 'Nearly.';
    const el = $('note');
    if (el.dataset.note !== note) { el.dataset.note = note; el.innerHTML = note; }
    $('blowHow').textContent = breath < 0.15 ? 'breathe' : 'hold';
  }

  let spoken = '';
  function speak() {
    const up = WORDS.filter((w, i) => shown[i] > 0.9 || (coldShown[0] > 0 && i === TURN - 1)).map((w) => w[1]);
    const coldUp = COLD_WORDS.filter((_, i) => coldShown[i] > 0.9);
    let text;
    if (coldUp.length) text = 'Someone made this while you were somewhere else. They lifted a spoon, blew on it, tasted, added salt, and finally started without you.';
    else text = up.join(' ').toLowerCase();
    if (mode() === 'sipped' && finalShown > 0.9) text = finalText().toLowerCase();
    $('poemText').textContent = text;
    // announce whole lines, so it is not one interruption per word
    const complete = /[.,?]$/.test(text) || mode() === 'sipped';
    if (complete && text !== spoken) { spoken = text; $('live').textContent = text; }
  }

  let metaKey = '';
  function updateMeta() {
    const m = mode();
    const title = `${{ hot: 'not yet', ready: 'now', cold: 'cold', sipped: 'supping' }[m]} · supp.ing`;
    const fill = css(colours(coolTime())[1]);
    if (title + fill === metaKey) return;
    metaKey = title + fill;
    document.title = title;
    $('icon').href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="${fill}" stroke="${m === 'ready' ? '#ffc928' : '#fbfaf3'}" stroke-width="4"/></svg>`);
  }

  // ---------- layout ----------
  let geo = null;
  function place(el, x, y, w, h) {
    el.style.left = `${x}px`;
    if (y != null) el.style.top = `${y}px`;
    if (w != null) el.style.width = `${w}px`;
    if (h != null) el.style.height = `${h}px`;
  }
  function relayout() {
    const W = document.documentElement.clientWidth;
    const portrait = W / innerHeight < 1.05;
    const H = Math.max(innerHeight, portrait ? 600 : 360);
    sign.style.height = `${H}px`;
    sign.classList.toggle('portrait', portrait);
    let S, cx, cy, spoonAngle, spoonLen;
    if (!portrait) {
      S = Math.min(H * 0.91, W * 0.6);
      cx = W / 2; cy = H / 2;
      const col = (W - S) / 2;
      const inner = col - 46;
      const bh = Math.min(84, H * 0.11);
      const bw = Math.min(230, inner - 10);
      const by = H - bh - Math.max(62, H * 0.09);
      const headH = Math.min(H * 0.4, by - 130);
      geo = {
        headL: { x: 34, y: H * 0.46 - headH / 2 - 40, w: inner, h: headH },
        headR: { x: W - 34 - inner, y: H * 0.46 - headH / 2 - 40, w: inner, h: headH },
        maxHead: 420,
      };
      place(blowBtn, 34 + (inner - bw) / 2, by, bw, bh);
      place(sipBtn, W - 34 - inner + (inner - bw) / 2, by, bw, bh);
      place($('note'), 40, Math.min(by - 70, geo.headL.y + headH + 26), inner - 12);
      spoonAngle = 20; spoonLen = 0.45 * S;
      windDir = [1, 0.25];
    } else {
      S = Math.min(W * 0.97, H * 0.5);
      const bh = 68, bottom = 56, noteH = 68;
      const headH = Math.max(60, (H - S - bh - bottom - noteH - 54) / 2);
      const top = 30;
      cx = W / 2; cy = top + headH + S / 2 + 4;
      geo = {
        headL: { x: 20, y: top, w: W - 40, h: headH },
        headR: { x: 20, y: cy + S / 2 + 10, w: W - 40, h: headH },
        maxHead: 340,
      };
      const by = H - bottom - bh;
      const gap = 16, bw = Math.min(220, (W - 56 - gap) / 2);
      place(blowBtn, W / 2 - gap / 2 - bw, by, bw, bh);
      place(sipBtn, W / 2 + gap / 2, by, bw, bh);
      place($('note'), 30, null, W - 60);
      $('note').style.top = 'auto';
      $('note').style.bottom = `${H - by + 16}px`;
      spoonAngle = 58; spoonLen = 0.33 * S;
      windDir = [0.6, 0.8];
    }
    const n = Math.hypot(...windDir);
    windDir = windDir.map((v) => v / n);
    if (!portrait) $('note').style.bottom = 'auto';
    geo.S = S; geo.cx = cx; geo.cy = cy; geo.W = W; geo.H = H;
    place(bowl, cx - S / 2, cy - S / 2, S, S);

    // the spoon rests on the rim, its end toward the SIP plate
    const a = spoonAngle * Math.PI / 180;
    const len = spoonLen, h = len * 160 / 600;
    const tip = 0.445 * S;
    place(spoon, cx + Math.cos(a) * tip - len * 0.146, cy + Math.sin(a) * tip - h / 2, len, h);
    geo.spoon = { a: spoonAngle, tip };
    spoon.style.transform = spoonRest();
    drawDrops();

    const dpr = Math.min(devicePixelRatio || 1, 2);
    const px = Math.min(1000, Math.round(S * 0.82 * dpr));
    if (soup.width !== px) soup.width = soup.height = px;
    steam.width = Math.round(W * dpr);
    steam.height = Math.round(H * dpr);
    steam.style.width = `${W}px`;
    steam.style.height = `${H}px`;
    geo.dpr = dpr;
    fitHead();
  }

  // after the sip the spoon is not put back quite where it was
  const spoonRest = () => (st.sipped ? `translate(${geo.S * 0.012}px, ${-geo.S * 0.045}px) rotate(${geo.spoon.a - 11}deg)` : `rotate(${geo.spoon.a}deg)`);
  function drawDrops() {
    const g = $('drops');
    g.textContent = '';
    [[-4, 436, 13], [1, 458, 8], [3.5, 470, 5], [-9, 452, 6]].forEach(([turn, r, size]) => {
      const a = (geo.spoon.a + turn) * Math.PI / 180;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      el.setAttribute('cx', 500 + Math.cos(a) * r);
      el.setAttribute('cy', 500 + Math.sin(a) * r);
      el.setAttribute('r', size);
      g.append(el);
    });
  }

  function drawChips() {
    const NS = 'http://www.w3.org/2000/svg';
    const g = $('chips');
    g.textContent = '';
    const add = (name, attrs) => {
      const el = document.createElementNS(NS, name);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      g.append(el);
    };
    st.chips.forEach(([angle, seed]) => {
      let s = seed;
      const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      // a bite out of the lip, where enamel really gives way; nothing stands proud of the bowl
      const at = (turn, r) => [500 + Math.cos(angle + turn) * r, 500 + Math.sin(angle + turn) * r];
      const half = 0.075 + rnd() * 0.025;
      const depth = [0, 20, 29, 23, 47, 38, 41, 22, 30, 0].map((d) => d && d * (0.8 + rnd() * 0.45));
      const bite = (grow) => [
        ...depth.map((d, i) => at(half * grow * (i / (depth.length - 1) * 2 - 1), 498 - (d ? d + (grow - 1) * 34 : 0))),
        at(half * grow * 0.6, 504), at(0, 506), at(-half * grow * 0.6, 504),
      ].map((p) => p.join(',')).join(' ');
      add('polyline', { points: [at(half * 0.1, 456), at(half * 0.5, 444), at(half * 0.42, 436), at(half * 0.85, 429)].map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#59636c', 'stroke-width': 2.6, 'clip-path': 'url(#lip)' });
      add('polygon', { points: bite(1.16), fill: '#b9c3c9', 'clip-path': 'url(#lip)' });
      add('polygon', { points: bite(1), fill: '#8a461f', 'clip-path': 'url(#lip)' });
      add('polygon', { points: bite(0.84), fill: '#15121c', 'clip-path': 'url(#lip)' });
    });
  }

  // ---------- steam: flat white ribbons, fewer as it cools ----------
  const sc = steam.getContext('2d');
  function drawSteam(time) {
    const { S, cx, cy, dpr, W, H } = geo;
    sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc.clearRect(0, 0, W, H);
    const m = mode();
    const t = coolTime();
    let amount = m === 'sipped' ? heatAt(t) * 4 : t > 330 ? 0 : heatAt(t) * 6.4 + 0.5;
    if (reduced) amount = Math.ceil(amount);
    const SEATS = [[-0.18, 0.02], [0.2, -0.12], [0.01, -0.24], [-0.31, -0.17], [0.3, 0.06], [-0.07, 0.13], [0.13, -0.31]];
    SEATS.forEach(([sx, sy], i) => {
      const strength = Math.min(1, Math.max(0, amount - i));
      if (strength <= 0) return;
      const period = 6.5 + i * 0.7;
      const life = reduced ? 0.45 : ((time / period + i * 0.37) % 1);
      const grow = smooth(0, 0.25, life) * (1 - smooth(0.6, 1, life));
      if (grow <= 0.2) return; // a hair-thin curl reads as a scratch
      const lift = Math.min(1, patience() / 45);
      const x0 = cx + sx * S, y0 = cy + (sy - lift * 0.2) * S - life * S * 0.22;
      const length = S * (0.24 + 0.14 * strength) * (1 - lift * 0.3);
      const width = S * 0.022 * grow * (0.5 + strength * 0.5);
      const left = [], right = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const sway = Math.sin(u * 7.2 - (reduced ? 0 : time * 1.5) + i * 2.1) * S * 0.034 * (0.35 + u);
        const bend = wind * u * u * S * 0.45;
        const x = x0 + sway + bend * windDir[0];
        const y = y0 - u * length - bend * windDir[1] * 0.3;
        const w = width * Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, u))), 0.8);
        left.push([x - w, y]);
        right.push([x + w, y]);
      }
      sc.beginPath();
      [...left, ...right.reverse()].forEach(([x, y], k) => (k ? sc.lineTo(x, y) : sc.moveTo(x, y)));
      sc.closePath();
      sc.fillStyle = `rgba(251,250,243,${0.85 - lift * 0.25})`;
      sc.fill();
    });
    // the lettering stays in front of the steam
    if (layout && finalShown < 0.5) {
      const k = S * 0.82 / TS;
      sc.save();
      sc.translate(cx - S * 0.41, cy - S * 0.41);
      sc.scale(k, k);
      sc.globalCompositeOperation = 'destination-out';
      sc.font = font(layout.size);
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.lineJoin = 'round';
      sc.lineWidth = layout.size * 0.2;
      WORDS.forEach((w, i) => {
        if (shown[i] < (i === 0 ? 0.05 : 0.6)) return;
        const box = layout.boxes[i];
        sc.strokeText(w[1], box.x, box.y);
        sc.fillText(w[1], box.x, box.y);
      });
      sc.restore();
    }
    // breath, drawn as a sign painter would
    if (wind > 0.05) {
      sc.strokeStyle = `rgba(251,250,243,${wind})`;
      sc.lineCap = 'round';
      sc.lineWidth = Math.max(4, S * 0.008);
      const fx = cx - windDir[0] * S * 0.53, fy = cy + windDir[1] * S * 0.53;
      for (let i = -1; i <= 1; i++) {
        const shift = reduced ? 0.4 : (time * 1.7 + i * 0.3 + 1) % 1;
        const ox = fx - windDir[1] * i * S * 0.07 + windDir[0] * shift * S * 0.09;
        const oy = fy - windDir[0] * i * S * 0.07 - windDir[1] * shift * S * 0.09;
        sc.beginPath();
        const tx = ox - windDir[0] * S * 0.08, ty = oy + windDir[1] * S * 0.08;
        sc.moveTo(tx, ty);
        sc.quadraticCurveTo((tx + ox) / 2 + windDir[1] * S * 0.018 * i, (ty + oy) / 2 + windDir[0] * S * 0.018 * i, ox, oy);
        sc.stroke();
      }
    }
  }

  // ---------- drawing ----------
  function drawSoup(time, now) {
    const t = coolTime();
    const [dark, base, cloud, crest] = colours(t);
    const skin = st.sipped && st.sippedCold ? 1 : smooth(SKIN_FROM, COLD, t);
    const changed = drawText(finalText());
    spoon.querySelector('#spoonful').setAttribute('fill', sipAt && now - sipAt < 1500 ? css(base) : '#c9d2d6');
    spoon.querySelector('#residue').setAttribute('fill', css(base));
    $('drops').setAttribute('fill', css(base));
    if (gl) {
      gl.viewport(0, 0, soup.width, soup.height);
      if (changed) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, textCanvas);
      gl.uniform1i(uniforms.uText, 0);
      gl.uniform1f(uniforms.uBubbles, reduced ? 0 : Math.min(1, Math.max(0, heatAt(t) * 1.15 - 0.12)));
      gl.uniform1f(uniforms.uTime, reduced ? 0 : time);
      gl.uniform1f(uniforms.uPhase, phase);
      gl.uniform1f(uniforms.uSkin, skin);
      gl.uniform1f(uniforms.uWind, wind);
      gl.uniform1f(uniforms.uFlash, flash);
      gl.uniform1f(uniforms.uNumb, reduced ? 0 : Math.min(1, Math.max(0, (numbUntil - now) / 2500)));
      gl.uniform1f(uniforms.uLevel, level);
      const toSpoon = geo.spoon.a * Math.PI / 180;
      gl.uniform3f(uniforms.uScoop, Math.cos(toSpoon), -Math.sin(toSpoon), Math.min(1, (1 - level) / (1 - SIPPED_LEVEL)));
      gl.uniform1f(uniforms.uPx, 1.5 / soup.width);
      gl.uniform2f(uniforms.uWindDir, windDir[0], windDir[1]);
      gl.uniform2f(uniforms.uDrift, drift[0], drift[1]);
      gl.uniform3f(uniforms.uRipple, ripple[0], ripple[1], reduced ? 9 : ripple[2]);
      gl.uniform3fv(uniforms.uDark, dark);
      gl.uniform3fv(uniforms.uBase, base);
      gl.uniform3fv(uniforms.uCloud, cloud);
      gl.uniform3fv(uniforms.uCrest, crest);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx2d) {
      // no WebGL: a flat bowl with the same words
      const w = soup.width;
      ctx2d.fillStyle = css(base);
      ctx2d.fillRect(0, 0, w, w);
      ctx2d.fillStyle = css(skin > 0.6 ? [0.66, 0.4, 0.31] : cloud);
      [[0.3, 0.32, 0.2], [0.7, 0.6, 0.26], [0.34, 0.74, 0.14]].forEach(([x, y, r]) => {
        ctx2d.beginPath(); ctx2d.arc(x * w, y * w, r * w, 0, 7); ctx2d.fill();
      });
      ctx2d.fillStyle = '#fbfaf3';
      ctx2d.textAlign = 'center';
      ctx2d.textBaseline = 'middle';
      ctx2d.save();
      ctx2d.scale(w / TS, w / TS);
      const put = (text, box, e, size) => { if (e < 0.05) return; ctx2d.globalAlpha = e; ctx2d.font = font(size); ctx2d.fillText(text, box.x, box.y); };
      if (finalShown > 0.3) put(finalText(), { x: TS / 2, y: TS / 2 }, finalShown, 200);
      else {
        WORDS.forEach((wd, i) => put(wd[1], i === TURN - 1 && coldShown[0] > 0 ? layout.andCold : layout.boxes[i], shown[i], layout.size));
        COLD_WORDS.forEach((wd, i) => put(wd, layout.cold[i], coldShown[i], layout.size));
      }
      ctx2d.restore();
    }
  }

  function step(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (blowing && breath > 0 && (mode() === 'hot' || mode() === 'ready')) {
      st.blown += dt * 0.6; // it helps very little
      breath = Math.max(0, breath - dt / 3.5);
    } else if (!blowing) breath = Math.min(1, breath + dt / 5);
    const want = blowing && breath > 0 ? 1 : 0;
    wind += (want - wind) * (reduced ? 1 : Math.min(1, dt * 6));
    blowBtn.querySelector('.meter').style.width = breath > 0.995 || mode() === 'cold' || mode() === 'sipped' ? '0' : `${breath * 100}%`;
    const heat = heatAt(coolTime());
    if (!reduced) {
      const still = smooth(SKIN_FROM, COLD, coolTime());
      phase += dt * (0.12 + heat * 1.25) * (1 - still * 0.92) + dt * wind * 0.8;
      drift[0] += windDir[0] * wind * dt * 0.35;
      drift[1] += windDir[1] * wind * dt * 0.35;
    }
    flash = Math.max(0, flash - dt * 2.2);
    ripple[2] += dt;
    const low = st.sipped ? SIPPED_LEVEL : 1;
    level += (low - level) * (reduced || now - sipAt > 700 ? Math.min(1, dt * 3 + (reduced ? 1 : 0)) : 0);
    advanceWords(now, dt);
    updateChrome(now);
    if (blowing && now > saveAt) { saveAt = now + 500; save(); }
  }

  function frame(now) {
    step(now);
    drawSoup(now / 1000, now);
    drawSteam(now / 1000);
  }

  // ---------- acting ----------
  function moveSpoon() {
    if (reduced || !spoon.animate) return;
    const { S, spoon: s } = geo;
    const a = s.a * Math.PI / 180;
    const rest = `rotate(${s.a}deg)`;
    const into = `translate(${-Math.cos(a) * S * 0.2}px, ${-Math.sin(a) * S * 0.2}px) rotate(${s.a - 6}deg) scale(.94)`;
    const away = `translate(${Math.cos(a) * S * 0.04}px, ${Math.sin(a) * S * 0.04 - S * 0.06}px) rotate(${s.a + 8}deg) scale(1.1)`;
    spoon.animate([{ transform: rest }, { transform: into, offset: 0.32 }, { transform: into, offset: 0.46 }, { transform: away, offset: 0.74 }, { transform: spoonRest() }], { duration: 1500, easing: 'ease-in-out' });
  }

  function sip() {
    const now = performance.now();
    const m = mode();
    if (!started || m === 'sipped' || now < burnUntil) return;
    const a = geo.spoon.a * Math.PI / 180;
    ripple = [Math.cos(a) * 0.55, -Math.sin(a) * 0.55, -0.35];
    sipAt = now;
    if (m === 'hot') {
      // the price of impatience: the last words sink, and the enamel keeps a chip
      st.rewind += Math.min(24, patience());
      if (st.chips.length < 14) {
        const angle = (2.2 + st.chips.length * 2.399 + Math.random() * 0.5) % (Math.PI * 2);
        st.chips.push([angle, 1 + Math.floor(Math.random() * 200000)]);
      }
      drawChips();
      burnUntil = now + 3200;
      numbUntil = now + 3500;
      flash = reduced ? 0 : 0.95;
      sign.classList.remove('jolt');
      void sign.offsetWidth;
      sign.classList.add('jolt');
      $('live').textContent = 'Too soon. You burnt your tongue, and the last words have sunk.';
      spoken = '';
    } else {
      st.sipped = Date.now();
      st.sippedCold = m === 'cold';
    }
    spoon.style.transform = spoonRest();
    moveSpoon();
    save();
    updateChrome(now);
    redraw();
  }

  function again() {
    const chips = st.chips;
    st = Object.assign(fresh(), { chips });
    shown.fill(0); coldShown.fill(0);
    finalShown = 0; coldSince = 0; level = 1; breath = 1; returnedAfter = 0; burnUntil = numbUntil = 0;
    spoon.style.transform = spoonRest();
    save();
    redraw();
  }

  const over = () => mode() === 'sipped' || mode() === 'cold';
  function blow(on) {
    if (on && over()) return;
    if (blowing === on) return;
    blowing = on;
    blowBtn.classList.toggle('down', on);
    if (!on) save();
    redraw();
  }
  blowBtn.addEventListener('pointerdown', (e) => {
    if (over() || e.button > 0) return;
    blowBtn.setPointerCapture(e.pointerId);
    blow(true);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => blowBtn.addEventListener(n, () => blow(false)));
  blowBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  let swallow = false;
  blowBtn.addEventListener('click', () => { if (over() && !swallow) again(); swallow = false; });
  blowBtn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !over()) { e.preventDefault(); swallow = true; blow(true); }
  });
  blowBtn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { if (blowing) { e.preventDefault(); blow(false); } swallow = false; }
  });
  blowBtn.addEventListener('blur', () => blow(false));
  sipBtn.addEventListener('click', sip);
  soup.addEventListener('click', sip);
  spoon.addEventListener('click', sip);
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 's' || e.key === 'S') sip();
    if (e.key === 'b' || e.key === 'B') blow(true);
    if (e.key === 'Escape') blow(false);
  });
  addEventListener('keyup', (e) => { if (e.key === 'b' || e.key === 'B') blow(false); });
  addEventListener('blur', () => blow(false));
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { blow(false); save(); return; }
    returnedAfter = (Date.now() - st.seen) / 1000;
    // the note about returning is timed from page load, so say it directly here
    if (returnedAfter > 25 && mode() === 'hot') $('live').textContent = 'It kept cooling while you were gone.';
    last = performance.now();
    redraw();
  });

  // ---------- running ----------
  let raf = 0, lastDraw = 0, started = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now - lastDraw < 30) return;
    lastDraw = now;
    frame(now);
  }
  function redraw() { if (started && (reduced || !raf)) frame(performance.now()); }
  function run() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduced) frame(performance.now());
    else raf = requestAnimationFrame(loop);
  }
  let tick = 0;
  setInterval(() => {
    // the tab keeps telling the time even when nobody is looking
    updateMeta();
    speak();
    if (reduced && started && !document.hidden) frame(performance.now());
    if (!document.hidden && ++tick % 8 === 0) save();
  }, 250 * (reducedQuery.matches ? 2 : 1));

  reducedQuery.addEventListener('change', () => { reduced = reducedQuery.matches; run(); });
  addEventListener('resize', () => { if (started) { relayout(); redraw(); } });
  soup.addEventListener('webglcontextlost', (e) => e.preventDefault());
  soup.addEventListener('webglcontextrestored', () => { initGL(); redraw(); });

  function start() {
    if (!initGL()) { gl = null; ctx2d = soup.getContext('2d'); }
    layoutWords();
    relayout();
    drawChips();
    started = true;
    if (st.sipped) { finalShown = 1; level = SIPPED_LEVEL; }
    updateMeta();
    run();
  }
  document.fonts.load('100px "League Gothic"').then(start, start);
})();
