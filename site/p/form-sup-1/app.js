(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const TICK = '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M9 25c3 3 5 6 7 11C20 24 27 13 39 5"/></svg>';
const TICK2 = '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M7 21c4 4 6 9 8 13C20 22 29 12 41 8"/></svg>';
const state = { q1: null, inches: 48, stage: 0, laid: false };

/* dates come from the visitor's own clock and go nowhere */
const now = new Date();
const ago = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
const fmt = (d, o) => d.toLocaleDateString('en-US', o);
$('[data-today]').textContent = fmt(now, { month: 'short', day: 'numeric', year: 'numeric' });
$$('[data-day]').forEach((e) => { const d = ago(+e.dataset.day); e.textContent = 'long' in e.dataset ? fmt(d, { weekday: 'long' }) : fmt(d, { weekday: 'short' }) + '.'; });
function missed() {
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes() - 720;
  const at = n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const h = Math.floor(Math.abs(m) / 60), q = Math.abs(m) % 60;
  const span = [h && `${h} hour${h > 1 ? 's' : ''}`, q && `${q} minute${q > 1 ? 's' : ''}`].filter(Boolean).join(' and ');
  $('[data-missed]').textContent = !m ? 'It is noon exactly. Hurry.' : m > 0 ? `It is now ${at}. You have missed it by ${span}.` : `It is now ${at}. You are ${span} early, and at the wrong window.`;
}

const stage = (n) => { if (n > state.stage) { state.stage = n; document.body.dataset.stage = n; } };
const say = (el, html) => { el.innerHTML = html; el.classList.toggle('on', !!html); };
const show = (el) => { el.classList.add('in'); };
const hide = (el) => { el.classList.remove('in'); };
function tick(input) {
  $$(`input[name="${input.name}"]`).forEach((i) => { $('.box', i.parentElement).innerHTML = ''; i.parentElement.classList.remove('corrected'); $('.box', i.parentElement).classList.remove('dept'); });
  $('.box', input.parentElement).innerHTML = TICK;
}

/* Part 1 */
const NOTE1 = {
  sup: ['English has this verb twice. One is Old English, <i>sūpan</i>, to sip. The other is a cousin that settled in France, took up the evening meal, and came over with it. You have checked both.', 'I checked all four. nobody stopped me.'],
  sip: ['A small sup. The time allowed for this form has been amended, at upper left.', 'take as long as you like. really.'],
  sop: ['Bread, put in something wet. The word <i>supper</i> has it in the family. See the square at the top of this form.', 'there was bread at my interview.'],
  slurp: ['From the Dutch, <i>slurpen</i>. Permitted.', 'it was very quiet in here until now.'],
};
$('#q1').addEventListener('change', (e) => {
  const again = state.q1; state.q1 = e.target.value; tick(e.target);
  say($('#r1'), NOTE1[state.q1][0]);
  $('#p1').textContent = NOTE1[state.q1][1];
  document.body.classList.add('said');
  if (state.q1 === 'sup') setTimeout(() => { if (state.q1 === 'sup') $('.box', e.target.parentElement).insertAdjacentHTML('beforeend', TICK2); }, calm.matches ? 0 : 900);
  $('#est').parentElement.innerHTML = state.q1 === 'sip' ? '<span id="est" class="struck">4 minutes</span><span class="ink">one evening</span>' : '<span id="est">4 minutes</span>';
  $('#soundrow').classList.toggle('on', state.q1 === 'slurp');
  if (!again) stage(1);
});

/* Part 2: the appeal */
const FIND = {
  din: {
    fashionable: 'The exhibit is clear. Fashionable people have dinner. Your word has been corrected.',
    rustic: "The exhibit is clear. This is dinner, being eaten by the wrong person.",
    hungry: 'The Bureau has no box for this. The matter goes to a joint meeting.',
  },
  sup: {
    fashionable: "The exhibit is clear. This is supper, with napkins.",
    rustic: 'The exhibit is clear. Rustics have supper. Your word has been corrected.',
    hungry: 'The Board has no box for this. The matter goes to a joint meeting.',
  },
};
let run = 0;
$('#q2').addEventListener('change', (e) => {
  run++; tick(e.target); missed();
  $$('#appeal .slip').forEach(hide);
  $$('#appeal input').forEach((i) => { i.checked = false; $('.box', i.parentElement).innerHTML = ''; });
  $$('#appeal .finding').forEach((f) => { f.textContent = ''; });
  show($(e.target.value === 'supper' ? '#din1' : '#sup1'));
  stage(2);
});
$('#appeal').addEventListener('change', (e) => {
  const who = e.target.name, ans = e.target.value, mine = ++run; tick(e.target);
  $('.finding', e.target.closest('.slip')).textContent = FIND[who][ans];
  const said = $(`#q2 input[value=${who === 'din' ? 'supper' : 'dinner'}]`), other = $(`#q2 input[value=${who === 'din' ? 'dinner' : 'supper'}]`);
  const fix = (who === 'din' && ans === 'fashionable') || (who === 'sup' && ans === 'rustic');
  said.parentElement.classList.toggle('corrected', fix);
  const b = $('.box', other.parentElement); b.innerHTML = fix ? TICK : ''; b.classList.toggle('dept', fix);
  const counter = $(who === 'din' ? '#sup2' : '#din2'), min = $('#minutes');
  if (ans === 'hungry') hide(counter);
  const wait = calm.matches ? 0 : 1;
  setTimeout(() => { if (run === mine && ans !== 'hungry') show(counter); }, 900 * wait);
  setTimeout(() => { if (run === mine) show(min); }, (ans === 'hungry' ? 900 : 1900) * wait);
});

/* Part 3 */
const NOTE4 = {
  yes: 'The Office does not refuse devils. It regulates spoons. Schedule L is attached.',
  no: 'The devil also checked no. Schedule L is attached.',
  ask: 'Few people do. Schedule L is attached.',
};
$('#who').addEventListener('input', (e) => { $('#across').textContent = e.target.value.trim() || 'the person across from you'; });
$('#q4').addEventListener('change', (e) => {
  tick(e.target); say($('#r4'), NOTE4[e.target.value]);
  show($('#schedL')); drawSpoon(); stage(3);
});

/* Schedule L */
const spoonPath = (L, s = 1) => {
  const w = 5 * s, W = 9 * s, a = 40 * s, b = 23 * s;
  return `<ellipse cx="${a}" rx="${a}" ry="${b}" cy="0"/><path d="M${a * 1.8} ${-w}L${L} ${-W}a${W} ${W} 0 0 1 0 ${2 * W}L${a * 1.8} ${w}z"/>`;
};
const steel = (L, s) => `<g transform="translate(4 7)" fill="#0003">${spoonPath(L, s)}</g><g fill="#d3d9da" stroke="#56666b" stroke-width="1.6">${spoonPath(L, s)}</g><ellipse cx="${36 * s}" cy="${2 * s}" rx="${27 * s}" ry="${14 * s}" fill="#b4bfc2"/><path d="M${90 * s} ${-1.5 * s}H${L - 6}" stroke="#f6f9f9" stroke-width="${2 * s}"/>`;
function drawSpoon() {
  const L = 60 + state.inches * (innerWidth < 760 ? 12 : 24);
  $('#spoonsvg').innerHTML = `<g transform="translate(6 32)">${steel(L, 1)}</g>`;
}
const verdict = (n) => n <= 8 ? 'A teaspoon. You have not read the authorities.'
  : n <= 18 ? 'An ordinary spoon. The authorities are disappointed.'
  : n <= 30 ? 'Nearly a ladle. You would have to sit well back.'
  : n <= 54 ? 'You cannot get this spoon to your own mouth. The Office is aware of this.'
  : 'You cannot get this spoon to your own mouth, or through the door. The Office is aware of this.';
$('#len').addEventListener('input', (e) => {
  state.inches = +e.target.value; $('#lenout').textContent = `${state.inches} in.`; drawSpoon();
  const v = verdict(state.inches); if ($('#rL').textContent !== v) $('#rL').textContent = v;
});
addEventListener('resize', () => { drawSpoon(); if (state.laid) { $('#closed').style.marginTop = `${6 - $('.title').offsetHeight}px`; drawTable(); } });
drawSpoon();

/* Part 4 */
const val = (id) => { const v = $('#' + id).value.replace(/\D/g, ''); $('#' + id).value = v; return v === '' ? null : +v; };
function sum() {
  const a = val('l5'), b = val('l6');
  if (a === null && b === null) { $('#l7').textContent = ''; say($('#r7'), ''); return; }
  const h = (a || 0) - (b || 0);
  $('#l7').textContent = String(h).replace('-', '\u2212');
  $('#r7').textContent = h > 0 ? '' : h === 0 ? 'If you are hungry anyway, this line is wrong. Keep the hunger.' : 'You have soup left over. Remember this at line 8.';
  stage(4);
}
['l5', 'l6'].forEach((id) => $('#' + id).addEventListener('input', sum));
$$('[data-step]').forEach((b) => b.addEventListener('click', () => {
  const [id, d] = b.dataset.step.split(','), i = $('#' + id);
  i.value = Math.min(99, Math.max(0, (val(id) || 0) + +d)); sum();
}));

/* line 8: someone is across from you */
const top = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
function arrive(asked) {
  const c = $('#clerk'); if (c.classList.contains('in')) return;
  show(c); stage(5); $('#look').textContent = 'hello.'; $('#look').classList.add('hello');
  if (!asked) return;
  c.focus({ preventScroll: true });
  scrollTo({ top: top(c) - Math.max(16, Math.min(260, innerHeight - c.offsetHeight - 60)), behavior: calm.matches ? 'auto' : 'smooth' });
}
$('#look').addEventListener('click', () => arrive(true));
// A visitor who has answered anything and stops at Part 5 without looking up still meets the clerk.
let idle;
new IntersectionObserver((es) => {
  clearTimeout(idle);
  if (es[es.length - 1].isIntersecting && state.q1) idle = setTimeout(() => arrive(false), 5000);
}, { threshold: .9 }).observe($('.last'));

$('#grant').addEventListener('click', () => {
  if (state.laid) return;
  $('#clerk').classList.add('done'); $('#clerk').focus({ preventScroll: true });
  $('#oh').textContent = '';
  const wait = calm.matches ? 0 : 1;
  setTimeout(() => { $('#oh').textContent = 'oh.'; }, 900 * wait);
  setTimeout(() => { $('#oh').insertAdjacentHTML('beforeend', '<br>nobody has used that stamp before. part 5 is yours.'); }, 2300 * wait);
  setTimeout(() => {
    $('#l9').textContent = "it's enough";
    $('.last').classList.add('granted-all'); $('#form').classList.add('granted-form');
    layTable(); stage(6);
  }, 1700 * wait);
});

/* Supper: a second form is laid head to head with this one, and the header is what it always was. */
const END = {
  sup: 'sup.', sip: "no hurry now.", sop: 'the bread is for the soup.', slurp: 'go on, slurp. the other two offices have gone home.',
};
function layTable() {
  state.laid = true;
  const desk = $('#desk'), form = $('#form'), before = form.getBoundingClientRect().top;
  document.documentElement.style.overflowAnchor = 'none';
  const opp = document.createElement('div'); opp.className = 'sheet opposite'; opp.setAttribute('aria-hidden', 'true');
  opp.append($('.strip', form).cloneNode(true), $('#band').cloneNode(true));
  $('.others', opp).remove(); $('.no b', opp).textContent = '000001'; $$('[id]', opp).forEach((e) => { if (!/^(g1|g2|ringtext)$/.test(e.id)) e.removeAttribute('id'); });
  $('.est .val', opp).textContent = '3 days';
  $('[data-today]', opp).textContent = fmt(ago(2), { month: 'short', day: 'numeric', year: 'numeric' });
  desk.insertBefore(opp, form);
  desk.classList.toggle('short', state.inches <= 30);
  const card = document.createElement('section'); card.className = 'closed'; card.id = 'closed'; card.tabIndex = -1; card.setAttribute('aria-label', 'Closed for supper');
  card.innerHTML = `<h2>Closed for supper</h2><p class="pencil">${state.inches > 30
    ? "your spoon won't reach your mouth. it reaches mine, and mine reaches yours."
    : 'you brought a short spoon, so I have moved my side in. mind your elbows.'}</p><p class="pencil">it's hot. ${END[state.q1] || ''}</p><p class="again"><button type="button">Take a fresh form</button><a href="../../">Other forms</a></p>`;
  $('button', card).addEventListener('click', () => { scrollTo(0, 0); location.reload(); });
  $('.title', form).after(card);
  card.style.marginTop = `${6 - $('.title', form).offsetHeight}px`;
  desk.insertAdjacentHTML('beforeend', '<svg class="table" aria-hidden="true"></svg><div class="lamp" aria-hidden="true"></div>');
  drawTable();
  scrollBy({ top: form.getBoundingClientRect().top - before, behavior: 'instant' });
  // The lamp is on only while the table is in view, so the rest of the form stays readable.
  new IntersectionObserver((es) => { const on = es[es.length - 1].isIntersecting; desk.classList.toggle('lit', on); if (on) desk.classList.add('served'); }, { threshold: .3 }).observe($('#band'));
}
$('#up').addEventListener('click', (e) => {
  e.preventDefault(); $('#closed').focus({ preventScroll: true });
  const over = $('#closed').getBoundingClientRect().bottom + scrollY + 14 - innerHeight;
  const far = $('.opposite .plate').getBoundingClientRect(), keep = far.top + scrollY + far.height * .16;
  scrollTo({ top: Math.max(0, Math.min(over, keep)), behavior: calm.matches ? 'auto' : 'smooth' });
});

function drawTable() {
  const desk = $('#desk'), D = desk.getBoundingClientRect(), svg = $('.table', desk);
  const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - D.left + r.width / 2, y: r.top - D.top + r.height / 2, w: r.width, h: r.height }; };
  const mine = $('#band'), theirs = $('.opposite .band');
  const s = at($('.plate', mine)).w / 300;
  const bowl = (p, i) => `<g class="item" style="--i:${i}"><circle cx="${p.x + 5 * s}" cy="${p.y + 8 * s}" r="${97 * s}" fill="#0003"/><circle cx="${p.x}" cy="${p.y}" r="${97 * s}" fill="#fdfaf0"/><circle cx="${p.x}" cy="${p.y}" r="${91 * s}" fill="none" stroke="#1f3fae" stroke-width="${2.4 * s}"/><circle cx="${p.x}" cy="${p.y}" r="${82 * s}" fill="#d8d0bb"/><circle cx="${p.x + 1.5 * s}" cy="${p.y + 3 * s}" r="${78 * s}" fill="#de5420"/><path d="M${p.x - 60 * s} ${p.y - 14 * s}a${62 * s} ${62 * s} 0 0 1 ${44 * s} ${-44 * s}" fill="none" stroke="#f7a25c" stroke-width="${6 * s}" stroke-linecap="round"/>${[[-30, 26, 7], [22, 40, 5], [40, -18, 6], [-8, -36, 5], [-46, 4, 4], [4, 52, 4]].map(([x, y, r]) => `<circle cx="${p.x + x * s}" cy="${p.y + y * s}" r="${r * s}" fill="#f0823a"/>`).join('')}${[[-20, -8, 20], [14, 20, 70], [30, 34, -30], [-34, 44, 50], [10, -50, 10]].map(([x, y, r]) => `<rect x="${p.x + x * s}" y="${p.y + y * s}" width="${9 * s}" height="${3.4 * s}" rx="${1.7 * s}" fill="#2f7a3b" transform="rotate(${r} ${p.x + x * s} ${p.y + y * s})"/>`).join('')}</g>`;
  const bread = (p, i, turn) => { const k = p.w / 148; return `<g class="item" style="--i:${i}"><g transform="translate(${p.x} ${p.y}) rotate(${turn}) scale(${k})"><path d="M-46-34c-16-22 10-34 46-34s66 12 48 34c-6 8-4 14-4 24v52c0 8-4 12-12 12h-64c-8 0-12-4-12-12v-52c0-10 4-16-2-24z" fill="#0003" transform="translate(4 7)"/><path d="M-46-34c-16-22 10-34 46-34s66 12 48 34c-6 8-4 14-4 24v52c0 8-4 12-12 12h-64c-8 0-12-4-12-12v-52c0-10 4-16-2-24z" fill="#a5602a"/><path d="M-38-36c-12-16 10-24 38-24s52 8 40 24c-6 8-4 14-4 24v50c0 6-2 8-8 8h-56c-6 0-8-2-8-8v-50c0-10 2-16-2-24z" fill="#f3d9a0"/><g fill="#dcb876"><ellipse cx="-14" cy="-26" rx="5" ry="3"/><ellipse cx="16" cy="-8" rx="4" ry="6"/><ellipse cx="-10" cy="14" rx="6" ry="4"/><ellipse cx="12" cy="28" rx="5" ry="3"/><ellipse cx="22" cy="-36" rx="4" ry="3"/></g></g></g>`; };
  const glass = (p, i) => { const r = p.w * .4; return `<g class="item" style="--i:${i}"><circle cx="${p.x + 4 * s}" cy="${p.y + 7 * s}" r="${r}" fill="#0003"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="#eaf5f6"/><circle cx="${p.x}" cy="${p.y}" r="${r * .86}" fill="#8fc3cf"/><circle cx="${p.x + r * .06}" cy="${p.y + r * .08}" r="${r * .7}" fill="#a9d6de"/><path d="M${p.x - r * .5} ${p.y - r * .1}a${r * .52} ${r * .52} 0 0 1 ${r * .4} ${-r * .4}" fill="none" stroke="#fff" stroke-width="${r * .11}" stroke-linecap="round"/></g>`; };
  const fork = (p, i, turn) => { const k = p.h / 300; return `<g class="item" style="--i:${i}"><g transform="translate(${p.x} ${p.y}) rotate(${turn}) scale(${k})"><path id="" d="M-14-128v46c0 12 9 15 10 20l-3 180a7 7 0 0 0 14 0l-3-180c1-5 10-8 10-20v-46h-5v42h-5v-42h-6v42h-6v-42z" fill="#0003" transform="translate(4 6)"/><path d="M-14-128v46c0 12 9 15 10 20l-3 180a7 7 0 0 0 14 0l-3-180c1-5 10-8 10-20v-46h-5v42h-5v-42h-6v42h-6v-42z" fill="#d3d9da" stroke="#56666b" stroke-width="1.4"/></g></g>`; };
  const a = at($('.plate', mine)), b = at($('.plate', theirs)), long = state.inches > 30;
  const gap = a.y - b.y, off = 176 * s;
  const spoon = (from, to, L, i) => { const ang = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI; return `<g class="item" style="--i:${i}"><g transform="translate(${from.x} ${from.y}) rotate(${ang})">${steel(L, s)}</g></g>`; };
  const reach = Math.hypot(off, gap) + 20 * s, own = (96 + state.inches * 4) * s;
  const spoons = long
    ? spoon({ x: b.x + 22 * s, y: b.y - 6 * s }, { x: a.x + off, y: a.y }, reach, 6) + spoon({ x: a.x - 22 * s, y: a.y + 6 * s }, { x: b.x - off, y: b.y }, reach, 7)
    : spoon({ x: a.x, y: a.y }, { x: a.x + 100, y: a.y + 70 }, own, 6) + spoon({ x: b.x, y: b.y }, { x: b.x - 100, y: b.y - 70 }, own, 7);
  const steam = [a, b].map((p) => `<g class="steam" fill="none" stroke="#fff" stroke-width="${3.4 * s}" stroke-linecap="round">${[-26, 4, 32].map((x, i) => `<path style="animation-delay:-${i * 1.6}s" d="M${p.x + x * s} ${p.y + 8 * s}q${-14 * s} ${-16 * s} 0 ${-32 * s}t0 ${-32 * s}"/>`).join('')}</g>`).join('');
  svg.setAttribute('height', desk.scrollHeight);
  svg.innerHTML = fork(at($('.fork', theirs)), 0, 180) + fork(at($('.fork', mine)), 0, 0) + bowl(b, 1) + bowl(a, 2) + bread(at($('.photo', theirs)), 3, 172) + bread(at($('.photo', mine)), 4, -6) + glass(at($('.seal', theirs)), 5) + glass(at($('.seal', mine)), 5) + `<g class="item" style="--i:8">${steam}</g>` + spoons;
  desk.style.setProperty('--ly', `${(a.y + b.y) / 2 + 40 * s}px`);
  desk.style.setProperty('--lr', `${Math.max(innerWidth * .42, 300 + 60 * s)}px`);
}
})();
