// The supper table, drawn in 240x160 pixels.
(() => {
  const canvas = document.getElementById('table');
  const g = canvas.getContext('2d');
  const cardBox = document.getElementById('cards');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  // filled ellipse made of whole pixel rows, so edges stay crisp
  const O = (c, cx, cy, rx, ry) => {
    for (let dy = -ry; dy <= ry; dy++) {
      const w = Math.round(rx * Math.sqrt(1 - (dy * dy) / ((ry + 0.4) * (ry + 0.4))));
      R(c, cx - w, cy + dy, w * 2 + 1, 1);
    }
  };

  // name, chair x, chair y, side, shirt, hair
  const SEATS = [
    ['Nadine', 27, 80, 'w', '#e0457b', '#d9d4cf'],
    ['Dot', 67, 37, 'n', '#8f6bd1', '#efe9e2'],
    ['Ray', 102, 37, 'n', '#2f7d5b', '#8a8a8a'],
    ['Lu', 138, 37, 'n', '#e99a2b', '#6b3a1f'],
    ['Joyce', 173, 37, 'n', '#3f9fc4', '#c9c2bb'],
    ['Pete', 67, 123, 's', '#8b4a32', '#2b2320'],
    ['Carol', 102, 123, 's', '#d8432f', '#d8a648'],
    ['Marcy', 138, 123, 's', '#4a5fc1', '#a0461e'],
    ['Len', 173, 123, 's', '#6d7a3a', '#e8c9a8'],
    ['Arlo', 213, 80, 'e', '#345a8a', '#f4f1ea'],
  ];
  const OUT = { w: [-1, 0], e: [1, 0], n: [0, -1], s: [0, 1] };

  let state = { gone: new Set(), you: null, lit: false };
  let arrive = 1, frame = 0;

  function room() {
    R('#5b3721', 0, 0, 240, 160);
    for (let y = 0; y < 160; y += 10) {
      R('#46291a', 0, y, 240, 1);
      for (let x = (y * 7) % 53; x < 240; x += 53) R('#46291a', x, y, 1, 10);
    }
    // window on the east wall, porch light beyond it
    R('#e8dcc0', 231, 40, 9, 80);
    R(state.lit ? '#6b4a86' : '#1c2450', 233, 43, 7, 74);
    R('#e8dcc0', 233, 79, 7, 2);
    if (state.lit) { R('#ffd95a', 235, 58, 3, 4); R('#fff4b0', 236, 59, 1, 2); }
    else { R('#cfd6ff', 236, 52, 1, 1); R('#cfd6ff', 238, 97, 1, 1); }
    // kitchen door on the west wall
    R('#e8dcc0', 0, 52, 5, 56); R('#f2b84b', 0, 55, 3, 50);
  }

  function chair([, x, y, side]) {
    const [dx, dy] = OUT[side];
    R('rgba(0,0,0,.35)', x - 8, y - 6, 19, 18);
    R('#c98a4b', x - 9, y - 8, 18, 17);
    R('#e2a866', x - 7, y - 6, 14, 13);
    if (dy) { const by = dy < 0 ? y - 11 : y + 8; R('#8a5428', x - 10, by, 20, 4); R('#c98a4b', x - 9, by + 1, 18, 1); }
    else { const bx = dx < 0 ? x - 12 : x + 9; R('#8a5428', bx, y - 10, 4, 20); R('#c98a4b', bx + 1, y - 9, 1, 18); }
  }

  // h hair, s skin, e eyes, m mouth, c clothes, d clothes in shadow
  const FRONT = [
    '....hhhhhh....',
    '..hhhhhhhhhh..',
    '.hhhhhhhhhhhh.',
    '.hhhsssssshhh.',
    '.hhssssssssh..',
    '.hsseessseesh.',
    '.hssssssssssh.',
    '..sssmmmmsss..',
    '...ssssssss...',
    '.....ssss.....',
    '..cccccccccc..',
    '.cccccccccccc.',
    'ccdccccccccdcc',
    'ccdccccccccdcc',
    'ssdccccccccdss',
    '..dccccccccd..',
  ];
  const BACK = [
    '....hhhhhh....',
    '..hhhhhhhhhh..',
    '.hhhhhhhhhhhh.',
    '.hhhhhhhhhhhh.',
    '.hhhhhhhhhhhh.',
    '.hhhhhhhhhhhh.',
    'shhhhhhhhhhhhs',
    '.shhhhhhhhhhs.',
    '...hhhhhhhh...',
    '.....ssss.....',
    '..cccccccccc..',
    '.cccccccccccc.',
    'ccdccccccccdcc',
    'ccdccccccccdcc',
    'ccdccccccccdcc',
    '..dccccccccd..',
  ];
  const SIDE = [ // facing right
    '....hhhhh.....',
    '..hhhhhhhhh...',
    '.hhhhhhhhhhh..',
    '.hhhhhhsssss..',
    '.hhhhhsssses..',
    '.hhhhssssssss.',
    '.hhhhsssssss..',
    '..hhhssssmm...',
    '...hhsssss....',
    '.....sss......',
    '...ccccccc....',
    '..ccccccccc...',
    '..cccdddccc...',
    '..ccccdddddsss',
    '..cccccccccc..',
    '..cccccccc....',
  ];

  function sprite(rows, x, y, pal, flip) {
    const w = rows[0].length;
    const each = (fn) => rows.forEach((row, j) => {
      for (let i = 0; i < w; i++) if (pal[row[i]]) fn(x + (flip ? w - 1 - i : i), y + j, pal[row[i]]);
    });
    each((px, py) => R('#1e110b', px - 1, py, 3, 1));
    each((px, py) => R('#1e110b', px, py - 1, 1, 3));
    each((px, py, c) => R(c, px, py, 1, 1));
  }

  function person(name, x, y, side, shirt, hair) {
    const pal = { h: hair, s: '#f2bd94', e: '#1e110b', m: '#b0433c', c: shirt, d: 'rgba(0,0,0,.22)' };
    pal.d = shade(shirt);
    const rows = { n: FRONT, s: BACK, w: SIDE, e: SIDE }[side];
    const left = Math.round(x) - 7, top = Math.round(y) - (side === 's' ? 13 : 11);
    if (name === 'Nadine') { O('#1e110b', left + 1, top + 4, 4, 4); O(hair, left + 1, top + 4, 3, 3); }
    sprite(rows, left, top, pal, side === 'e');
    // a chair back stands in front of anyone on the near side
    if (side === 's') { R('#8a5428', x - 10, y + 5, 20, 5); R('#c98a4b', x - 9, y + 6, 18, 1); }
  }

  const shade = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.7).toString(16).padStart(2, '0')).join('')}`;

  function cloth() {
    R('rgba(0,0,0,.4)', 45, 55, 156, 60);
    R('#f7f2ea', 42, 50, 156, 60);
    for (let x = 42; x < 198; x += 8) R('rgba(204,28,40,.45)', x, 50, 4, 60);
    for (let y = 50; y < 110; y += 8) R('rgba(204,28,40,.45)', 42, y, 156, Math.min(4, 110 - y));
  }

  function place([, , , side], i) {
    const at = { w: [50, 80], e: [190, 80], n: [SEATS[i][1], 58], s: [SEATS[i][1], 102] }[side];
    const [x, y] = at;
    O('#7b7f8c', x, y, 6, 5); O('#fff', x, y - 1, 6, 5); O('#dfe6f4', x, y - 1, 3, 2);
    if (side === 'n' || side === 's') {
      R('#565b66', x - 9, y - 4, 1, 8); R('#565b66', x + 8, y - 4, 1, 8);
      O('#9fd3ee', x + 12, y - 2, 2, 2); R('#fff', x + 11, y - 3, 1, 1);
    } else {
      R('#565b66', x - 4, y - 8, 8, 1); R('#565b66', x - 4, y + 7, 8, 1);
    }
  }

  function dishes() {
    // lime salad
    O('#fff', 66, 74, 9, 7); O('#2f9e2f', 66, 73, 6, 5); O('#7ee05c', 65, 71, 3, 2); R('#e8ffd8', 64, 70, 2, 1);
    // coffee pot
    O('#444b57', 66, 89, 5, 5); O('#aab3c2', 66, 88, 4, 4); R('#111', 64, 86, 4, 3); R('#aab3c2', 71, 87, 5, 2); R('#111', 58, 87, 4, 3);
    // ham
    O('#cfd3dc', 86, 85, 11, 7); O('#8d3b2a', 86, 83, 8, 6); O('#d9776a', 89, 83, 4, 4); R('#f6e7d8', 76, 82, 3, 3);
    // rolls in a basket
    O('#8a5a24', 100, 73, 9, 6); for (const [x, y] of [[96, 71], [103, 70], [100, 75], [105, 74], [94, 75]]) { O('#d99a45', x, y, 3, 2); R('#f4cd84', x - 1, y - 1, 2, 1); }
    // chicken and noodles, the big pot
    R('#1d2c5c', 104, 85, 6, 3); R('#1d2c5c', 130, 85, 6, 3);
    O('#24387a', 120, 86, 13, 10); O('#4866bb', 120, 84, 12, 8); O('#e9c25a', 120, 84, 9, 6);
    for (const [x, y] of [[115, 82], [121, 80], [124, 86], [117, 88], [120, 84]]) R('#fbe9a8', x, y, 4, 1);
    for (const [x, y] of [[118, 83], [124, 81], [114, 86]]) R('#fff6de', x, y, 2, 2);
    // beans in a crock
    O('#6b4023', 140, 72, 8, 7); O('#3c1d0e', 140, 71, 6, 5); for (const [x, y] of [[137, 70], [141, 68], [143, 72], [139, 73]]) R('#b5602c', x, y, 2, 2);
    // scalloped potatoes
    R('#b8c4d6', 141, 81, 23, 13); R('#d99a2b', 143, 83, 19, 9); for (let x = 145; x < 160; x += 5) for (let y = 84; y < 90; y += 4) O('#ffe39a', x + (y % 3), y + 1, 2, 1);
    // rhubarb pie, lattice
    O('#d8dbe2', 172, 77, 9, 8); O('#b3263c', 172, 77, 7, 6); for (const o of [-4, 0, 4]) { R('#e8b462', 172 + o, 71, 2, 13); R('#e8b462', 165, 77 + o, 15, 2); }
  }

  function steam() {
    const f = still.matches ? 1 : frame;
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (const [sx, sy] of [[116, 77], [123, 75], [66, 81]]) {
      for (let i = 0; i < 4; i++) g.fillRect(sx + [0, 1, 0, -1][(i + f) % 4], sy - i * 3, 1, 2);
    }
  }

  function draw() {
    room();
    SEATS.forEach(chair);
    cloth();
    SEATS.forEach(place);
    dishes();
    SEATS.forEach((s) => {
      const [name, x, y, side, shirt, hair] = s;
      if (state.you && state.you.seat === name) {
        const [dx, dy] = OUT[side];
        const k = Math.round((1 - arrive) * 30);
        person('you', x + dx * k, y + dy * k, side, '#ffd400', '#3a2416');
      } else if (!state.gone.has(name)) person(name, x, y, side, shirt, hair);
    });
    steam();
  }

  const POS = (side, x) => ({ w: [23, 103], e: [213, 103], n: [x, 15], s: [x, 147] })[side];
  const cards = SEATS.map(([name, x, , side]) => {
    const el = document.createElement('span');
    el.className = 'card';
    const [cx, cy] = POS(side, x);
    el.style.left = `${(cx / 240) * 100}%`;
    el.style.top = `${(cy / 160) * 100}%`;
    el.textContent = name;
    cardBox.append(el);
    return el;
  });

  let anim = 0;
  window.supperTable = {
    set(next, slide) {
      const newSeat = next.you && next.you.seat !== state.you?.seat;
      state = next;
      SEATS.forEach(([name], i) => {
        const mine = state.you && state.you.seat === name;
        cards[i].textContent = mine ? state.you.name : name;
        cards[i].classList.toggle('you', !!mine);
      });
      if (newSeat && slide && !still.matches) {
        cancelAnimationFrame(anim);
        const t0 = performance.now();
        arrive = 0;
        const step = (t) => { arrive = Math.min(1, (t - t0) / 900); draw(); if (arrive < 1) anim = requestAnimationFrame(step); };
        anim = requestAnimationFrame(step);
      } else arrive = 1;
      const here = SEATS.filter(([n]) => !state.gone.has(n) || state.you?.seat === n).length;
      canvas.setAttribute('aria-label', `A supper table with ten places laid and every dish on it. ${here} of ten chairs taken.`);
      draw();
      return here;
    },
  };
  setInterval(() => { if (!still.matches && !document.hidden) { frame++; draw(); } }, 420);
})();
