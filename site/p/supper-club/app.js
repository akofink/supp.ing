(() => {
  const $ = (s) => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const KEY = 'supper-chair';

  // The club keeps meeting: dates follow the visitor's calendar.
  const second = (y, m) => new Date(y, m, 8 + ((6 - new Date(y, m, 1).getDay() + 7) % 7));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = second(today.getFullYear(), today.getMonth());
  if (next < today) next = second(today.getFullYear(), today.getMonth() + 1);
  const last = second(next.getFullYear(), next.getMonth() - 1);
  const fmt = (d, o) => d.toLocaleDateString('en-US', o);
  $('#nextdate').textContent = +next === +today ? 'TONIGHT' : fmt(next, { weekday: 'short', month: 'long', day: 'numeric' });
  $('#lastdate').textContent = fmt(last, { month: 'short', day: 'numeric', year: 'numeric' });
  // every month between then and last month, one short line each
  const extra = { '2019-12': ' Snow.', '2021-2': ' Ice. Used candles.', '2022-11': ' Made the pie.', '2024-6': ' Window open.' };
  const run = document.createElement('ul');
  run.className = 'run';
  for (let d = second(2019, 7); d < last; d = second(d.getFullYear(), d.getMonth() + 1)) {
    const li = document.createElement('li');
    li.textContent = `${fmt(d, { month: 'short', year: 'numeric' })}. Set for ten.${extra[`${d.getFullYear()}-${d.getMonth() + 1}`] ?? ''}`;
    run.append(li);
  }
  $('#more').replaceWith(run);

  // Whose chair you take, what you bring, what Nadine says
  const DISH = {
    noodles: ['Dot', 'chicken and noodles', "You'll make the noodles? Then I'll sit down first, for once. Take the chair by me."],
    salad: ['Dot', 'the lime salad', "The green kind! Dot's card is in the tin. You sit in Dot's chair."],
    ham: ['Lu', 'a ham', "A ham! Lu's card says \"till it looks right.\" You take Lu's chair and good luck to you."],
    beans: ['Pete', 'baked beans', "Beans! Use the molasses, don't start. Pete's chair is yours."],
    rolls: ['Joyce', 'rolls', 'Rolls. Nobody has had that job but me since Joyce. Sit in her chair. Yes, please.'],
    potatoes: ['Marcy', 'scalloped potatoes', "Potatoes! Slice them THIN. Marcy's chair, and she was right about that."],
    pie: ['Arlo', 'a rhubarb pie', "Pie! Then you take the end seat by the window. Arlo always asked for it. Mine come out tough."],
    coffee: ['Len', 'the coffee', "Coffee! Good, mine's weak. Take Len's chair. His cup's out."],
    other: ['Dot', '', 'We have never once had that here. Sit up by me.'],
  };

  let you = null;
  try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s && DISH[s.dish]) you = s; } catch { /* private mode */ }
  const save = () => { try { you ? sessionStorage.setItem(KEY, JSON.stringify(you)) : sessionStorage.removeItem(KEY); } catch { /* fine */ } };

  // The table follows whatever you are reading.
  const rows = [...document.querySelectorAll('#entries > li')];
  const book = $('#book');
  const signup = $('#signup');
  const aside = $('aside');
  const cap = $('#cap');
  let shown = '';
  function render(slide) {
    const wide = innerWidth >= 1000;
    const top = wide ? 0 : aside.getBoundingClientRect().height;
    const line = top + (innerHeight - top) * 0.6;
    let row = null;
    if (scrollY > 40 && book.getBoundingClientRect().bottom > line && signup.getBoundingClientRect().top > innerHeight * 0.75) {
      for (const r of rows) { if (r.getBoundingClientRect().top < line) row = r; else break; }
    }
    const goneList = (row || rows[rows.length - 1]).dataset.gone;
    const key = `${row ? rows.indexOf(row) : 'now'}|${you ? you.dish + you.name : ''}`;
    if (key === shown) return;
    shown = key;
    const seat = !row && you ? { seat: DISH[you.dish][0], name: you.name } : null;
    window.supperTable.set({ gone: new Set(goneList.split(',')), you: seat, lit: !!seat }, slide);
    const when = row ? row.dataset.label : '';
    cap.textContent = row ? (row === rows[rows.length - 1] ? 'Last month' : row.classList.contains('fold') ? 'All the months since' : `Back in ${when}`) : (seat ? `${seat.name === 'You' ? "You're" : `${seat.name} is`} coming ${fmt(next, { month: 'long', day: 'numeric' })}.` : "Read the book. I'll set it like it was.");
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(false); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  // keep jumps and focused fields clear of the pinned table
  const clear = () => { document.documentElement.style.scrollPaddingTop = innerWidth >= 1000 ? '' : `${Math.ceil(aside.getBoundingClientRect().height) + 8}px`; };
  addEventListener('resize', clear);

  // The sheet and the book
  const form = $('#form');
  const yours = $('#yours');
  const sheet = $('#sheet');
  const original = sheet.innerHTML;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  function entry(who, date, text, cls) {
    const li = el('li', '', `entry ${cls}`);
    const by = el('p', '', 'by');
    by.append(el('b', who), ' ', el('time', date));
    li.append(by, el('p', text));
    return li;
  }
  const what = () => (you.dish === 'other' ? you.other : DISH[you.dish][1]);

  let timer = 0;
  function reply(delay) {
    clearTimeout(timer);
    const go = () => {
      const said = you.dish === 'other' ? `${you.other[0].toUpperCase()}${you.other.slice(1)}! ${DISH.other[2]}` : DISH[you.dish][2];
      yours.append(entry('Nadine', 'just now', said, 'host visitor'));
    };
    if (delay) timer = setTimeout(go, delay); else go();
  }

  function paint(fresh) {
    sheet.innerHTML = original;
    form.hidden = !!you;
    $('#signed').hidden = !you;
    if (!you) return;
    let tr = sheet.querySelector(`tr[data-dish="${you.dish}"]`);
    if (tr) {
      const td = tr.querySelector('td');
      td.replaceChildren(el('s', 'Nadine'), el('b', you.name, 'yourname'));
    } else {
      tr = sheet.insertRow();
      tr.append(el('th', you.other), el('td'));
      tr.cells[1].append(el('b', you.name, 'yourname'));
    }
    yours.replaceChildren(entry(you.name, fmt(today, { month: 'short', day: 'numeric', year: 'numeric' }), `Bringing ${what()}.`, 'guest visitor'));
    reply(fresh && !still.matches ? 1400 : 0);
  }

  $('#dish').addEventListener('change', (e) => { $('#otherwrap').hidden = e.target.value !== 'other'; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dish = $('#dish').value;
    const other = $('#other').value.trim();
    if (dish === 'other' && !other) { $('#other').focus(); return; }
    you = { dish, other, name: $('#name').value.trim() || 'You' };
    save();
    paint(true);
    shown = '';
    render(true);
    // bring the answer out from under the table on a narrow screen
    const under = innerWidth >= 1000 ? 0 : aside.getBoundingClientRect().height;
    const box = signup.getBoundingClientRect();
    if (box.top < under || box.top > innerHeight * 0.5) scrollBy(0, box.top - under - 8);
    $('#cancel').focus({ preventScroll: true });
  });
  $('#cancel').addEventListener('click', () => {
    you = null;
    save();
    clearTimeout(timer);
    paint(false);
    yours.replaceChildren(entry('Nadine', 'just now', "That's all right. I'll lay the place anyway.", 'host visitor'));
    shown = '';
    render(false);
    $('#dish').focus({ preventScroll: true });
  });

  // Webring
  const sites = [...document.querySelectorAll('.ring details')];
  let at = -1;
  $('#ringnav').hidden = false;
  $('#ringnav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ring]');
    if (!b) return;
    const step = +b.dataset.ring;
    const n = sites.length;
    at = step ? (((at < 0 ? (step > 0 ? -1 : 0) : at) + step + n) % n) : (at + 1 + Math.floor(Math.random() * (n - 1))) % n;
    sites.forEach((d, i) => { d.open = i === at; });
  });

  paint(false);
  render(false);
  clear();
})();
