// Last light: a supper table seen from above, whose shadows are lines of type.
// The sun turns and stretches them; they are their written length at six in the evening.
// After dark a candle casts a second set, which come true one by one as it burns down.

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const RAD = Math.PI / 180;

// ---------- the table's day (an equinox at 45 degrees north, on summer time) ----------
const LAT = 45 * RAD, NOON = 13, TRUE_AT = 18, SUNRISE = 7, SUNSET = 19;
const LIT = 19.25, OUT = 25.1, WICK = 0.08;      // candle lit 7:15 pm, out just after 1 am

function sunAt(t) {
  const H = (t - NOON) * 15 * RAD;
  const el = Math.asin(Math.cos(LAT) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT));   // from south, west positive
  return { el, az };
}
const TRUE = sunAt(TRUE_AT);
const COT_TRUE = 1 / Math.tan(TRUE.el);
function dayAt(t) {
  const { el, az } = sunAt(t);
  if (el <= 0.002) return { up: 0, deg: 0, len: 0, el: 0 };
  return { up: smooth(0.2 * RAD, 4.5 * RAD, el), deg: (TRUE.az - az) / RAD, len: 1 / Math.tan(el) / COT_TRUE, el };
}
const afterNoon = (t) => (t < 12 ? t + 24 : t);
function candleAt(t) {
  const n = afterNoon(t);
  if (n < LIT || n >= OUT) return { on: 0, h: 1 };
  return { on: Math.min(smooth(0, 0.07, n - LIT), smooth(0, 0.05, OUT - n)), h: lerp(1, WICK, (n - LIT) / (OUT - LIT)) };
}
const flameHeight = (hour) => lerp(1, WICK, (hour - LIT) / (OUT - LIT));

// colour of the light, multiplied over everything
const TINT = [[0, '#ffffff'], [6.6, '#ffffff'], [7.05, '#f8b9ad'], [7.6, '#ffe3cf'], [8.6, '#fff3e6'], [10.5, '#ffffff'],
  [15.5, '#ffffff'], [17, '#fff3d6'], [18, '#ffe2ae'], [18.6, '#ffc59a'], [18.95, '#f2a59c'], [19.3, '#d9b3c9'], [19.8, '#ffffff'], [24, '#ffffff']];
const NIGHT = '#1a2052';
const INK = [[0, '#0b0e36'], [6.9, '#3a2c9a'], [8, '#3440c4'], [10, '#2c3ec8'], [15.5, '#2c3ec8'], [17.2, '#2c3ee0'], [18, '#2836e0'], [19, '#3a2ad0'], [19.5, '#0b0e36'], [24, '#0b0e36']];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function ramp(stops, t) {
  let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++;
  const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
  const k = clamp((t - t0) / (t1 - t0)), a = hex(c0), b = hex(c1);
  return a.map((v, j) => Math.round(lerp(v, b[j], k)));
}

// ---------- what is on the table ----------
// d: desktop design (1440 x 900), p: phone design (390 x 844). x, y where the shadow leaves the thing;
// r its radius; fs the height of its day shadow; nfs of its night shadow. at: the hour its night line is true.
const THINGS = [
  { id: 'napkin', kind: 'napkin', d: { x: 236, y: 404, r: 78 }, p: { x: 60, y: 332, r: 40 } },
  { id: 'board', kind: 'board', d: { x: 345, y: 676, r: 108 }, p: { x: 84, y: 474, r: 56 } },
  { id: 'jug', kind: 'jug', d: { x: 318, y: 118, r: 62, fs: 96 }, p: { x: 70, y: 100, r: 34, fs: 27 }, day: 'Dinner started out as breakfast.' },
  { id: 'glass', kind: 'glass', d: { x: 590, y: 205, r: 36, fs: 56, nfs: 46 }, p: { x: 140, y: 180, r: 19, fs: 20, nfs: 24 },
    day: 'Supper never left the evening.', night: 'Ten. Louis XIV sups.', at: 22 },
  { id: 'bowl', kind: 'bowl', d: { x: 420, y: 392, r: 122, fs: 280 }, p: { x: 112, y: 340, r: 62, fs: 150 }, day: 'sup' },
  { id: 'spoon', kind: 'spoon', d: { x: 535, y: 305, r: 8, fs: 34, nfs: 34, rot: 143, len: 165 }, p: { x: 158, y: 262, r: 4, fs: 15, nfs: 17, rot: 143, len: 80 },
    day: 'Some hear the drinking in it: sip, sop, sup.', night: 'He must have a long spoon that must eat with the devil.', at: 23 },
  { id: 'candle', kind: 'candle', d: { x: 130, y: 560, r: 46, fs: 34 }, p: { x: 44, y: 632, r: 24, fs: 17 },
    day: 'In Old English you would sūpan: sip, taste.' },
  { id: 'bread', kind: 'bread', d: { x: 408, y: 668, r: 74, fs: 150 }, p: { x: 92, y: 470, r: 38, fs: 80 }, day: 'sop' },
  { id: 'knife', kind: 'knife', d: { x: 600, y: 756, r: 6, fs: 34, rot: 184, len: 190 }, p: { x: 150, y: 684, r: 3, fs: 15, rot: 184, len: 100 },
    day: 'Soup was the bread first: Late Latin suppa.' },
  { id: 'pepper', kind: 'pepper', d: { x: 740, y: 580, r: 23, fs: 50, nfs: 38 }, p: { x: 112, y: 566, r: 13, fs: 17, nfs: 18 },
    day: 'Old French made a meal of it: soper.', night: 'The dinner of fashionable people would be the supper of rustics.', at: 20.5 },
  { id: 'salt', kind: 'salt', d: { x: 860, y: 668, r: 23, fs: 64, nfs: 40 }, p: { x: 176, y: 530, r: 13, fs: 22, nfs: 18 },
    day: 'Sup while it is legible.', night: 'One in the morning, 1791. A ball stops for supper.', at: 25 },
  { id: 'crumb1', kind: 'crumb', d: { x: 735, y: 716, r: 5, fs: 20 }, p: { x: 262, y: 458, r: 3, fs: 12 }, day: 'sip' },
  { id: 'crumb2', kind: 'crumb', d: { x: 1175, y: 722, r: 4, fs: 18 }, p: { x: 300, y: 486, r: 2.5, fs: 11 }, day: 'soup' },
  { id: 'crumb3', kind: 'crumb', d: { x: 262, y: 770, r: 4 }, p: { x: 250, y: 612, r: 2.5 } },
];

// Each drawing is made at radius 1 (or length 1) and scaled. `lit` parts are turned to face the light (+x).
const DRAW = {
  napkin: () => ({ fixed: `<g transform="rotate(-7)"><rect x="-.57" y="-.95" width="1.24" height="2" fill="#aeb4d6" opacity=".55"/><rect x="-.62" y="-1" width="1.24" height="2" fill="#fbfaf6" stroke="#b9bfdd" stroke-width=".014"/>
    ${[-.46, -.38, .38, .46].map((x) => `<rect x="${x - .022}" y="-1" width=".044" height="2" fill="#d8432e" opacity=".8"/>`).join('')}
    <path d="M-.62 .52H.62" stroke="#aeb4d6" stroke-width=".03"/><path d="M-.62 .55H.62" stroke="#fff" stroke-width=".02"/></g>` }),
  board: () => ({ fixed: `<g transform="rotate(8)"><rect x="-1" y="-.7" width="2.18" height="1.4" rx=".12" fill="#d3a465"/>
    <path d="M-.9-.42H1.1M-.9-.1H1.1M-.9.22H1.1M-.9.5H1.1" stroke="#bf8d4d" stroke-width=".022" stroke-dasharray=".5 .08 .9 .12"/>
    <circle cx="1" cy="0" r=".07" fill="#f6f3ea"/></g>` }),
  jug: () => ({
    fixed: `<g transform="rotate(200)"><rect x=".8" y="-.15" width=".62" height=".3" rx=".14" fill="#1f5f45"/>
      <path d="M-.82-.34L-1.24 0L-.82.34Z" fill="#2e7d5a" stroke="#1f5f45" stroke-width=".05" stroke-linejoin="round"/></g>
      <circle r="1" fill="#2e7d5a"/><circle r=".7" fill="#14382b"/><circle r=".62" fill="#3d6f8f"/>`,
    lit: `<path d="M.5-.69A.85.85 0 0 1 .5.69" fill="none" stroke="#c8f0d6" stroke-width=".09" stroke-linecap="round" opacity=".75"/>
      <path d="M-.5-.69A.85.85 0 0 0-.5.69" fill="none" stroke="#123526" stroke-width=".12" stroke-linecap="round" opacity=".5"/>
      <circle class="shade" r=".62" fill="#14382b" opacity=".55"/>`, shade: 0.62 }),
  glass: () => ({
    fixed: `<circle r="1" fill="#dbe9f0" stroke="#93b3c7" stroke-width=".07"/><circle r=".76" fill="#8a1538"/>`,
    lit: `<circle class="shade" r=".76" fill="#4d0a20" opacity=".7"/><path d="M-.62-.62A.88.88 0 0 0-.62.62" fill="none" stroke="#fff" stroke-width=".08" stroke-linecap="round" opacity=".9"/>`, shade: 0.76 }),
  bowl: () => ({
    fixed: `<circle r="1" fill="#fbfaf5"/><circle r=".965" fill="none" stroke="#1f2a7a" stroke-width=".07"/>
      <circle r=".86" fill="#fbfaf5"/><circle r=".52" fill="none" stroke="#dfdccf" stroke-width=".012"/>
`,
    top: `<g class="soup"><circle r=".7" fill="#eeb33b"/><circle r=".7" fill="none" stroke="#d8962a" stroke-width=".03"/>
      ${[[-.3, -.2, 20], [.1, .34, -50], [-.42, .22, 70], [.3, -.36, 10], [-.05, -.48, -30], [.44, .1, 60], [-.2, .5, 0]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width=".1" height=".035" rx=".017" fill="#3f8a3a" transform="rotate(${a} ${x} ${y})"/>`).join('')}
      ${[[-.12, .1], [.22, -.08], [-.38, -.42], [.05, -.28], [.36, .38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".075" fill="#e5702a"/><circle cx="${x}" cy="${y}" r=".035" fill="#f08c45"/>`).join('')}</g>`,
    lit: `<circle class="shade" r=".86" fill="#bfc3dc" opacity=".8"/>`, shade: 0.86, over: `<g class="soup"><path d="M-.5-.3A.6.6 0 0 1-.1-.58" fill="none" stroke="#fff3c9" stroke-width=".04" stroke-linecap="round" opacity=".8"/></g>` }),
  spoon: (o) => ({ fixed: `<g transform="rotate(${o.rot})"><path d="M0-.035L.62-.05L.66.05L0 .035Z" fill="#c3cad1"/><ellipse cx=".82" cy="0" rx=".2" ry=".125" fill="#c3cad1"/>
      <ellipse cx=".835" cy=".01" rx=".15" ry=".085" fill="#9aa5b0"/><path d="M.7-.05Q.8-.1 .92-.06" fill="none" stroke="#f4f6f8" stroke-width=".02" stroke-linecap="round"/><path d="M.03 0H.6" stroke="#eef1f4" stroke-width=".018"/></g>`, long: true }),
  candle: () => ({
    fixed: `<g transform="rotate(140)"><circle cx="1.12" r=".3" fill="none" stroke="#1f2a7a" stroke-width=".16"/></g>
      <circle r="1" fill="#1f2a7a"/><circle r=".9" fill="none" stroke="#fbfaf5" stroke-width=".035"/><circle r=".52" fill="#18205f"/>
      <circle r=".38" fill="#f4ebcf" stroke="#d6c898" stroke-width=".04"/><circle r=".2" fill="#eadfb8"/><circle r=".055" fill="#2a2a2a"/>`,
    lit: `<path d="M.55-.76A.94.94 0 0 1 .55.76" fill="none" stroke="#8fa0ff" stroke-width=".06" stroke-linecap="round" opacity=".6"/>` }),
  bread: () => ({
    fixed: `<ellipse rx="1" ry=".93" fill="#a9661f"/><ellipse rx=".86" ry=".79" fill="#c0803a"/>
      <path d="M-.5-.38Q-.05-.62.5-.3Q0-.42-.5-.38ZM-.62.02Q-.02-.24.62.06Q0-.06-.62.02ZM-.48.42Q0 .16.5.44Q0 .32-.48.42Z" fill="#f0dfb6"/>
      ${[[-.7, -.3], [.66, -.4], [.74, .3], [-.3, .66], [.2, -.7], [-.72, .34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".03" fill="#f3e6c4"/>`).join('')}
      <g transform="translate(-1.5 .52) rotate(-24)"><ellipse rx=".5" ry=".34" fill="#a9661f"/><ellipse rx=".42" ry=".27" fill="#f3e6c2"/>
      <circle cx="-.14" cy="-.05" r=".035" fill="#e2d1a4"/><circle cx=".12" cy=".08" r=".045" fill="#e2d1a4"/><circle cx=".2" cy="-.1" r=".025" fill="#e2d1a4"/></g>`,
    lit: `<path d="M.6-.66A.93.93 0 0 1 .6.66" fill="none" stroke="#e7b574" stroke-width=".07" stroke-linecap="round" opacity=".8"/>
      <path d="M-.6-.66A.93.93 0 0 0-.6.66" fill="none" stroke="#6b3d0e" stroke-width=".1" stroke-linecap="round" opacity=".45"/>` }),
  knife: (o) => ({ fixed: `<g transform="rotate(${o.rot})"><path d="M.36-.045H.98Q1.02 0 .98.03L.36.045Z" fill="#cfd6dc"/><path d="M.38.03H.96" stroke="#f2f5f7" stroke-width=".012"/>
      <rect x="0" y="-.05" width=".38" height=".1" rx=".04" fill="#23263a"/><circle cx=".1" cy="0" r=".014" fill="#c9a24a"/><circle cx=".26" cy="0" r=".014" fill="#c9a24a"/></g>`, long: true }),
  pepper: () => ({ fixed: `<circle r="1" fill="#33271f"/><circle r=".72" fill="#c5cdd5" stroke="#8f9ba6" stroke-width=".06"/>
      ${[[0, -.3], [-.26, .16], [.26, .16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".09" fill="#48525c"/>`).join('')}`,
    lit: `<path d="M.42-.5A.66.66 0 0 1 .42.5" fill="none" stroke="#fff" stroke-width=".09" stroke-linecap="round" opacity=".8"/>` }),
  salt: () => ({ fixed: `<circle r="1" fill="#fdfdfb" stroke="#bcc6cf" stroke-width=".07"/><circle r=".72" fill="#c5cdd5" stroke="#8f9ba6" stroke-width=".06"/>
      ${[[0, 0], [0, -.36], [.34, -.11], [.21, .29], [-.21, .29], [-.34, -.11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".075" fill="#48525c"/>`).join('')}`,
    lit: `<path d="M.42-.5A.66.66 0 0 1 .42.5" fill="none" stroke="#fff" stroke-width=".09" stroke-linecap="round" opacity=".8"/>` }),
  crumb: () => ({ fixed: `<path d="M-1-.2L-.2-1L.9-.5L1 .5L.1 1L-.8.6Z" fill="#b9772c"/><circle cx="2.6" cy="1.4" r=".5" fill="#c98a3e"/>` }),
};

// ---------- build ----------
const svg = $('#table');
const el = (name, attrs = {}, parent = svg) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; };
const defs = el('defs');
defs.innerHTML = '<filter id="sunlight" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/></filter>';
const sunMatrix = defs.querySelector('feColorMatrix');
const cloth = el('rect', { fill: '#f6f3ea' });
const weave = el('g', { id: 'weave' });
const sunTint = el('rect', { id: 'suntint' });
const gShadows = el('g', { id: 'shadows' });
const gThings = el('g', { id: 'things', filter: 'url(#sunlight)' });
const gLight = el('g', { id: 'light' });
const tint = el('path', { 'fill-rule': 'evenodd' }, gLight);
const ring2 = el('path', { 'fill-rule': 'evenodd', fill: '#8d5f7c' }, gLight);
const ring = el('path', { 'fill-rule': 'evenodd', fill: '#dba56a' }, gLight);
const pool = el('circle', { fill: '#ffe6a6' }, gLight);
const flame = el('g', { id: 'flame' });
flame.innerHTML = '<circle r="1" fill="#ff9d2e"/><circle r=".62" fill="#fff4bf"/>';
const gMoon = el('g', { id: 'moon', fill: '#a9b1ff' });
const moonText = el('text', {}, gMoon);
moonText.textContent = 'supperless';

for (const o of THINGS) {
  const art = DRAW[o.kind](o.d);
  o.art = art;
  if (o.day || o.night || o.kind === 'crumb') {
    o.root = art.long ? null : el('circle', {}, gShadows);
    if (o.day) { o.dayText = el('text', {}, gShadows); o.dayText.textContent = o.day; }
    if (o.night) { o.nightText = el('text', {}, gShadows); o.nightText.textContent = o.night; }
  }
  o.g = el('g', { class: `thing ${o.kind}` }, gThings);
  if (art.shade) el('clipPath', { id: `clip-${o.id}` }, defs).innerHTML = `<circle r="${art.shade}"/>`;
  o.g.innerHTML = `<g class="fixed">${art.fixed}</g>${art.lit ? `<g ${art.shade ? `clip-path="url(#clip-${o.id})"` : ''}><g class="lit">${art.lit}</g></g>` : ''}${art.top ? `<g>${art.top}</g>` : ''}${art.over ? `<g class="lit">${art.over}</g>` : ''}`;
  o.lits = [...o.g.querySelectorAll('.lit')];
  o.shade = o.g.querySelector('.shade');
}
const soups = [...svg.querySelectorAll('.soup')];

let W = 0, H = 0, S = 1, phone = false, candle = null, moon = null, floor = 0;
// how far a line can run from (x0, y0) along (c, n) before it leaves the table
function roomAlong(x0, y0, c, n) {
  const m = 12 * S;
  return Math.min(c > 0 ? (W - m - x0) / c : c < 0 ? (m - x0) / c : 1e6, n > 0 ? (floor - m - y0) / n : n < 0 ? (m - y0) / n : 1e6);
}
function layout() {
  W = innerWidth; H = innerHeight;
  phone = W / H < 0.82;
  const D = phone ? { w: 390, h: 844 } : { w: 1440, h: 900 };
  S = Math.min(W / D.w, H / D.h);
  const ox = phone ? (W - D.w * S) / 2 : Math.max(0, (W - D.w * S) * 0.3), oy = (H - D.h * S) / 2;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  floor = H - $('#dial').offsetHeight;
  for (const r of [cloth, sunTint]) { r.setAttribute('width', W); r.setAttribute('height', H); }
  let lines = '';
  const gap = (phone ? 104 : 132) * S, w = Math.max(1.2, 2.2 * S);
  for (let y = oy % gap + gap * 0.42; y < H; y += gap) lines += `<rect y="${y}" width="${W}" height="${w}"/><rect y="${y + w * 2.6}" width="${W}" height="${w}"/><rect y="${y + w * 7}" width="${W}" height="${w * 0.5}"/>`;
  weave.innerHTML = `<g fill="#d8432e" opacity=".5">${lines}</g>`;
  for (const o of THINGS) {
    const k = phone ? o.p : o.d;
    Object.assign(o, { x: ox + k.x * S, y: oy + k.y * S, r: k.r * S, fs: (k.fs || 0) * S, nfs: (k.nfs || 0) * S });
    const size = o.art.long ? k.len * S : o.r;
    o.g.setAttribute('transform', `translate(${o.x} ${o.y}) scale(${size})`);
    o.gap = o.art.long ? 0 : o.r * 0.28 + Math.max(3, o.fs * 0.1);
    if (o.dayText) { o.dayText.setAttribute('font-size', o.fs); o.dayText.setAttribute('dy', o.fs * 0.35); o.dayLen = o.dayText.getComputedTextLength(); }
    if (o.root) o.root.setAttribute('r', o.r);
  }
  candle = THINGS.find((o) => o.kind === 'candle');
  for (const o of THINGS) {
    o.dist = Math.hypot(o.x - candle.x, o.y - candle.y);
    o.away = Math.atan2(o.y - candle.y, o.x - candle.x) / RAD;
    if (o.nightText) {
      // shrink the line until it fits between the thing and the edge of the table
      o.npad = o.art.long ? o.r : o.r * 1.28 + Math.max(3, o.nfs * 0.1);
      const c = Math.cos(o.away * RAD), n = Math.sin(o.away * RAD);
      o.room = Math.max(roomAlong(o.x + c * o.npad, o.y + n * o.npad, c, n), 40);
      o.nightText.setAttribute('font-size', o.nfs);
      const full = o.nightText.getComputedTextLength(), size = o.nfs * Math.min(1, o.room * 0.9 / full);
      o.nightText.setAttribute('font-size', size); o.nightText.setAttribute('dy', size * 0.35);
      o.nightLen = o.nightText.getComputedTextLength();
      // the height that makes this thing's night line its written length at its hour
      o.tall = o.nightLen * flameHeight(o.at) / (o.dist + o.npad + o.nightLen);
    }
    else o.tall = 0.2;
  }
  const bowl = THINGS.find((o) => o.kind === 'bowl');
  moonText.setAttribute('font-size', bowl.fs * 0.62);
  const mfull = moonText.getComputedTextLength(), msize = bowl.fs * 0.62 * Math.min(1, (W - bowl.x - bowl.r * 1.5 - 16 * S) / mfull);
  moonText.setAttribute('font-size', msize); moonText.setAttribute('dy', msize * 0.35);
  moon = { x: bowl.x, y: bowl.y, r: bowl.r, pad: bowl.r * 1.28 + msize * 0.1 };
}

// ---------- draw one moment ----------
let flick = 0;
function render(t) {
  const day = dayAt(t), cd = candleAt(t);
  const ink = `rgb(${ramp(INK, t)})`, wobble = cd.on && !reduce.matches ? flick : 0;
  const cx = candle.x + wobble * 1.4 * S, cy = candle.y - wobble * S;
  for (const o of THINGS) {
    // which way the light comes from, for the lit side of each thing
    const toSun = 180 - day.deg, toCandle = o.away + 180;
    const light = cd.on > 0.5 ? toCandle : toSun;
    for (const l of o.lits) l.setAttribute('transform', `rotate(${o === candle && cd.on > 0.5 ? 0 : light})`);
    if (o.shade) {
      const low = cd.on > 0.5 ? 0.5 : 1 - clamp(day.el / (55 * RAD));
      o.shade.setAttribute('opacity', day.up > 0.05 || cd.on > 0.5 ? 0.8 : 0);
      o.shade.setAttribute('transform', `translate(${(1.72 - 0.95 * low) * o.art.shade} 0)`);
    }
    if (!o.root && !o.dayText && !o.nightText) continue;
    // by the sun
    const far = clamp(1 - (day.len - 5) / 12);
    const a = day.up * 0.88 * (0.35 + 0.65 * far), hug = clamp(day.len * 1.6);
    if (o.dayText) {
      o.dayText.setAttribute('fill', ink);
      // a line too crushed to read is left out, and so is a morning line that would leave the table
      let shown = smooth(0.26, 0.42, day.len);
      const c = Math.cos(day.deg * RAD), n = -Math.sin(day.deg * RAD);
      if (c < 0) shown *= 1 - smooth(1, 1.08, day.len * o.dayLen / Math.max(roomAlong(o.x + c * (o.r + o.gap), o.y + n * (o.r + o.gap), c, n), 1));
      o.dayText.setAttribute('opacity', a * shown);
      o.dayText.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${-day.deg}) translate(${o.r + o.gap * hug} 0) scale(${Math.max(day.len, 0.001)} 1)`);
    }
    // by the candle
    let reach = 0, na = 0;
    if (cd.on > 0 && o !== candle) {
      const gapH = cd.h - o.tall;
      reach = gapH > 0.004 ? (o.dist + (o.npad ?? o.r)) * o.tall / gapH : 1e5;
      na = cd.on * 0.9;
    }
    const nd = wobble ? Math.atan2(o.y - cy, o.x - cx) / RAD : o.away;
    if (o.nightText) {
      const k = reach / o.nightLen;
      o.nightText.setAttribute('fill', '#0b0e36');
      o.nightText.setAttribute('opacity', na * smooth(0.26, 0.42, k) * (1 - smooth(1.04, 1.14, reach / o.room)));
      o.nightText.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${nd}) translate(${o.npad} 0) scale(${Math.max(Math.min(k, 60), 0.001)} 1)`);
    }
    if (o.root) {
      // the solid foot of the shadow, where it leaves the thing
      const byDay = a > 0.01, off = byDay ? o.r * 0.28 * hug : Math.min(o.r * 0.28, reach);
      const dir = (byDay ? -day.deg : nd) * RAD;
      o.root.setAttribute('cx', o.x + Math.cos(dir) * off); o.root.setAttribute('cy', o.y + Math.sin(dir) * off);
      o.root.setAttribute('fill', byDay ? ink : '#0b0e36');
      o.root.setAttribute('opacity', byDay ? a : na);
    }
  }
  // in the small hours the moon gives the empty bowl one faint word
  const n = afterNoon(t), moonUp = n >= OUT ? Math.min(smooth(OUT, OUT + 0.5, n), 1 - smooth(29.9, 30.6, n)) : 0;
  const md = lerp(7, -9, clamp((n - OUT) / (30.6 - OUT)));
  gMoon.setAttribute('opacity', moonUp * 0.42);
  moonText.setAttribute('transform', `translate(${moon.x} ${moon.y}) rotate(${md}) translate(${moon.pad} 0)`);
  // soup is served at five and gone by seven
  const soup = Math.min(smooth(16.9, 17, t), 1 - smooth(18.3, 19, t));
  for (const s of soups) s.setAttribute('opacity', soup);

  // the light itself
  const R1 = (phone ? 330 : 700) * S * (0.8 + 0.2 * cd.h) * cd.on * (1 + wobble * 0.01);
  const R2 = R1 * 1.5, R3 = R1 * 2.05;
  const circle = (r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const sunCol = ramp(TINT, t), dark = Math.max(1 - smooth(6.3, 7.05, t), smooth(18.95, 19.7, t));
  sunTint.setAttribute('fill', `rgb(${sunCol})`);
  sunMatrix.setAttribute('values', `${sunCol[0] / 255} 0 0 0 0 0 ${sunCol[1] / 255} 0 0 0 0 0 ${sunCol[2] / 255} 0 0 0 0 0 1 0`);
  tint.setAttribute('fill', NIGHT); tint.setAttribute('opacity', dark);
  tint.setAttribute('d', `M0 0H${W}V${H}H0Z${R3 > 1 ? circle(R3) : ''}`);
  ring2.setAttribute('d', R3 > 1 ? circle(R3) + circle(R2) : '');
  ring.setAttribute('d', R2 > 1 ? circle(R2) + circle(R1) : '');
  pool.setAttribute('cx', cx); pool.setAttribute('cy', cy); pool.setAttribute('r', Math.max(R1, 0));
  flame.setAttribute('transform', `translate(${candle.x} ${candle.y}) scale(${candle.r * 0.2 * cd.on * (1 + wobble * 0.08)})`);
  flame.setAttribute('opacity', cd.on > 0 ? 1 : 0);
}

// ---------- the hour ----------
const sunInput = $('#sun'), nowBtn = $('#now'), clockEl = $('#clock'), mottoEl = $('#motto');
const realHours = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
let offset = 0;                      // table time minus the visitor's clock, in hours
const query = new URLSearchParams(location.search), asked = query.get('t');
if (asked) { const [h, m] = asked.split(':').map(Number); if (h >= 0 && h < 24) offset = h + (m || 0) / 60 - realHours(); }
const wrap = (t) => ((t % 24) + 24) % 24;
const tableHours = () => wrap(realHours() + offset);
const stripMinutes = (t) => { const m = Math.round(t * 60); return m < 240 ? m + 1440 : m; };

function clockText(t) {
  const m = Math.round(t * 60) % 1440, h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`;
}
function mottoText(t) {
  const n = afterNoon(t);
  if (n >= LIT && n < OUT) return n < 20.2 ? 'The candle is lit.' : n < 24.6 ? 'By candle. The lines take turns.' : 'The candle is low.';
  if (t >= SUNSET && n < LIT) return 'Between lights.';
  if (t < SUNRISE - 0.5) return 'By the moon. First light at seven.';
  if (t < SUNRISE) return 'First light.';
  if (t < 10.5) return 'Morning. It reads from the other chair.';
  if (t >= 18.4) return 'Last light.';
  if (t >= 17.6) return 'Supper.';
  const left = Math.round((TRUE_AT - t) * 60), h = Math.floor(left / 60), m = left % 60;
  const wait = `Supper in ${h ? `${h} h ` : ''}${m} min.`;
  return t < 14.5 ? `Dinner’s light. It says very little. ${wait}` : t < 16.75 ? `Lengthening. ${wait}` : `Long enough to make out. ${wait}`;
}

const STRIP = [[4, '#0a0d2c'], [6.4, '#0a0d2c'], [7, '#f08a7a'], [8, '#ffd66b'], [13, '#fff3b0'], [17, '#ffd66b'], [18, '#ff9a3d'], [19, '#e0507a'], [19.25, '#5560b0'], [19.6, '#3a4288'], [25, '#3a4288'], [25.2, '#0a0d2c'], [28, '#0a0d2c']];
document.documentElement.style.setProperty('--strip', `linear-gradient(90deg, ${STRIP.map(([h, c]) => `${c} ${((h - 4) / 24 * 100).toFixed(2)}%`).join(', ')})`);

let lastMotto = '';
function show() {
  const t = tableHours();
  render(t);
  if (document.activeElement !== sunInput || !dragging) sunInput.value = stripMinutes(t);
  const c = clockText(t), m = mottoText(t);
  clockEl.textContent = c;
  if (m !== lastMotto) { mottoEl.textContent = m; lastMotto = m; }
  sunInput.setAttribute('aria-valuetext', `${c}. ${m}`);
  const cd = candleAt(t), dark = t < SUNRISE - 0.4 || t >= SUNSET + 0.25;
  const root = document.documentElement.style;
  root.setProperty('--ink', dark ? '#f3e9c8' : '#1c2468');
  root.setProperty('--paper', dark ? '#141a45' : '#f6f3ea');
  root.setProperty('--orb', cd.on ? '#ffb53a' : dark ? '#c9d0f2' : t > 17.3 ? '#ff8a2e' : '#ffd23e');
  const away = Math.abs(offset) > 1 / 60;
  nowBtn.hidden = !away;
  if (away) nowBtn.textContent = `back to ${clockText(realHours())}`;
}

let dragging = false;
sunInput.addEventListener('input', () => { setPlaying(false); offset = sunInput.value / 60 - realHours(); show(); });
sunInput.addEventListener('pointerdown', () => { dragging = true; });
addEventListener('pointerup', () => { dragging = false; });
const nudge = (minutes) => { setPlaying(false); offset += minutes / 60; show(); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#plain').open = false; return; }
  if (e.target.closest?.('#plain') || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
  if (step) { e.preventDefault(); nudge(e.shiftKey ? Math.sign(step) : step); }
  else if (e.key === 'Home' || e.key === 'n') { e.preventDefault(); goNow(); }
  else if ((e.key === ' ' || e.key === 'p') && !e.target.closest?.('button, summary, input, [role="button"]')) { e.preventDefault(); cancelAnimationFrame(sweep); setPlaying(!playing); }
  else if (e.key === 'Escape') $('#plain').open = false;
});

// turn the day by pulling anywhere on the cloth
let pull = null;
svg.addEventListener('pointerdown', (e) => { setPlaying(false); cancelAnimationFrame(sweep); pull = { x: e.clientX, offset }; svg.setPointerCapture(e.pointerId); });
svg.addEventListener('pointermove', (e) => { if (!pull) return; offset = pull.offset + (e.clientX - pull.x) / Math.max(W, 600) * 9; show(); });
const drop = () => { pull = null; };
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);

let sweep = 0;
function goNow() {
  cancelAnimationFrame(sweep); setPlaying(false);
  if (reduce.matches) { offset = 0; show(); return; }
  // go back the short way round the clock
  const from = ((offset + 12) % 24 + 24) % 24 - 12, start = performance.now();
  const step = (now) => { const k = clamp((now - start) / 900); offset = from * (1 - k * k * (3 - 2 * k)); show(); if (k < 1) sweep = requestAnimationFrame(step); };
  sweep = requestAnimationFrame(step);
}
nowBtn.addEventListener('click', goNow);

// ---------- the day runs by itself ----------
// Table hours per second, by the hour: quick through the wordless middle of the day and the small hours,
// and slowing wherever there is something to read (most of all at six) so that it can be read.
const DWELL = [[18, 0.45, 0.03], [8, 0.3, 0.1], [20.5, 0.2, 0.05], [22, 0.2, 0.05], [23, 0.2, 0.05], [25, 0.2, 0.05]];
function pace(t) {
  const n = afterNoon(t);
  let v = 0.75 + 0.95 * smooth(9.3, 10.3, t) * (1 - smooth(14.3, 15.3, t)) + 1.45 * smooth(25.3, 25.9, n) * (1 - smooth(29.7, 30.4, n));
  for (const [at, wide, least] of DWELL) { const d = Math.abs(((t - at + 36) % 24) - 12); if (d < wide) v *= lerp(least, 1, smooth(0, 1, d / wide)); }
  return v;
}
const playBtn = $('#play'), live = $('#says p');
let playing = false, lastFrame = 0;
function setPlaying(on) {
  playing = on; lastFrame = 0;
  playBtn.textContent = on ? 'pause' : 'play';
  playBtn.setAttribute('aria-label', on ? 'Pause the day' : 'Let the day run');
  playBtn.classList.toggle('on', on);
  live.setAttribute('aria-live', on ? 'off' : 'polite');   // a running clock is not read out
}
playBtn.addEventListener('click', () => { cancelAnimationFrame(sweep); setPlaying(!playing); });

// ---------- start ----------
$('#plain').open = false;
await document.fonts.load('40px "League Gothic"', 'sūpan').catch(() => {});
layout();
// Unless an hour was asked for, the day starts in mid-afternoon and runs, so that supper comes within seconds.
// With reduced motion it waits at six instead. ?play=0 keeps the visitor's own hour, still, as before.
{ const want = query.get('play');
  if (!asked && want !== '0') offset = (reduce.matches && want !== '1' ? TRUE_AT : 15 + 2 / 3) - realHours();
  playBtn.hidden = false;
  setPlaying(want ? want === '1' : !asked && !reduce.matches); }
show();
let resizeTimer = 0;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { layout(); show(); }, 60); });
setInterval(() => { if (!pull && !dragging && !playing) show(); }, reduce.matches ? 20000 : 1000);
// the flame trembles
let nextFlick = 0;
function tremble(now) {
  if (!reduce.matches && candleAt(tableHours()).on && now > nextFlick) { flick = Math.random() * 2 - 1; nextFlick = now + 90 + Math.random() * 160; if (!playing) show(); }
  if (playing && !document.hidden) {   // a hidden tab stops the clock, and a long gap is not made up
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
    lastFrame = now;
    if (dt) { offset += pace(tableHours()) * dt; show(); }
  } else lastFrame = 0;
  requestAnimationFrame(tremble);
}
requestAnimationFrame(tremble);
