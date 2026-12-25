// The host. Nothing is served unless the visitor asks for it. The one timer only lets the host
// fill a silence with words; it never serves.
(() => {
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const table = $('table'), host = $('host'), lineEl = $('line'), ask = $('ask'), more = $('more'),
    enough = $('enough'), enoughLabel = $('enough-label'), note = $('note'), count = $('count'),
    cleared = $('cleared'), said = $('said'), verdict = $('verdict'), status = $('status');
  const { svg, rng, has, cupboard, house } = window.Dishes;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // d / p: where the course lands on a wide or a tall screen, as [across, down, size].
  // across and down are fractions of the screen; size is a fraction of its shorter side.
  const courses = [
    { dish: 'soup', name: 'soup', line: 'Just a little soup. Nothing fancy.', d: [.69, .52, .68], p: [.5, .59, .72], cloth: '#b9321e', spill: '#eda92c' },
    { dish: 'bread', name: 'bread', line: 'And bread, to sop it up. You can’t have soup without bread.', d: [.52, .19, .4], p: [.2, .39, .5], cloth: '#b52f1d' },
    { dish: 'dumplings', name: 'dumplings', line: 'I made dumplings. You like dumplings. You’ve always liked dumplings.', d: [.86, .79, .54], p: [.77, .67, .64], cloth: '#ad2b1d' },
    { dish: 'mash', name: 'mashed potatoes and peas', line: 'Something green. For me.', d: [.53, .83, .46], p: [.2, .69, .55], cloth: '#a4271e', rolls: true },
    { dish: 'roast', name: 'a roast chicken', line: 'I was up at five for this one.', d: [.83, .24, .68], p: [.64, .37, .82], cloth: '#99231f', spill: '#7b3a0c', tips: '#7a0f3a' },
    { dish: 'casserole', name: 'a casserole', line: 'You’ve hardly touched it. Have it while it’s hot.', d: [.55, .5, .58], p: [.27, .54, .7], cloth: '#8d1f20', spill: '#e39a28' },
    { dish: 'sausages', name: 'sausages', line: 'Don’t be polite. You’re not company.', d: [.4, .9, .5], p: [.82, .51, .58], cloth: '#801b21' },
    { dish: 'pie', name: 'a cherry pie', line: 'You’re not going to make me throw it out, are you?', d: [.4, .2, .54], p: [.23, .2, .62], cloth: '#731823', spill: '#9d0f24', tips: '#fbf3dc' },
    { dish: 'jelly', name: 'a jelly ring', line: 'My mother fed me like this. I never said a word.', d: [.65, .7, .56], p: [.77, .22, .62], cloth: '#671525', spill: '#d51752', ask: 'Had enough already?' },
    { dish: 'cake', name: 'a cake that says “for you”', line: 'I did the lettering myself. My hand shook.', d: [.72, .47, .76], p: [.53, .66, .82], cloth: '#5a1226', spill: '#f29ab0', tips: '#8a1242', ask: 'Had enough already?' },
    { dish: 'trifle', name: 'a trifle', line: 'Take the clock. Take my good glasses. After all I made.', d: [.42, .48, .68], p: [.42, .76, .76], cloth: '#4e1026', spill: '#f6c33f', rolls: true, ask: 'Had enough of me?' },
    { dish: 'ownPlate', name: 'the host’s own plate, empty', line: 'That’s everything. There’s nothing left in the house.', d: [.73, .55, .56], p: [.5, .62, .72], cloth: '#400d22', ask: 'Now what do I do with my hands?' },
  ];
  // What the host does with a pause, by number of courses served.
  const pauses = {
    2: { line: 'You’re letting it go cold.' },
    3: { line: 'Are they not good? You can say. I’ll cry, but you can say.' },
    4: { line: 'I’ll wait. I’m very good at waiting.' },
    5: { line: '…Was it the oregano? It was the oregano.' },
    6: { line: 'I’ll just move it a bit closer to you.', closer: true },
    7: { line: 'You’ve gone quiet. I’ll talk. I can talk all night.' },
    8: { line: 'Don’t look at the door. Look at the pie.', closer: true },
  };
  // Second helpings and clutter that arrive with each course.
  const extras = [0, 0, 0, 0, 1, 2, 3, 4, 6, 8, 11, 0];
  const sundries = ['scraped', 'gravy', 'milk', 'pickles', 'scraped', 'glass', 'spoon', 'crumbs', 'stain'];
  const little = ['spoon', 'fork', 'milk', 'glass'];
  // Things that lie flat on the cloth and weigh nothing.
  const flat = ['spoon', 'fork', 'crumbs', 'stain', 'strew', 'peas', 'spill', 'tipped', 'napkin'];
  // From this course on, nothing is served that has been seen before.
  const DEEP = 6;
  const PAUSE = 7000;
  let waiting = 0;
  let latest = null; // the course dish most recently set down
  // When a course hits the cloth, in milliseconds after the press.
  const IMPACT = 460;
  // What has been on this table tonight: "soup:half", "keys", "spill:eda92c:12".
  const used = new Map(); // spec -> how many times
  let scraps = 0;
  const key = (spec) => (/^(spill|tipped|peas|strew):?/.test(spec) ? spec : spec.split(':').slice(0, 2).join(':'));
  // What the host names on the eleventh course, set down where it can be seen: [wide], [tall].
  const SAVED = [['clock', [.87, .3, .3], [.24, .6, .38]], ['spectacles', [.86, .72, .3], [.75, .64, .38]]];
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
    const scene = [[had === courses.length ? 'sitting' : 'across', .5, .17, .34, 0]];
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

  // Asking the window its size restyles whatever has just changed, so ask once per task and not
  // once per dish.
  let view = null;
  const seen = () => {
    if (!view) { view = { w: innerWidth, h: innerHeight }; queueMicrotask(() => { view = null; }); }
    return view;
  };
  const tall = () => seen().w < seen().h * .9;
  const screenH = () => table.dataset.h ? Number(table.dataset.h) : (table.dataset.h = String(host.clientHeight), host.clientHeight);

  function place(thing, lands, delay = 0) {
    const el = document.createElement('div');
    const kind = thing.name.split(':')[0];
    const liquid = kind === 'spill' || kind === 'tipped';
    el.className = ['dish', flat.includes(kind) ? '' : 'heavy', liquid ? 'seeps' : '', lands && !still.matches ? (thing.fills ? 'fills' : 'lands') : ''].filter(Boolean).join(' ');
    el.dataset.spec = key(thing.name);
    el.style.setProperty('--d', `${delay}ms`);
    el.innerHTML = svg(thing.name, thing.steam && !still.matches);
    used.set(key(thing.name), (used.get(key(thing.name)) || 0) + 1);
    if (thing.course !== undefined) el.dataset.course = thing.course;
    thing.el = el;
    position(thing);
    if (kind === 'spill') table.prepend(el);
    else table.append(el);
  }

  const unit = () => Math.min(seen().w, screenH());
  const spot = (thing) => thing[tall() ? 'p' : 'd'] || [thing.x, thing.y, thing.s];

  function position(thing) {
    const [x, y, s] = spot(thing);
    const size = s * unit();
    Object.assign(thing.el.style, { left: `${x * 100}%`, top: `${(y + (thing.from || 0)) * screenH()}px`, width: `${size}px`, height: `${size}px` });
    thing.el.style.setProperty('--r', `${thing.r || 0}deg`);
    nudged(thing);
  }

  function nudged(thing) {
    thing.el.style.setProperty('--dx', `${((thing.dx || 0) * unit()).toFixed(1)}px`);
    thing.el.style.setProperty('--dy', `${((thing.dy || 0) * unit()).toFixed(1)}px`);
    thing.el.style.setProperty('--j', `${(thing.j || 0).toFixed(1)}deg`);
    const turn = (-((thing.r || 0) + (thing.j || 0)) * Math.PI) / 180;
    thing.el.style.setProperty('--sx', `${(5 * Math.cos(turn) - 8 * Math.sin(turn)).toFixed(1)}%`);
    thing.el.style.setProperty('--sy', `${(5 * Math.sin(turn) + 8 * Math.cos(turn)).toFixed(1)}%`);
  }

  // A heavy arrival shoulders its neighbors aside, and they stay where they end up.
  function shove(arrival, others, rand) {
    const u = unit();
    const at = (t) => {
      const [x, y, s] = spot(t);
      return { x: x * seen().w + (t.dx || 0) * u, y: (y + (t.from || 0)) * screenH() + (t.dy || 0) * u, r: (s * u) / 2 };
    };
    const a = at(arrival);
    others.forEach((t) => {
      const b = at(t);
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      const reach = a.r + b.r * .7;
      if (far >= reach || far < 1) return;
      const light = flat.includes(t.name.split(':')[0]);
      const push = (1 - far / reach) * (light ? .16 : .1);
      let dx = (t.dx || 0) + ((b.x - a.x) / far) * push;
      let dy = (t.dy || 0) + ((b.y - a.y) / far) * push;
      const over = Math.hypot(dx, dy) / .13;
      if (over > 1) { dx /= over; dy /= over; }
      t.dx = dx;
      t.dy = dy;
      t.j = Math.max(-18, Math.min(18, (t.j || 0) + (rand() - .5) * (light ? 40 : 16)));
      t.el.style.setProperty('--td', `${IMPACT}ms`);
      nudged(t);
    });
  }

  // The whole table takes the weight. Only the cloth moves; the words and the buttons hold still.
  function thud(weight) {
    const drop = 2 + weight * 5;
    table.animate?.(
      [{ transform: 'translateY(0)' }, { transform: `translateY(${drop}px)` }, { transform: `translateY(${-drop * .3}px)` }, { transform: 'translateY(0)' }],
      { duration: 260, delay: IMPACT, easing: 'ease-out' },
    );
  }

  // Only words, and sometimes a dish nudged nearer. Once for each course.
  function linger() {
    clearTimeout(waiting);
    const pause = pauses[served];
    if (!pause) return;
    const at = served;
    waiting = setTimeout(() => {
      if (at !== served || root.classList.contains('is-cleared')) return;
      if (document.hidden) { linger(); return; }
      lineEl.textContent = pause.line;
      makeRoom();
      status.textContent = pause.line;
      if (pause.closer && latest) {
        // Toward the visitor: down the screen, and a little toward the middle.
        const [x] = spot(latest);
        latest.dx = (latest.dx || 0) + (x > .5 ? -.07 : .07);
        latest.dy = (latest.dy || 0) + .06;
        latest.el.style.setProperty('--td', '0ms');
        nudged(latest);
      }
    }, PAUSE);
  }

  function setTable() {
    clearTimeout(waiting);
    latest = null;
    served = 0;
    lastServed = 0;
    things = [];
    used.clear();
    scraps = 0;
    SAVED.forEach(([name]) => used.set(name, 1));
    table.getAnimations?.().forEach((a) => a.cancel());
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
    root.style.removeProperty('background-color');
    host.classList.remove('last');
    host.classList.add('first');
    lineEl.textContent = 'There you are. Give me your coat. Sit, sit.';
    ask.textContent = 'Hungry?';
    more.textContent = 'A little';
    enoughLabel.textContent = 'No, thank you';
    note.hidden = false;
    count.textContent = '';
    more.style.removeProperty('--shove');
    makeRoom();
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

  // The two buttons in the top corner hold still. On a short screen a long speech would run under
  // them; only then does the note or the line wrap short of them, or the question start below them.
  function clearCorner() {
    note.style.maxWidth = '';
    note.classList.remove('snug');
    ask.style.marginTop = '';
    const buttons = [...document.querySelectorAll('.corner > *')].map((el) => el.getBoundingClientRect()).filter((r) => r.width);
    const left = Math.min(...buttons.map((r) => r.left));
    const low = Math.max(...buttons.map((r) => r.bottom));
    const under = (r) => r.width > 0 && r.right > left && r.top < low;
    const narrow = (el) => {
      const r = el.getBoundingClientRect();
      if (!under(r)) return false;
      el.style.maxWidth = `${Math.floor(left - r.left - 8)}px`;
      return true;
    };
    const narrowed = narrow(note);
    if (narrow(lineEl)) fitLine();
    const range = document.createRange();
    range.selectNodeContents(ask);
    const tops = [...range.getClientRects()].filter(under).map((r) => r.top);
    if (tops.length) ask.style.marginTop = `${Math.ceil(low - Math.min(...tops)) + 2}px`;
    // A note that wraps longer gives up some of its own padding before anything else shrinks.
    if (narrowed && host.querySelector('.bottom').getBoundingClientRect().bottom > host.clientHeight + 4) note.classList.add('snug');
  }

  // On a small screen the longest speeches push the choices off the foot. Only then do the words give up size.
  function makeRoom() {
    const words = [ask, lineEl];
    words.forEach((el) => { el.style.fontSize = ''; });
    lineEl.style.maxWidth = '';
    const lay = () => { lineEl.style.maxWidth = ''; fitLine(); clearCorner(); };
    lay();
    const bottom = host.querySelector('.bottom');
    const foot = () => bottom.getBoundingClientRect().bottom;
    if (foot() <= host.clientHeight + 4) return;
    const full = words.map((el) => parseFloat(getComputedStyle(el).fontSize));
    const corner = host.clientHeight - parseFloat(getComputedStyle(host).paddingBottom);
    for (let f = .96; f > .55 && foot() > corner + 1; f -= .04) {
      words.forEach((el, i) => { el.style.fontSize = `${(full[i] * f).toFixed(1)}px`; });
      lay();
    }
  }

  function scale(k) {
    // Not on the root: a custom property there restyles every piece of every dish.
    host.style.setProperty('--k', k.toFixed(3));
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

    // The soup goes into the plate that is already there, which stays until it has been filled.
    let bowl = null;
    if (i === 0) {
      bowl = things.find((t) => t.name === 'emptyBowl');
      things.splice(things.indexOf(bowl), 1);
      if (stepped) bowl.el.remove();
    }

    // Second helpings go down first, so the new course sits on top of them.
    // Only what has already been served can come round again.
    const again = courses.slice(0, i).map((x) => x.dish);
    // Early on it comes back half eaten; later wrapped, burnt, or wrong.
    const kinds = i < 5 ? ['half'] : i < 7 ? ['half', 'foil', 'burnt'] : ['foil', 'wrong', 'burnt', 'half'];
    const seconds = again.flatMap((dish) => kinds.filter((kind) => has(dish, kind)).map((kind) => `${dish}:${kind}`));
    // Foil hides which dish is which, so it gets its own handwriting.
    const label = (spec) => (spec.endsWith(':foil') || spec.endsWith(':wrong') || spec.endsWith(':burnt') ? `${spec}:${Math.floor(rand() * 7)}` : spec);
    // Not yet on the table if possible; early on, whatever has been seen least.
    const take = (list, strict) => {
      const times = (spec) => used.get(key(spec)) || 0;
      const least = Math.min(...list.map(times));
      if (!list.length || (strict && least)) return null;
      const from = list.filter((spec) => times(spec) === least);
      const spec = from[Math.floor(rand() * from.length)];
      // Held at once, so one course cannot draw it twice; place() counts it again, harmlessly.
      used.set(key(spec), times(spec) + 1);
      return label(spec);
    };
    // First the leftovers, then the back of the cupboard, then the house itself.
    const helping = (n) => {
      if (i < DEEP) return take(n % 2 || !seconds.length ? sundries : seconds);
      const order = i < 7 ? [seconds, sundries] : i < 9 ? (n % 2 ? [seconds, cupboard] : [cupboard, seconds]) : n % 5 === 4 ? [cupboard, house, seconds] : [house, cupboard, seconds];
      for (const list of order) {
        const spec = take(list, true);
        if (spec) return spec;
      }
      // Nothing new left: spill something instead. No two spills are the same shape.
      return `strew:${7000 + (scraps += 1)}`;
    };
    const fresh = [];
    // Very wide screens get bigger places rather than more of them, so the house does not run out.
    const cell = Math.max(unit() * .3, seen().w / 5.3);
    const swell = Math.min(1.35, cell / (unit() * .3));
    const add = (name, x, y, s) => fresh.push({ name, x, y: y - from, s: swell * (little.includes(name) ? s * .65 : s), r: flat.includes(name.split(':')[0]) ? Math.round(rand() * 360) : Math.round(rand() * 70 - 35), from });

    // The new leaf of the table is never left bare.
    const before = i ? leaves[i - 1] : 1;
    if (!stepped && leaves[i] > before) {
      const cols = Math.max(3, Math.round(seen().w / cell));
      const rows = Math.ceil(((leaves[i] - before) * h) / cell);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = (col + .5 + (row % 2 ? .28 : -.28) + (rand() - .5) * .4) / cols;
          const y = before + (i === 1 ? .2 : .02) + ((row + .5 + (rand() - .5) * .5) / rows) * (leaves[i] - before);
          add(helping(row * cols + col), x, y, .34 + rand() * .14);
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
    // What slops over lands under the dish and runs out from beneath it.
    const [mx, my, ms] = spot(main);
    const beside = (name, angle, reach, size) => ({ name, x: mx + (Math.cos(angle) * ms * reach * unit()) / seen().w, y: my + (Math.sin(angle) * ms * reach * unit()) / h, s: ms * size, r: Math.round(rand() * 360), from });
    const lean = rand() * 6.28;
    if (c.spill && i) fresh.push(beside(`spill:${c.spill.slice(1)}:${served * 13}`, lean, .48, .62));
    if (c.tips) fresh.push({ ...beside(`tipped:${c.tips.slice(1)}:${served * 29}`, lean + 2.4, .66, .5), r: Math.round(rand() * 60 - 30) });
    if (i === 0) main.fills = true;
    fresh.push(main);
    if (c.rolls) fresh.push(beside(`peas:${served * 41}`, lean + 3.6, .42, .8));
    // Later on the table closes in from the left, behind the words.
    if (i >= 5 && !last) add(helping(0), .01 + rand() * .06, from + [.5, .74, .28, .9, .6, .4][i - 5], .34);
    // The host's own place is besieged at its corners.
    if (last) {
      const [ox, oy, os] = c[tall() ? 'p' : 'd'];
      const reach = os * Math.min(seen().w, h) * .56;
      [[-1, -1], [1, -.9], [1, 1.05]].forEach(([sx, sy], k) => {
        add(helping(k), ox + (sx * reach) / seen().w, from + oy + (sy * reach) / h, .27);
      });
    }
    // Things from the house come down on the rim of the course, not under it, so they are seen.
    if (i >= DEEP + 3 && !last) {
      const u = unit();
      const clear = (t) => house.includes(t.name) && Math.hypot((t.x - mx) * seen().w, (t.y - my) * h) > ms * u * .5;
      const above = fresh.filter(clear);
      above.forEach((t) => fresh.splice(fresh.indexOf(t), 1));
      fresh.push(...above);
    }
    if (i === 10) SAVED.forEach(([name, wide, narrow], n) => fresh.push({ name, d: wide, p: narrow, r: n ? 8 : -6, from }));
    // Steam belongs to the latest hot thing only.
    table.querySelectorAll('.steam').forEach((el) => el.remove());
    const old = things.slice();
    fresh.forEach((thing) => { thing.course = last && thing !== main ? served - 1 : served; });
    // What was already there goes cold: one veil over all of it, and the new course on top.
    if (i) {
      const veil = document.createElement('div');
      veil.className = last ? 'veil deep' : 'veil';
      table.append(veil);
    }
    // Once the cloth is crowded, every moving thing makes the machine redraw the pile under it, so
    // only the course and a few things around it move; the rest are simply there.
    const crowded = i >= 5;
    table.classList.toggle('crowded', crowded);
    fresh.forEach((thing, n) => {
      things.push(thing);
      // Nothing that starts below the screen drops in; it is simply already there.
      const seen = thing.fills || thing === main || ((thing.d || thing.y < 1.04) && (!crowded || n >= fresh.length - 4));
      // The course itself comes last and lands hardest.
      place(thing, seen, thing === main || thing.name.startsWith('peas') ? 200 : thing.name.startsWith('spill') || thing.name.startsWith('tipped') ? IMPACT - 80 : Math.max(0, 200 - (fresh.length - 1 - n) * 35));
    });
    // Let the styles settle first, so the neighbors slide rather than jump.
    void table.offsetWidth;
    if (!bowl) {
      shove(main, old, rand);
      if (!stepped && !crowded) thud(Math.min(1, i / 5));
    }

    latest = main;
    if (bowl && !stepped) {
      const ladle = document.createElement('div');
      ladle.className = 'dish ladle';
      ladle.innerHTML = svg('ladle');
      Object.assign(ladle.style, { left: main.el.style.left, top: main.el.style.top, width: main.el.style.width, height: main.el.style.height });
      table.append(ladle);
      // Out of the tureen, over the plate, and back again.
      const tureen = things.find((t) => t.name === 'tureen');
      tureen.el.classList.add('lent');
      const home = { left: tureen.el.style.left, top: tureen.el.style.top };
      const over = { left: main.el.style.left, top: main.el.style.top };
      ladle.animate?.([home, { ...over, offset: .34 }, { ...over, offset: .66 }, home], { duration: 1700, easing: 'ease-in-out', fill: 'both' });
      ladle.addEventListener('animationend', (e) => { if (e.target === ladle) { ladle.remove(); tureen.el.classList.remove('lent'); } });
      main.el.querySelector('svg').addEventListener('animationend', () => bowl.el.remove(), { once: true });
    }

    scale(Math.min(1, i / 10));
    root.style.backgroundColor = c.cloth; // not --cloth, for the same reason
    host.classList.remove('first');
    host.classList.toggle('last', last);
    more.style.setProperty('--tilt', last ? 0 : ((rand() - .5) * Math.min(i, 8)).toFixed(1));
    more.style.setProperty('--nudge', Math.round(rand() * i * 3));
    // Shoved along, always away from Enough.
    more.style.setProperty('--shove', last ? 0 : ((i % 2 ? .35 + rand() * .25 : .75 + rand() * .25) * Math.min(i, 9)).toFixed(2));

    lineEl.textContent = c.line;
    ask.textContent = c.ask || 'Had enough?';
    more.textContent = 'More';
    enoughLabel.textContent = 'Enough';
    note.hidden = true;
    // The table has grown past the screen, and nothing else would say so.
    count.textContent = stepped ? `Page ${served} of ${courses.length}` : served >= 4 && !last ? 'The table goes on below ↓' : '';
    makeRoom();
    const also = i < 8 ? '' : i < 9 ? ' Also things from the back of the cupboard.' : ' Also things from around the house.';
    window.Sound.course(i, c, stepped ? .1 : IMPACT / 1000);
    status.textContent = `Served: ${c.name}.${also} ${c.line} ${ask.textContent}`;
    // Do not move focus onto Enough: a held or repeated key must not decide for the visitor.
    if (last) ask.focus({ preventScroll: true });
    linger();
  }

  // Honored at once: no animation, no reply from the host.
  function stop() {
    if (root.classList.contains('is-cleared') || root.classList.contains('is-packed')) return;
    window.Sound.hush();
    clearTimeout(waiting);
    table.getAnimations?.().forEach((a) => a.cancel());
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
      .map(([name, x, y, size, turn]) => `<div class="dish" data-spec="${name}" style="left:${x * 100}%;top:${y * 100}%;width:${size * 100}%;height:${size * 100}%;--r:${turn}deg">${svg(name)}</div>`)
      .join('');
    status.textContent = `${ending.said} ${ending.verdict}`;
    verdict.hidden = false;
    window.After.offer(had);
    $('kept').hidden = !(had && window.After.bag.pack(had));
    $('kept-text').textContent = 'A bag is packed for next time, kept only in this browser.';
    $('unpack').hidden = false;
    scrollTo(0, 0);
    $('cleared-title').focus({ preventScroll: true });
  }

  more.addEventListener('click', serve);
  enough.addEventListener('click', stop);
  // A held Enter must not keep ordering.
  more.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); stop(); } });
  function sitDown() {
    window.Sound.hush();
    root.classList.remove('is-cleared', 'is-washing', 'is-packed');
    cleared.hidden = true;
    $('packed').hidden = true;
    $('setting').textContent = '';
    setTable();
    scrollTo(0, 0);
    ask.focus({ preventScroll: true });
  }
  $('again').addEventListener('click', sitDown);
  $('sit').addEventListener('click', sitDown);
  $('forget').addEventListener('click', () => {
    window.After.bag.clear();
    sitDown();
    status.textContent = 'Cleared. Nothing is kept.';
  });
  $('unpack').addEventListener('click', () => {
    window.After.bag.clear();
    $('kept-text').textContent = 'Cleared. Nothing is kept.';
    $('unpack').hidden = true;
    $('again').focus({ preventScroll: true });
  });

  let width = innerWidth;
  addEventListener('resize', () => {
    // Phone browser bars change the height while scrolling; only re-lay for real changes.
    if (Math.abs(innerWidth - width) < 2 && Math.abs(host.clientHeight - screenH()) < 140) return;
    width = innerWidth;
    delete table.dataset.h;
    if (served && !still.matches) table.style.height = `${leaves[served - 1] * screenH()}px`;
    things.forEach(position);
    makeRoom();
  });
  const step = () => root.classList.toggle('stepped', still.matches);
  still.addEventListener('change', () => { step(); if (still.matches) table.style.height = ''; });

  root.classList.add('js');
  step();
  setTable();
  document.fonts.ready.then(makeRoom);
  // A second visit opens on what was packed.
  const had = window.After.bag.read();
  if (had) {
    window.After.open(had);
    root.classList.add('is-packed');
    $('packed').hidden = false;
  }
})();
