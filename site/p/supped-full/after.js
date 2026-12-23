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

  const lid = (word, color) => `<svg viewBox="-100 -100 200 200" aria-hidden="true">
    <rect x="-86" y="-80" width="180" height="176" rx="46" fill="#1d0503" opacity=".35"/>
    <rect x="-92" y="-92" width="184" height="184" rx="46" fill="${color}" ${ink()}/>
    <rect x="-74" y="-74" width="148" height="148" rx="32" fill="none" stroke="${CHINA}" stroke-width="3" opacity=".6"/>
    ${line('M-62 -44Q-56 -62 -36 -66', '#fff', 7)}
    <g transform="rotate(-7)">${path('M-76 -22L74 -25L79 -10L72 2L80 20L74 26L-74 24L-80 10L-72 -2L-79 -14Z', '#f1dfae', ink(1.6))}
    <text y="11" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-weight="700" font-size="${word.length > 7 ? 29 : 36}" fill="#21305f">${word}</text></g></svg>`;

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
        <span class="inside">${svg(inside)}</span><span class="lid">${lid(word, lids[i % lids.length])}</span></button>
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
  let step = 0;
  let steps = 0;
  let share = 1;

  function offer(had) {
    const wash = $('wash');
    wash.hidden = had === 0;
    wash.textContent = 'Stay and wash up';
    step = 0;
  }

  $('wash').addEventListener('click', () => {
    const setting = $('setting');
    const dirty = [...setting.querySelectorAll('.dish:not(.washed)')];
    if (!step) {
      steps = Math.min(talk.length, dirty.length);
      share = Math.ceil(dirty.length / steps);
      steps = Math.ceil(dirty.length / share);
      document.documentElement.classList.add('is-washing');
    }
    dirty.slice(-share).forEach((el) => {
      const n = setting.querySelectorAll('.washed').length;
      el.classList.add('washed');
      // Clean and stacked along the bottom of the cloth.
      el.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true">${circle(5, 8, 94, '#1d0503', 'opacity=".3"')}${circle(0, 0, 94, CHINA, ink(4))}${circle(0, 0, 70, 'none', 'stroke="#21459b" stroke-width="9"')}${circle(0, 0, 54, 'none', `stroke="${INK}" stroke-width="2" opacity=".4"`)}</svg>`;
      Object.assign(el.style, { left: `${10 + (n % 11) * 8}%`, top: `${93 - Math.floor(n / 11) * 9}%`, width: '17%', height: '17%', zIndex: String(n + 1) });
    });
    window.Sound.washed();
    const done = step === steps - 1;
    $('said').textContent = done ? 'Oh. So you can just come over.' : talk[step];
    $('verdict').textContent = done ? 'No supper required.' : '';
    $('verdict').hidden = !done;
    $('wash').textContent = 'Dry the next one';
    step += 1;
    if (done) {
      const flowers = document.createElement('div');
      flowers.className = 'dish came';
      Object.assign(flowers.style, { left: '50%', top: '42%', width: '30%', height: '30%' });
      flowers.innerHTML = svg('flowers');
      setting.append(flowers);
      setting.setAttribute('aria-label', 'A clean cloth, a stack of washed plates, and the flowers.');
      $('wash').hidden = true;
      $('again').focus({ preventScroll: true });
    }
    $('status').textContent = `${$('said').textContent} ${$('verdict').textContent}`;
  });

  window.After = { bag, open, offer };
})();
