// What comes after "enough": a bag for next time, and the washing up.
// The only thing ever stored is how many courses were served, in this browser.
(() => {
  const $ = (id) => document.getElementById(id);
  const { svg, kit } = window.Dishes;
  const { CHINA, INK, path, line, ink, circle } = kit;
  const KEY = 'supped-full:bag';

  // Storage can be switched off; then there is simply no bag.
  const bag = {
    read() {
      try {
        const had = JSON.parse(localStorage.getItem(KEY))?.had;
        return Number.isInteger(had) && had > 0 && had <= 12 ? had : 0;
      } catch { return 0; }
    },
    pack(had) {
      try { localStorage.setItem(KEY, JSON.stringify({ had })); return true; } catch { return false; }
    },
    clear() {
      try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ }
    },
  };

  // [label on the lid, what is inside, the note under it], in serving order.
  const goods = [
    ['soup', 'soup:half', 'Warm it slowly.'],
    ['bread', 'bread:half', 'It toasts well tomorrow.'],
    ['dumplings', 'dumplings:half', 'These freeze, if you like.'],
    ['the green', 'mash:half', 'The peas went in after all.'],
    ['roast', 'roast:half', 'I saved you the good part.'],
    ['casserole', 'casserole:half', 'Bring the dish back. Or don’t.'],
    ['sausages', 'sausages:half', 'Nobody has to know.'],
    ['pie', 'pie:half', 'Share it with whoever you like.'],
    ['jelly', 'jelly:half', 'It travels badly. Sorry.'],
    ['for you', 'cake:half', 'The lettering survived. Mostly.'],
    ['trifle', 'trifle:half', 'I’m glad you came.'],
  ];
  const spare = ['the spare', 'keys', 'My spare key. Come when you’re not hungry.'];
  const lids = ['#2b8a93', '#e9a52b', '#c2162e', '#7d93e0', '#3f7a2c', '#f29ab0'];

  const lid = (word, color, round) => `<svg viewBox="-100 -100 200 200" aria-hidden="true">
    <rect x="-86" y="-80" width="180" height="176" rx="${round ? 90 : 34}" fill="#1d0503" opacity=".35"/>
    <rect x="-92" y="-92" width="184" height="184" rx="${round ? 92 : 34}" fill="${color}" ${ink()}/>
    <rect x="-74" y="-74" width="148" height="148" rx="${round ? 74 : 22}" fill="none" stroke="${CHINA}" stroke-width="3" opacity=".6"/>
    ${line('M-62 -44Q-56 -62 -36 -66', '#fff', 7)}
    <g transform="rotate(-7)">${path('M-76 -22L74 -25L79 -10L72 2L80 20L74 26L-74 24L-80 10L-72 -2L-79 -14Z', '#f1dfae', ink(1.6))}
    <text y="11" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-weight="700" font-size="${word.length > 7 ? 29 : 36}" ${word.length > 6 ? 'textLength="128" lengthAdjust="spacingAndGlyphs"' : ''} fill="#21305f">${word}</text></g></svg>`;

  function open(had) {
    const list = goods.slice(0, Math.min(had, goods.length));
    // Six places at most: a few from across the evening, and the key if you got as far as the house.
    const want = had >= 10 ? 5 : 6;
    const picked = list.length <= want ? list : Array.from({ length: want }, (_, i) => list[Math.round((i * (list.length - 1)) / (want - 1))]);
    if (had >= 10) picked.push(spare);
    const ul = $('boxes');
    ul.textContent = '';
    picked.forEach(([word, inside, noteText], i) => {
      const li = document.createElement('li');
      li.style.setProperty('--turn', `${((i * 37) % 11) - 5}deg`);
      li.innerHTML = `<button type="button" class="box" aria-expanded="false" aria-label="Open the container labeled ${word}">
        <span class="inside">${svg(inside)}</span><span class="lid">${lid(word, lids[i % lids.length], i % 2 === 0)}</span></button>
        <p class="tag" role="status"></p>`;
      const box = li.querySelector('.box');
      box.addEventListener('click', () => {
        const opened = box.getAttribute('aria-expanded') !== 'true';
        box.setAttribute('aria-expanded', String(opened));
        box.setAttribute('aria-label', `${opened ? 'Close' : 'Open'} the container labeled ${word}`);
        li.querySelector('.tag').textContent = opened ? noteText : '';
      });
      ul.append(li);
    });
  }

  // ---- Washing up: the same dishes leave the cloth, one press at a time. ----

  const talk = [
    'You don’t have to. … All right. I’ll wash, you dry.',
    'How has your week been?',
    'You don’t have to answer. It’s nice just having someone by the sink.',
    'The people next door got a dog. Very small. Very loud.',
    'My mother never sat down either. I don’t think anyone asked her to.',
    'I never learned how to have someone over without feeding them.',
    'This is all right, though. Isn’t it.',
  ];
  // Cloth and flowers are not washing.
  const stays = ['napkin', 'flowers', 'ownPlate'];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let batches = null; // what is still to be washed, a press at a time
  let step = 0;
  let racked = 0;
  let towel = null;

  function offer(had) {
    const wash = $('wash');
    wash.hidden = had === 0;
    wash.textContent = 'Stay and wash up';
    batches = null;
    step = 0;
    racked = 0;
  }

  // Washed things keep their own shapes.
  const rim = `fill="none" stroke="#21459b"`;
  const clean = (spec) => {
    const name = spec.split(':')[0];
    if (name === 'sausages') return `<g transform="rotate(38)">${path('M70 -14L150 -10Q162 0 150 10L70 14Z', '#2c2a2b', ink())}</g>${circle(0, 0, 84, '#565253', ink())}${circle(0, 0, 70, '#2a2728')}${line('M-56 -30A64 64 0 0 1 -18 -62', '#a7a1a4', 5)}`;
    if (name === 'casserole') return `<rect x="-86" y="-66" width="172" height="132" rx="30" fill="#2b8a93" ${ink(4)}/><rect x="-68" y="-48" width="136" height="96" rx="20" fill="${CHINA}" ${ink(2)}/>`;
    if (name === 'bread') return `${circle(0, 0, 78, '#a5621f', ink(4))}${circle(0, 0, 63, '#6e3a12', ink(2))}${circle(0, 0, 71, 'none', 'stroke="#e2a352" stroke-width="4" stroke-dasharray="9 8"')}`;
    if (name === 'dumplings') return kit.china(98, 70, 'scallop');
    if (name === 'roast') return kit.china(99, 78, 'flower');
    if (name === 'pie') return `${circle(0, 0, 90, '#9aa4ab', ink(4))}${circle(0, 0, 70, '#c6ced3', ink(2))}`;
    if (name === 'trifle') return `${circle(0, 0, 92, '#d7ecef', ink(4))}${circle(0, 0, 66, '#eef7f8', ink(2))}`;
    if (name === 'finished') return svg('emptyBowl').replace(/^<svg[^>]*>|<\/svg>$/g, '');
    return `${circle(0, 0, 94, CHINA, ink(4))}${circle(0, 0, 70, 'none', 'stroke="#21459b" stroke-width="9"')}${circle(0, 0, 54, 'none', `stroke="${INK}" stroke-width="2" opacity=".4"`)}`;
  };
  const drawn = (inner) => `<svg viewBox="-100 -100 200 200" aria-hidden="true">${inner}</svg>`;
  const cup = ([sx, sy]) => `<svg viewBox="-100 -100 200 200" aria-hidden="true">${circle(sx, sy, 92, '#1d0503', 'opacity=".3"')}${circle(0, 0, 92, CHINA, ink(3))}${circle(0, 0, 76, 'none', `${rim} stroke-width="7"`)}<rect x="40" y="-14" width="52" height="28" rx="14" fill="${CHINA}" ${ink(3)}/>${circle(0, 0, 52, CHINA, ink(3))}${circle(0, 0, 40, '#e8e0cc')}</svg>`;
  const basin = `<svg viewBox="0 0 310 110" aria-hidden="true">
    <rect x="10" y="14" width="300" height="92" rx="40" fill="#1d0503" opacity=".35"/>
    <rect x="4" y="4" width="300" height="92" rx="40" fill="#c3cad0" ${ink(3)}/><rect x="18" y="16" width="272" height="68" rx="30" fill="#5fa8c8" ${ink(2)}/></svg>`;
  // Suds float above whatever is in the water.
  const suds = `<svg viewBox="0 0 310 110" aria-hidden="true">${[[46, 66, 17], [70, 78, 11], [96, 74, 7], [236, 70, 19], [262, 56, 11], [210, 80, 9], [256, 30, 7], [56, 34, 8]].map(([x, y, r]) => circle(x, y, r, '#f4fbff', ink(1))).join('')}</svg>`;
  const cloth = `<svg viewBox="-60 -80 120 160" aria-hidden="true"><rect x="-44" y="-62" width="96" height="134" fill="#1d0503" opacity=".3"/>${path('M-50 -70H46V64H-50Z', '#f4efe2', ink(3))}${line('M-30 -70V64M26 -70V64', '#c0392b', 8)}</svg>`;

  function piece(setting, cls, html, box) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    Object.assign(el.style, box);
    setting.append(el);
    return el;
  }

  // Positions on the square of cloth, in percent: [across, down, size].
  const IN_WATER = [20, 90, 19];
  const ON_TOWEL = [52, 89, 19];
  const onRack = (n) => [70 + (n % 4) * 7.5, 93 - Math.floor(n / 4) * 6, 15];
  const box = ([x, y, s]) => ({ left: `${x}%`, top: `${y}%`, width: `${s}%`, height: `${s}%` });

  function begin(setting) {
    const all = [...setting.querySelectorAll('.dish')];
    // Make room below for the sink.
    all.forEach((el) => { el.style.top = `${parseFloat(el.style.top) * .74 + 4}%`; });
    // What the host wrapped stays wrapped: it keeps.
    const dirty = all.filter((el) => !stays.includes(el.dataset.spec.split(':')[0]) && el.dataset.spec.split(':')[1] !== 'foil' && el.dataset.spec !== 'across').reverse();
    const share = Math.max(1, Math.ceil(dirty.length / (talk.length - 1)));
    batches = [];
    for (let i = 0; i < dirty.length; i += share) batches.push(dirty.slice(i, i + share));
    document.documentElement.classList.add('is-washing');
    piece(setting, 'sink', basin, {});
    towel = piece(setting, 'towel', cloth, box([ON_TOWEL[0], ON_TOWEL[1], 17]));
    piece(setting, 'sink suds', suds, {});
  }

  // Off the cloth and into the water.
  function soak(el, n) {
    el.style.setProperty('--r', '0deg');
    el.classList.add('wet');
    Object.assign(el.style, box([IN_WATER[0] + n * 6, IN_WATER[1] - n * 2, IN_WATER[2]]));
  }

  // Out of the water, across the towel, onto the stack.
  function dry(el) {
    const to = box(onRack(racked));
    el.style.zIndex = String(10 + racked);
    racked += 1;
    const shine = () => { el.innerHTML = drawn(clean(el.dataset.spec)); el.classList.remove('wet'); };
    if (still.matches || !el.animate) {
      shine();
      Object.assign(el.style, to);
      return;
    }
    const from = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height };
    Object.assign(el.style, to);
    el.animate([from, { ...box(ON_TOWEL), offset: .3 }, { ...box(ON_TOWEL), offset: .7 }, to], { duration: 1100, easing: 'ease-in-out' });
    towel.animate([{ transform: 'translate(-50%, -50%) rotate(0deg)' }, { transform: 'translate(-70%, -56%) rotate(-14deg)' }, { transform: 'translate(-30%, -44%) rotate(12deg)' }, { transform: 'translate(-50%, -50%) rotate(0deg)' }], { delay: 300, duration: 460 });
    // While it is under the towel it comes clean.
    towel.classList.add('wiping');
    setTimeout(() => { shine(); towel.classList.remove('wiping'); }, 700);
  }

  let busy = 0;
  $('wash').addEventListener('click', () => {
    const now = performance.now();
    if (now - busy < 500) return; // one plate at a time
    busy = now;
    const setting = $('setting');
    const first = !batches;
    if (first) begin(setting);
    else batches[step - 1].forEach(dry);
    const done = !first && step === batches.length;
    if (!done) batches[step]?.forEach(soak);
    window.Sound.washed();
    $('said').textContent = done ? 'Oh. So you can just come over.' : talk[Math.min(step, talk.length - 1)];
    $('verdict').textContent = done ? 'No supper required.' : '';
    $('verdict').hidden = !done;
    $('wash').textContent = 'Dry the next one';
    step += 1;
    if (done || !batches.length) {
      piece(setting, 'dish came', svg('flowers'), box([50, 50, 22])).style.setProperty('--r', '0deg');
      // The left cup is turned right round, so its shadow is drawn turned back, to fall the way the others do.
      [29, 71].forEach((x, i) => piece(setting, 'dish came', cup(i ? [7, 10] : [-10.5, -6.3]), box([x, 51, 20])).style.setProperty('--r', `${i ? -24 : 204}deg`));
      // The parcels are put by, down both sides.
      [...setting.querySelectorAll('.dish')].filter((el) => el.dataset.spec?.split(':')[1] === 'foil').forEach((el, i) => Object.assign(el.style, box([i % 2 ? 94 : 6, 24 + Math.floor(i / 2) * 11, 13])));
      setting.querySelectorAll('[data-spec="flowers"]').forEach((el) => el.remove());
      setting.setAttribute('aria-label', 'A clean cloth, the dry washing stacked by the sink, the flowers, and two empty cups.');
      $('wash').hidden = true;
      $('again').focus({ preventScroll: true });
    }
    $('status').textContent = `${$('said').textContent} ${$('verdict').textContent}`;
  });

  window.After = { bag, open, offer };
})();
