// The host. Nothing here happens unless the visitor asks for it: there are no timers that serve.
(() => {
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const table = $('table'), host = $('host'), lineEl = $('line'), ask = $('ask'), more = $('more'),
    enough = $('enough'), enoughLabel = $('enough-label'), note = $('note'), count = $('count'),
    cleared = $('cleared'), said = $('said'), verdict = $('verdict'), status = $('status');
  const { svg, rng, has } = window.Dishes;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // d / p: where the course lands on a wide or a tall screen, as [across, down, size].
  // across and down are fractions of the screen; size is a fraction of its shorter side.
  const courses = [
    { dish: 'soup', name: 'soup', line: 'Just a little soup. Nothing fancy.', d: [.69, .52, .68], p: [.5, .59, .72], cloth: '#b9321e' },
    { dish: 'bread', name: 'bread', line: 'And bread, to sop it up. You can’t have soup without bread.', d: [.52, .19, .4], p: [.2, .39, .5], cloth: '#b52f1d' },
    { dish: 'dumplings', name: 'dumplings', line: 'I made dumplings. You like dumplings. You’ve always liked dumplings.', d: [.86, .79, .54], p: [.77, .67, .64], cloth: '#ad2b1d' },
    { dish: 'mash', name: 'mashed potatoes and peas', line: 'Something green. For me.', d: [.53, .83, .46], p: [.2, .69, .55], cloth: '#a4271e' },
    { dish: 'roast', name: 'a roast chicken', line: 'I was up at five for this one.', d: [.83, .24, .68], p: [.64, .37, .82], cloth: '#99231f' },
    { dish: 'casserole', name: 'a casserole', line: 'You’ve hardly touched it. Have it while it’s hot.', d: [.55, .5, .58], p: [.27, .54, .7], cloth: '#8d1f20' },
    { dish: 'sausages', name: 'sausages', line: 'Don’t be polite. You’re not company.', d: [.4, .9, .5], p: [.82, .51, .58], cloth: '#801b21' },
    { dish: 'pie', name: 'a cherry pie', line: 'You’re not going to make me throw it out, are you?', d: [.4, .2, .54], p: [.23, .2, .62], cloth: '#731823' },
    { dish: 'jelly', name: 'a jelly ring', line: 'My mother fed me like this. I never said a word.', d: [.65, .7, .56], p: [.77, .22, .62], cloth: '#671525', ask: 'Had enough already?' },
    { dish: 'cake', name: 'a cake that says “for you”', line: 'I did the lettering myself. My hand shook.', d: [.72, .47, .76], p: [.53, .66, .82], cloth: '#5a1226', ask: 'Had enough already?' },
    { dish: 'trifle', name: 'a trifle', line: 'After all I made.', d: [.42, .48, .68], p: [.42, .76, .76], cloth: '#4e1026', ask: 'Had enough of me?' },
    { dish: 'ownPlate', name: 'the host’s own plate, empty', line: 'That’s everything. There’s nothing left in the house.', d: [.73, .55, .56], p: [.5, .62, .72], cloth: '#400d22', ask: 'Now what do I do with my hands?' },
  ];
  // Second helpings and clutter that arrive with each course.
  const extras = [0, 0, 0, 0, 1, 2, 3, 4, 6, 8, 11, 0];
  const sundries = ['scraped', 'gravy', 'milk', 'pickles', 'scraped', 'glass', 'spoon', 'crumbs', 'stain'];
  const little = ['spoon', 'fork', 'milk', 'glass'];
  // How long the table is after each course, in screens.
  const leaves = [1, 1.12, 1.28, 1.45, 1.65, 1.9, 2.15, 2.45, 2.75, 3.1, 3.5, 3.5];

  const laid = {
    d: [['napkin', .45, .65, .34, -6], ['emptyBowl', .69, .52, .68, 0], ['spoon', .935, .54, .46, 7], ['tureen', .93, .08, .44, -14], ['glass', .55, .16, .15, 0], ['flowers', .53, .91, .24, 10]],
    p: [['napkin', .02, .63, .42, -7], ['emptyBowl', .5, .59, .72, 0], ['spoon', .93, .61, .46, 9], ['tureen', .93, .43, .36, -14], ['glass', .12, .45, .17, 0], ['flowers', .03, .76, .2, 10]],
  };

  // How it ends depends on when you stop. The host always takes no for an answer.
  const endings = [
    { upTo: 0, said: 'Oh. Next time, then.', verdict: 'Nothing was served. You never needed a reason.', sight: 'Two places laid, and the lid still on the tureen.' },
    { upTo: 2, said: 'All right. I’ll put the lid back on.', verdict: 'A little was enough. Nothing is owed.', sight: 'A bowl of soup left half full, across from an untouched place.' },
    { upTo: 7, said: 'All right. It’ll keep. I’ll wrap it up.', verdict: 'You can stop in the middle. Nothing is owed.', sight: 'Leftovers under foil between your plate and the host’s untouched one.' },
    { upTo: 11, said: 'All right. I never know when to stop.', verdict: 'Stopping was always yours to do.', sight: 'A table of wrapped and half eaten dishes, and the host’s place, never used.' },
    { upTo: 12, said: 'All right. Then I suppose I can sit down.', verdict: 'It was never you who was hungry.', sight: 'All the leftovers, and across the table the host has finally taken a bowl of soup.' },
  ];
  // Where leftovers go, in the order they arrive: [across, down, size] on a square of table.
  const spots = [[.17, .51, .3], [.83, .53, .3], [.5, .54, .32], [.33, .63, .26], [.69, .47, .26], [.31, .45, .24], [.68, .66, .25], [.12, .72, .23], [.87, .32, .23], [.13, .3, .23], [.88, .75, .22]];

  // What is left on the table, after `had` courses.
  function aftermath(had) {
    const scene = [[had === courses.length ? 'sitting' : 'ownPlate', .5, .17, .34, 180]];
    if (had <= 2) scene.push(['flowers', .15, .4, .19, 0], ['tureen', .68, .48, .36, -14]);
    if (had === 2) scene.push(['bread:half', .3, .55, .3, 10]);
    if (had > 2) {
      courses.slice(1, Math.min(had, courses.length - 1)).forEach((c, i) => {
        const kind = c.dish === 'cake' || (i % 3 === 2 && had > 4) ? 'half' : 'foil';
        const [x, y, size] = spots[i];
        scene.push([`${c.dish}:${kind}:${i}`, x, y, size, ((i * 47) % 30) - 15]);
      });
    }
    if (had === 0) scene.push(['napkin', .2, .82, .22, -6], ['emptyBowl', .5, .82, .36, 0], ['spoon', .78, .82, .28, 8]);
    else if (had <= 2) scene.push(['napkin', .2, .82, .22, -6], ['soup:half', .5, .82, .36, 0]);
    else scene.push(['napkin', .24, .84, .2, -8], ['finished', .5, .84, .3, 0]);
    return scene;
  }

  let served = 0;
  let things = []; // {name, x, y (screens), s, r, course, key: true for the courses themselves}
  let lastServed = 0;

  const tall = () => innerWidth < innerHeight * .9;
  const screenH = () => table.dataset.h ? Number(table.dataset.h) : (table.dataset.h = String(host.clientHeight), host.clientHeight);

  function place(thing, lands, delay = 0) {
    const el = document.createElement('div');
    el.className = 'dish' + (lands && !still.matches ? ' lands' : '');
    el.style.setProperty('--d', `${delay}ms`);
    el.innerHTML = svg(thing.name, thing.steam && !still.matches);
    thing.el = el;
    position(thing);
    table.append(el);
  }

  function position(thing) {
    const layout = tall() ? 'p' : 'd';
    const [x, y, s] = thing[layout] || [thing.x, thing.y, thing.s];
    const size = s * Math.min(innerWidth, screenH());
    Object.assign(thing.el.style, { left: `${x * 100}%`, top: `${(y + (thing.from || 0)) * screenH()}px`, width: `${size}px`, height: `${size}px` });
    thing.el.style.setProperty('--r', `${thing.r || 0}deg`);
  }

  function setTable() {
    served = 0;
    lastServed = 0;
    things = [];
    table.textContent = '';
    delete table.dataset.h;
    table.style.height = '';
    const wide = laid.d, narrow = laid.p;
    wide.forEach(([name, x, y, s, r], i) => {
      const [, px, py, ps, pr] = narrow[i];
      const thing = { name, d: [x, y, s], p: [px, py, ps], r: tall() ? pr : r, setting: true };
      things.push(thing);
      place(thing, false);
    });
    scale(0);
    root.style.removeProperty('--cloth');
    host.classList.remove('last');
    host.classList.add('first');
    lineEl.textContent = 'There you are. Give me your coat. Sit, sit.';
    ask.textContent = 'Hungry?';
    more.textContent = 'A little';
    enoughLabel.textContent = 'No, thank you';
    note.hidden = false;
    count.textContent = '';
    more.style.removeProperty('--shove');
    fitLine();
  }

  // Shrink the host's label to its longest line, so no empty tail hangs off it.
  function fitLine() {
    lineEl.style.width = '';
    lineEl.style.transform = 'none';
    const range = document.createRange();
    range.selectNodeContents(lineEl);
    const widest = Math.max(0, ...[...range.getClientRects()].map((r) => r.width));
    const pad = parseFloat(getComputedStyle(lineEl).paddingLeft) * 2;
    if (widest) lineEl.style.width = `${Math.ceil(widest + pad) + 1}px`;
    lineEl.style.transform = '';
  }

  function scale(k) {
    root.style.setProperty('--k', k.toFixed(3));
  }

  function serve() {
    if (served >= courses.length) return;
    const now = performance.now();
    if (served && now - lastServed < 500) return; // one course at a time, never a flicker
    lastServed = now;

    const c = courses[served];
    const i = served;
    served += 1;
    const last = served === courses.length;
    const rand = rng(served * 7919);
    const stepped = still.matches;
    const h = screenH();
    // Serve where the visitor is looking.
    const from = stepped ? 0 : Math.max(0, scrollY) / h;

    if (!stepped) table.style.height = `${leaves[i] * h}px`;

    if (i === 0) {
      const bowl = things.find((t) => t.name === 'emptyBowl');
      bowl.el.remove();
      things.splice(things.indexOf(bowl), 1);
    }

    // Second helpings go down first, so the new course sits on top of them.
    // Only what has already been served can come round again.
    const again = courses.slice(0, i).map((x) => x.dish);
    // Early on it comes back half eaten; later wrapped, burnt, or wrong.
    const second = (dish) => {
      const can = (served <= 5 ? ['half'] : served <= 8 ? ['half', 'foil', 'burnt'] : ['foil', 'wrong', 'burnt', 'half', 'wrong']).filter((kind) => has(dish, kind));
      return `${dish}:${can[Math.floor(rand() * can.length)]}:${Math.floor(rand() * 7)}`;
    };
    const helping = (n) => (n % 2 || !again.length ? sundries[Math.floor(rand() * sundries.length)] : second(again[Math.floor(rand() * again.length)]));
    const fresh = [];
    const add = (name, x, y, s) => fresh.push({ name, x, y: y - from, s: little.includes(name) ? s * .65 : s, r: Math.round(rand() * 360), from });

    // The new leaf of the table is never left bare.
    const before = i ? leaves[i - 1] : 1;
    if (!stepped && leaves[i] > before) {
      const unit = Math.min(innerWidth, h);
      const cols = Math.max(3, Math.round(innerWidth / (unit * .3)));
      const rows = Math.ceil(((leaves[i] - before) * h) / (unit * .3));
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = (col + .5 + (row % 2 ? .28 : -.28) + (rand() - .5) * .4) / cols;
          const y = before + (i === 1 ? .2 : .02) + ((row + .5 + (rand() - .5) * .5) / rows) * (leaves[i] - before);
          add(helping(row + col), x, y, .34 + rand() * .14);
        }
      }
    }
    // And more arrives where the visitor is looking.
    for (let e = 0; e < extras[i]; e++) {
      // Spread along a low-discrepancy path so the cloth disappears evenly.
      const u = (e * .618 + served * .39) % 1;
      const v = (e * .414 + served * .71 + rand() * .08) % 1;
      add(helping(e), .02 + u * .96, from + .04 + v * .92, .34 + rand() * .14);
    }
    const main = { name: c.dish, d: c.d, p: c.p, r: i === 0 ? 0 : Math.round(rand() * 24 - 12), from, steam: ['soup', 'roast', 'casserole'].includes(c.dish) };
    fresh.push(main);
    // Later on the table closes in from the left, behind the words.
    if (i >= 5 && !last) add(helping(0), .01 + rand() * .06, from + [.5, .74, .28, .9, .6, .4][i - 5], .34);
    // The host's own place is besieged at its corners.
    if (last) {
      const [ox, oy, os] = c[tall() ? 'p' : 'd'];
      const reach = os * Math.min(innerWidth, h) * .56;
      [[-1, -1], [1, -.9], [1, 1.05]].forEach(([sx, sy], k) => {
        add(second(again[k * 3 + 1]), ox + (sx * reach) / innerWidth, from + oy + (sy * reach) / h, .27);
      });
    }
    // Steam belongs to the latest hot thing only.
    table.querySelectorAll('.steam').forEach((el) => el.remove());
    fresh.forEach((thing, n) => {
      things.push(thing);
      place(thing, true, Math.min(fresh.length - 1 - n, 8) * -55 + 440);
    });

    // The food goes cold. When there is nothing left, only the host's own place stays bright.
    fresh.forEach((thing) => { thing.course = last && thing !== main ? served - 1 : served; });
    things.forEach((thing) => {
      const age = served - (thing.course || 0);
      thing.el.style.filter = !age ? '' : last ? 'brightness(.56) sepia(.6) hue-rotate(-32deg) saturate(1.7)' : `brightness(${Math.max(.7, 1 - age * .05)}) saturate(${Math.max(.6, 1 - age * .07)})`;
    });

    scale(Math.min(1, i / 10));
    root.style.setProperty('--cloth', c.cloth);
    host.classList.remove('first');
    host.classList.toggle('last', last);
    more.style.setProperty('--tilt', last ? 0 : ((rand() - .5) * Math.min(i, 8)).toFixed(1));
    more.style.setProperty('--nudge', Math.round(rand() * i * 3));
    // Shoved along, always away from Enough.
    more.style.setProperty('--shove', last ? 0 : Math.round((i % 2 ? .35 + rand() * .25 : .75 + rand() * .25) * Math.min(i, 9) * (tall() ? 4 : 17)));

    lineEl.textContent = c.line;
    ask.textContent = c.ask || 'Had enough?';
    fitLine();
    more.textContent = 'More';
    enoughLabel.textContent = 'Enough';
    note.hidden = true;
    count.textContent = stepped ? `Page ${served} of ${courses.length}` : '';
    status.textContent = `Served: ${c.name}. ${c.line} ${ask.textContent}`;
    // Do not move focus onto Enough: a held or repeated key must not decide for the visitor.
    if (last) ask.focus({ preventScroll: true });
  }

  // Honored at once: no animation, no reply from the host.
  function stop() {
    if (root.classList.contains('is-cleared')) return;
    const had = served;
    things = [];
    table.textContent = '';
    table.style.height = '';
    status.textContent = '';
    root.classList.add('is-cleared');
    cleared.hidden = false;
    const ending = endings.find((e) => had <= e.upTo);
    said.textContent = ending.said;
    verdict.textContent = ending.verdict;
    const setting = $('setting');
    setting.setAttribute('aria-label', ending.sight);
    setting.innerHTML = aftermath(had)
      .map(([name, x, y, size, turn]) => `<div class="dish" style="left:${x * 100}%;top:${y * 100}%;width:${size * 100}%;height:${size * 100}%;--r:${turn}deg">${svg(name)}</div>`)
      .join('');
    status.textContent = `${ending.said} ${ending.verdict}`;
    scrollTo(0, 0);
    $('cleared-title').focus({ preventScroll: true });
  }

  more.addEventListener('click', serve);
  enough.addEventListener('click', stop);
  // A held Enter must not keep ordering.
  more.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); stop(); } });
  $('again').addEventListener('click', () => {
    root.classList.remove('is-cleared');
    cleared.hidden = true;
    $('setting').textContent = '';
    setTable();
    scrollTo(0, 0);
    ask.focus({ preventScroll: true });
  });

  let width = innerWidth;
  addEventListener('resize', () => {
    // Phone browser bars change the height while scrolling; only re-lay for real changes.
    if (Math.abs(innerWidth - width) < 2 && Math.abs(host.clientHeight - screenH()) < 140) return;
    width = innerWidth;
    delete table.dataset.h;
    if (served && !still.matches) table.style.height = `${leaves[served - 1] * screenH()}px`;
    things.forEach(position);
    fitLine();
  });
  const step = () => root.classList.toggle('stepped', still.matches);
  still.addEventListener('change', () => { step(); if (still.matches) table.style.height = ''; });

  root.classList.add('js');
  step();
  setTable();
  document.fonts.ready.then(fitLine);
})();
