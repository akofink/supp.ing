// Every dish, seen from straight above. Each drawing lives in a -100..100 square.
(() => {
  const INK = '#2a0f0a';
  const CHINA = '#fbf6ea';
  const BLUE = '#21459b';

  // Seeded, so the table looks the same every evening.
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const n = (v) => Math.round(v * 10) / 10;
  const circle = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
  const oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const line = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const ink = (w = 2.2) => `stroke="${INK}" stroke-width="${w}"`;
  const shade = (rx, ry = rx, x = 7, y = 10) => oval(x, y, rx, ry, '#1d0503', 'opacity=".32"');
  const around = (count, r, fn, phase = 0) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + phase;
      return fn(Math.cos(a) * r, Math.sin(a) * r, (a * 180) / Math.PI, i);
    }).join('');

  // A blob with a hand-drawn edge.
  const blob = (x, y, r, wobble, fill, seed, extra = '', squash = 1) => {
    const rand = rng(seed);
    const pts = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const rr = r * (1 - wobble + rand() * wobble * 2);
      return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * squash];
    });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = `M${mid(pts[10], pts[0]).map(n)}`;
    pts.forEach((p, i) => { d += `Q${p.map(n)} ${mid(p, pts[(i + 1) % 11]).map(n)}`; });
    return path(d + 'Z', fill, extra);
  };

  const petals = (x, y, r, color, heart) =>
    around(6, r, (px, py) => circle(x + px, y + py, r * 0.75, color)) + circle(x, y, r * 0.7, heart);

  const sprig = (x, y, rot, s = 1, color = '#3f7a2c') =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${s})">${line('M-14 0Q0 -3 14 0M-8 -1l-3 -7M-8 -1l-2 6M0 -2l-1 -8M0 -2l2 7M7 -1l2 -7M7 -1l4 5', color, 2.2)}</g>`;

  // The good china: a cobalt band with little flowers, or scallops.
  const china = (rx, ry, style = 'flower') => {
    let s = shade(rx, ry) + oval(0, 0, rx, ry, CHINA, ink());
    const bx = rx - 10, by = ry - 10;
    const ring = (count, fn) => Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return fn(Math.cos(a) * bx, Math.sin(a) * by, (a * 180) / Math.PI, i);
    }).join('');
    if (style === 'flower') {
      s += oval(0, 0, bx, by, 'none', `stroke="${BLUE}" stroke-width="12"`);
      s += ring(16, (x, y, deg, i) => (i % 2 ? circle(x, y, 2, CHINA) : petals(x, y, 2.6, CHINA, '#e9a52b')));
    } else if (style === 'scallop') {
      s += ring(34, (x, y) => circle(x, y, 4.6, BLUE));
      s += oval(0, 0, bx - 6, by - 6, 'none', `stroke="${BLUE}" stroke-width="1.6"`);
    } else {
      s += oval(0, 0, bx + 2, by + 2, 'none', `stroke="${BLUE}" stroke-width="5"`);
      s += oval(0, 0, bx - 5, by - 5, 'none', `stroke="${BLUE}" stroke-width="1.6"`);
    }
    return s;
  };

  const spoon = () =>
    `${path('M-5 -22C-4 10 -3 55 -10 84C-12 97 12 97 10 84C3 55 4 10 5 -22Z', '#1d0503', 'opacity=".3" transform="translate(6 8)"')}${oval(6, -52, 22, 34, '#1d0503', 'opacity=".3"')}
    ${path('M-5 -22C-4 10 -3 55 -10 84C-12 97 12 97 10 84C3 55 4 10 5 -22Z', '#d9dde0', ink())}
    ${oval(0, -54, 23, 35, '#e7eaec', ink())}${oval(0, -52, 15, 26, '#b9c0c6')}${oval(-5, -62, 5, 11, '#fff', 'opacity=".8"')}`;

  const fork = () =>
    `${path('M-18 -88V-48Q-18 -30 -5 -25C-4 10 -3 55 -10 84C-12 97 12 97 10 84C3 55 4 10 5 -25Q18 -30 18 -48V-88H12V-54H8V-88H2V-54H-2V-88H-8V-54H-12V-88Z', '#dde1e4', ink())}
    ${line('M0 -20V70', '#aab2b9', 2)}`;

  const rolls = [[-30, -22, 34, 26, -24], [31, -18, 33, 27, 38], [2, 30, 38, 28, 6]];

  const draw = {
    emptyBowl: () => china(96, 96) + circle(0, 0, 66, '#efe8d8', ink(1.6)) + circle(0, 0, 54, CHINA) +
      petals(0, 0, 6, BLUE, '#e9a52b') + around(3, 17, (x, y, deg) => sprig(x, y, deg, 0.5, BLUE), 0.5) +
      line('M-46 -24A52 52 0 0 1 -14 -49', '#fff', 5),

    soup: () => {
      const rand = rng(3);
      let s = china(96, 96) + circle(0, 0, 68, '#c9791b', ink()) + circle(-1, 1, 63, '#eda92c');
      for (let i = 0; i < 16; i++) {
        const x = (rand() - 0.5) * 80, y = (rand() - 0.5) * 80;
        s += line(`M${n(x)} ${n(y)}q${n(rand() * 24 - 12)} ${n(rand() * 24 - 12)} ${n(rand() * 30 - 15)} ${n(rand() * 14)}t${n(rand() * 22 - 11)} ${n(rand() * 18 - 9)}`, '#ffe08a', 4);
      }
      [[-28, -18], [22, -30], [30, 20], [-14, 32], [4, 0]].forEach(([x, y]) => {
        s += circle(x, y, 9.5, '#e4641d', ink(1.4)) + circle(x, y, 4.5, '#f58b2e');
      });
      for (let i = 0; i < 9; i++) s += sprig((rand() - 0.5) * 86, (rand() - 0.5) * 86, rand() * 360, 0.45);
      for (let i = 0; i < 14; i++) s += circle((rand() - 0.5) * 90, (rand() - 0.5) * 90, 2 + rand() * 4, '#fff1a6', 'opacity=".7"');
      return s + line('M-50 -28A57 57 0 0 1 -18 -54', '#fff6cf', 5);
    },

    bread: () => {
      let s = shade(84) + path('M-92 -40L-28 -96L95 34L30 92Z', '#f4efe2', ink()) +
        line('M-78 -40L42 82M-64 -52L56 70', '#c0392b', 3) +
        circle(0, 0, 78, '#a5621f', ink()) + circle(0, 0, 63, '#6e3a12', ink(1.5));
      [70, 75].forEach((r, i) => { s += circle(0, 0, r, 'none', `stroke="#e2a352" stroke-width="3.4" stroke-dasharray="9 8" stroke-dashoffset="${i * 8}"`); });
      rolls.forEach(([x, y, rx, ry, a]) => {
        s += `<g transform="translate(${x} ${y}) rotate(${a})">${oval(3, 5, rx, ry, '#2a0f0a', 'opacity=".4"')}${oval(0, 0, rx, ry, '#c97f2b', ink())}${oval(-3, -4, rx * 0.74, ry * 0.66, '#e6a84a')}${line('M-16 -6q8 8 2 16M0 -11q9 9 3 20M15 -9q7 8 2 15', '#fbe0a2', 4.5)}</g>`;
      });
      return s;
    },

    dumplings: () => {
      let s = china(98, 76, 'scallop') + oval(0, 0, 74, 54, '#f3d584', 'opacity=".55"');
      const one = (x, y, a) => {
        let g = `<g transform="translate(${x} ${y}) rotate(${a})">` +
          path('M-27 8C-27 -30 27 -30 27 8Q0 18 -27 8Z', '#1d0503', 'opacity=".25" transform="translate(3 5)"') +
          path('M-27 8C-27 -30 27 -30 27 8Q0 18 -27 8Z', '#f7dfa6', ink());
        for (let i = 0; i < 7; i++) {
          const t = Math.PI * (1.12 + i * 0.127);
          g += line(`M${n(Math.cos(t) * 26)} ${n(Math.sin(t) * 27 + 7)}l${n(-Math.cos(t) * 7)} ${n(-Math.sin(t) * 7)}`, '#c08a3c', 2.2);
        }
        return g + line('M-14 -1Q-3 -12 10 -9', '#fff7d8', 4) + '</g>';
      };
      [[-40, -18, -20], [6, -28, 6], [44, -8, 58], [-42, 20, -68], [0, 8, 14], [30, 30, -12], [-14, 40, 190]].forEach((d) => { s += one(...d); });
      const rand = rng(11);
      for (let i = 0; i < 22; i++) {
        const x = (rand() - 0.5) * 130, y = (rand() - 0.5) * 90;
        s += line(`M${n(x)} ${n(y)}q5 -6 11 -1`, i % 3 ? '#b5651d' : '#3f7a2c', 3);
      }
      return s;
    },

    mash: () => {
      let s = china(96, 96, 'rings');
      s += blob(-14, -12, 56, 0.13, '#f3dfa0', 5, ink()) + blob(-18, -18, 37, 0.14, '#fbedbc', 6) + blob(-20, -22, 20, 0.2, '#fff6d8', 7);
      s += line('M-58 -8C-52 -54 4 -70 30 -38M-46 14C-24 34 14 26 22 2M-42 -24C-30 -48 0 -46 8 -28', '#d9b660', 4.5);
      s += `<g transform="translate(-16 -16) rotate(18)">${path('M-19 -6Q-30 18 -8 17Q16 30 24 8L19 -12Z', '#f7b51f', 'opacity=".75"')}<rect x="-15" y="-13" width="28" height="23" rx="4" fill="#ffd23f" ${ink(1.8)}/>${line('M-9 -7H5', '#fff2a8', 3.5)}</g>`;
      const rand = rng(21);
      for (let i = 0; i < 110; i++) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 32;
        const x = 32 + Math.cos(a) * r * 1.25, y = 36 + Math.sin(a) * r * 0.85;
        s += circle(x, y, 4.6, i % 3 ? '#4f9a2a' : '#73bd33', ink(0.9)) + circle(x - 1.4, y - 1.5, 1.2, '#d8f49a');
      }
      return s;
    },

    roast: () => {
      const rand = rng(8);
      let s = china(99, 82, 'flower');
      [[-64, -22], [-66, 14], [-42, 45], [-5, 54], [38, 48], [64, 24], [67, -12], [-40, -46]].forEach(([x, y], i) => {
        s += blob(x, y, 16, 0.12, '#e0a02e', 30 + i, ink(1.8)) + oval(x - 4, y - 5, 6, 4, '#f9d46a');
      });
      const leg = (side) => `<g transform="translate(${side * 26} 26) rotate(${side * -38})">${line('M0 20V47', CHINA, 9)}${line('M0 20V47', INK, 1.2, 'transform="translate(5 0)"')}${circle(-4, 49, 5.5, CHINA, ink(1.4))}${circle(5, 49, 5.5, CHINA, ink(1.4))}${path('M-17 -10C-24 12 -10 34 0 34C10 34 24 12 17 -10Q0 -26 -17 -10Z', '#b5561a', ink())}${line('M-8 -6Q-12 8 -4 20', '#f0a04a', 4)}</g>`;
      s += oval(5, 0, 50, 56, '#1d0503', 'opacity=".3"') + path('M0 -54C40 -54 52 -18 46 12C40 46 18 52 0 52C-18 52 -40 46 -46 12C-52 -18 -40 -54 0 -54Z', '#c9661c', ink(2.6));
      [-1, 1].forEach((k) => { s += path(`M${k * 36} -30C${k * 66} -18 ${k * 62} 18 ${k * 42} 26C${k * 30} 14 ${k * 28} -12 ${k * 36} -30Z`, '#a94c14', ink()); });
      s += leg(-1) + leg(1);
      s += oval(-16, -18, 17, 27, '#e8902f', 'transform="rotate(14 -16 -18)"') + oval(17, -16, 13, 23, '#e8902f', 'transform="rotate(-14 17 -16)"');
      s += line('M0 -46Q-3 -14 0 24', '#8a3c0e', 3) + line('M-24 -36Q-14 -46 -4 -44M10 -34Q20 -34 26 -22', '#ffd28a', 4.5);
      for (let i = 0; i < 26; i++) s += circle((rand() - 0.5) * 66, (rand() - 0.5) * 80 - 4, 1 + rand() * 1.6, '#7a3208');
      return s + sprig(-52, -36, -50, 1.5, '#2f5d24') + sprig(56, 40, -35, 1.5, '#2f5d24') + sprig(2, -62, 8, 1.2, '#2f5d24');
    },

    casserole: () => {
      const rand = rng(17);
      let s = `<rect x="-80" y="-60" width="176" height="140" rx="30" fill="#1d0503" opacity=".3"/>`;
      [-1, 1].forEach((k) => { s += `<rect x="${k * 82 - 13}" y="-24" width="26" height="48" rx="11" fill="#1f6f78" ${ink()}/>`; });
      s += `<rect x="-86" y="-66" width="172" height="132" rx="30" fill="#2b8a93" ${ink()}/><rect x="-73" y="-53" width="146" height="106" rx="21" fill="${CHINA}" ${ink(1.6)}/><rect x="-65" y="-46" width="130" height="92" rx="17" fill="#e39a28" ${ink(1.8)}/>`;
      for (let i = 0; i < 20; i++) s += blob((rand() - 0.5) * 106, (rand() - 0.5) * 68, 6 + rand() * 9, 0.25, i % 2 ? '#f6c648' : '#b55c18', 40 + i);
      for (let i = 0; i < 24; i++) s += circle((rand() - 0.5) * 116, (rand() - 0.5) * 78, 1.5 + rand() * 3, '#7c3408');
      return s + line('M-52 -34Q-30 -42 -6 -36', '#fff0b0', 5) + line('M-77 -44V36', '#7fd0d4', 4);
    },

    sausages: () => {
      let s = shade(82) + `<g transform="rotate(38)">${path('M70 -14L150 -10Q162 0 150 10L70 14Z', '#2c2a2b', ink())}${circle(140, 0, 4.5, '#6b6668')}</g>`;
      s += circle(0, 0, 84, '#565253', ink()) + circle(0, 0, 71, '#2a2728') + line('M-68 -36A77 77 0 0 1 -24 -73', '#a7a1a4', 4);
      [[-6, -40, 4], [4, -13, -5], [-4, 15, 3], [6, 42, -6]].forEach(([x, y, a], i) => {
        const d = 'M-40 4Q0 -10 40 4';
        s += `<g transform="translate(${x} ${y}) rotate(${a + (i % 2 ? 3 : -3)})">${line(d, INK, 27)}${line(d, '#a8481c', 22.5)}${line(d, '#d8762f', 9, 'transform="translate(0 -4)"')}${line('M-24 -5l6 13M-4 -9l6 14M16 -7l6 13', '#5a1d06', 4)}${line('M-30 -5Q-20 -10 -8 -11', '#ffc98a', 3.5)}${line('M-44 6l-9 5M44 6l9 5', INK, 3.5)}</g>`;
      });
      return s + sprig(-52, 26, -60, 1.1) + sprig(52, -26, 120, 1.1);
    },

    pie: () => {
      let s = shade(92) + circle(0, 0, 94, '#9aa4ab', ink()) + circle(0, 0, 88, '#c6ced3');
      s += around(26, 76, (x, y) => circle(x, y, 12.5, '#d8912f', ink(1.8)));
      s += circle(0, 0, 75, '#e2a140') + circle(0, 0, 65, '#9d0f24', ink(1.8));
      const rand = rng(4);
      for (let i = 0; i < 34; i++) {
        const x = (rand() - 0.5) * 100, y = (rand() - 0.5) * 100;
        s += circle(x, y, 8, '#c2162e') + circle(x - 2, y - 3, 2, '#ff8b8b');
      }
      for (let turn = 0; turn < 2; turn++) {
        s += `<g transform="rotate(${turn * 90 + 45})">`;
        for (const x of [-44, -15, 14, 43]) {
          const h = Math.sqrt(68 * 68 - x * x);
          s += `<rect x="${x - 7}" y="${n(-h)}" width="14" height="${n(h * 2)}" rx="3" fill="#e8ab48" ${ink(1.5)}/>` + line(`M${x - 3} ${n(-h + 8)}V${n(h - 8)}`, '#f7cf78', 3);
        }
        s += '</g>';
      }
      return s + circle(0, 0, 69, 'none', 'stroke="#d8912f" stroke-width="9"');
    },

    jelly: () => {
      let s = china(98, 98, 'scallop');
      s += around(14, 54, (x, y) => circle(x, y, 19, '#b80d45', ink(2)));
      s += circle(0, 0, 57, '#d51752') + around(14, 50, (x, y, deg) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(deg)})">${oval(2, 0, 17, 7, '#ff5c86', 'opacity=".75"')}</g>`);
      s += circle(0, 0, 25, '#8f0733', ink(1.8)) + circle(0, 0, 17, CHINA, ink(1.6));
      s += around(7, 42, (x, y) => circle(x + 2, y + 3, 9, '#4a0014', 'opacity=".4"') + circle(x, y, 9, '#8d0b0b', ink(1.5)) + circle(x - 3, y - 3, 2.6, '#ffb0a0') + line(`M${n(x)} ${n(y - 6)}q3 -9 10 -10`, '#2f5d24', 2), 0.2);
      return s + line('M-55 -26Q-42 -54 -12 -60', '#ffd7e2', 6);
    },

    cake: () => {
      let s = shade(96, 92, 6, 16) + around(30, 90, (x, y) => circle(x, y, 10, CHINA, ink(1.4))) + circle(0, 0, 91, CHINA);
      const body = 'M0 0L68 22A71 71 0 1 0 39 60Z';
      // the side of the cake, seen a little from the front
      for (let d = 18; d > 0; d -= 2) s += path(body, d > 16 ? INK : d > 10 ? '#f6d28a' : d > 6 ? '#c2162e' : '#f6d28a', `transform="translate(0 ${d})"`);
      s += path(body, '#f29ab0', ink(2.4));
      s += around(22, 60, (x, y) => (x > 12 && y > 2 ? '' : circle(x, y, 9, CHINA, ink(1.3)) + line(`M${n(x - 4)} ${n(y + 1)}q1 -6 6 -4q4 3 0 6`, '#d9b9a0', 2)), 0.05);
      [[-30, -30], [2, -42], [32, -30], [-18, 50]].forEach(([x, y]) => {
        s += line(`M${x} ${y}l0 -18`, INK, 9) + line(`M${x} ${y}l0 -18`, '#6f86d6', 6) + line(`M${x - 2} ${y - 5}l4 -3M${x - 2} ${y - 12}l4 -3`, CHINA, 2) +
          path(`M${x} ${y - 36}Q${x + 9} ${y - 25} ${x} ${y - 20}Q${x - 9} ${y - 25} ${x} ${y - 36}Z`, '#ffc229', ink(1.5)) + circle(x, y - 25, 2.4, '#fff6cf');
      });
      s += `<text x="-4" y="5" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="27" font-weight="800" fill="${CHINA}" stroke="#8c1c40" stroke-width="4" paint-order="stroke" transform="rotate(-7)">for you</text>`;
      return s;
    },

    trifle: () => {
      let s = shade(94) + circle(0, 0, 95, '#d7ecef', `opacity=".92" ${ink()}`) + circle(0, 0, 83, '#f6c33f', ink(1.5)) + circle(0, 0, 76, '#c2162e');
      s += around(13, 52, (x, y) => circle(x, y, 23, '#fff6e2', ink(1.6))) + circle(0, 0, 52, '#fff6e2');
      s += line('M0 0C10 -10 24 4 12 17C-4 32 -32 14 -25 -10C-16 -38 24 -40 40 -14C54 14 30 46 -4 46C-40 44 -58 14 -48 -22', '#ead9b0', 6);
      const berry = (x, y) => around(6, 5.5, (px, py) => circle(x + px, y + py, 4.6, '#b80d35', ink(1))) + circle(x, y, 5, '#d51747') + circle(x - 2, y - 2, 1.6, '#ff9fb0');
      s += around(8, 58, berry, 0.3) + berry(0, 0) + sprig(10, -12, -40, 1.1) + sprig(-12, 8, 150, 1);
      return s + line('M-84 -28A88 88 0 0 1 -36 -80', '#fff', 6);
    },

    // Seen from above, held by its long handle.
    ladle: () => `${line('M14 -8L92 -86q10 -8 6 8', INK, 15)}${line('M14 -8L92 -86q10 -8 6 8', '#d9dde0', 9)}${circle(0, 4, 34, '#d9dde0', ink())}${circle(0, 4, 25, '#c3cad0', ink(1.4))}<g class="load">${circle(0, 4, 24, '#eda92c')}${line('M-16 -4q8 -10 20 -10', '#fff6cf', 4)}</g>`,

    ownPlate: (alone, across) => `${shade(92)}<rect x="-98" y="-90" width="196" height="180" rx="8" fill="#fffdf6" ${ink()}/>${line('M-90 -82H90V82H-90Z', BLUE, 3)}<g transform="scale(.68)">${china(94, 94, 'rings')}${circle(0, 0, 62, '#f3ecdc', ink(1.2))}${line('M-44 -22A50 50 0 0 1 -12 -48', '#fff', 5)}</g><g transform="translate(${across ? 78 : -78} 0) rotate(${across ? 180 : 0}) scale(.72)">${fork()}</g>${alone === true ? '' : `<g transform="translate(${across ? -78 : 78} 0) rotate(${across ? 180 : 0}) scale(.72)">${spoon()}</g>`}`,

    // The same place, once the host has sat down to it.
    // D: across the table, so the cutlery points the other way; the light does not.
    across: () => draw.ownPlate(false, true),
    sitting: () => draw.ownPlate(true, true) + `<g transform="scale(.68)">${circle(0, 0, 60, '#eda92c', ink())}${circle(-20, -12, 9, '#e4641d', ink(1.4))}${circle(18, 16, 9, '#e4641d', ink(1.4))}${line('M-28 22q12 -8 22 2M6 -26q10 8 22 2', '#ffe08a', 4)}${sprig(16, -12, 30, 0.6)}<g transform="translate(-4 22) rotate(34) scale(.8)">${spoon()}</g></g>`,

    tureen: () => {
      let s = shade(86, 86, 14, 22) + circle(5, 9, 81, '#c9c0ab', ink());
      s += `<g class="handle">${line('M-20 26L-84 84q-12 8 -12 -6', INK, 17)}${line('M-20 26L-84 84q-12 8 -12 -6', '#d9dde0', 11)}</g>`;
      [-1, 1].forEach((k) => { s += oval(k * 82, 0, 17, 27, CHINA, ink()) + oval(k * 86, 0, 6, 13, BLUE); });
      s += circle(0, 0, 80, CHINA, ink()) + around(20, 70, (x, y, deg, i) => (i % 2 ? circle(x, y, 3.4, BLUE) : petals(x, y, 3.6, BLUE, '#e9a52b')));
      s += circle(0, 0, 58, '#1d0503', 'opacity=".22" transform="translate(5 7)"') + circle(0, 0, 58, CHINA, ink(1.8)) + circle(0, 0, 50, 'none', `stroke="${BLUE}" stroke-width="3"`) + around(6, 33, (x, y, deg) => sprig(x, y, deg + 90, 0.9, BLUE));
      return s + circle(3, 5, 17, '#1d0503', 'opacity=".3"') + circle(0, 0, 17, BLUE, ink()) + circle(-5, -5, 5, '#8fa6e0') + line('M-50 -30A58 58 0 0 1 -22 -54', '#fff', 5);
    },

    flowers: () => {
      let s = shade(46, 46, 14, 20) + circle(0, 0, 44, '#e9a52b', ink()) + circle(0, 0, 30, '#7a4a0d', ink(1.5));
      [[-40, -30, '#f7f2e4'], [26, -48, '#f29ab0'], [44, 18, '#f7f2e4'], [-14, 46, '#7d93e0'], [-52, 20, '#f29ab0'], [2, -8, '#f7f2e4']].forEach(([x, y, c], i) => {
        s += line(`M0 0Q${x * 0.3} ${y * 0.9} ${x} ${y}`, '#2f5d24', 4) + oval(x * 0.7 + 8, y * 0.7, 14, 6, '#3f7a2c', `transform="rotate(${i * 61} ${x * 0.7 + 8} ${y * 0.7})"`) + petals(x, y, 11, c, '#f0b429');
      });
      return s;
    },

    spoon,
    fork,

    napkin: () => `<g>${path('M-62 -82H68V88H-62Z', '#1d0503', 'opacity=".28"')}${path('M-68 -90H62V80H-68Z', '#f4efe2', ink())}${line('M-52 -90V80M-42 -90V80M36 -90V80M46 -90V80', BLUE, 4)}</g><g transform="translate(-3 -2) scale(.86)">${fork()}</g>`,

    glass: () => shade(70, 70, 22, 28) + circle(0, 0, 72, '#cfe8ee', `opacity=".55" ${ink()}`) + circle(0, 0, 54, '#9c1b4f', ink(1.5)) + circle(6, 8, 36, '#7a0f3a') + line('M-60 -16A62 62 0 0 1 -18 -60', '#fff', 8) + line('M38 46A60 60 0 0 0 58 18', '#fff', 4),

    gravy: () => {
      const body = 'M-92 -4C-54 -12 -46 -52 6 -52C52 -52 74 -28 74 0C74 28 52 52 6 52C-46 52 -54 12 -92 4Z';
      return china(96, 72, 'rings') + path(body, '#1d0503', 'opacity=".3" transform="translate(7 10)"') + line('M72 -20C106 -30 106 30 72 20', INK, 15) + line('M72 -20C106 -30 106 30 72 20', CHINA, 10) +
        path(body, CHINA, ink()) + path('M-80 0C-48 -10 -36 -38 6 -38C40 -38 58 -20 58 0C58 20 40 38 6 38C-36 38 -48 10 -80 0Z', '#7b3a0c', ink(1.5)) + line('M-22 -22Q10 -34 36 -16', '#c97a30', 6);
    },

    milk: () => shade(62, 62, 14, 18) + circle(0, 0, 66, '#d7ecef', ink()) + circle(0, 0, 54, '#fffaf0', ink(1.4)) + circle(-16, -16, 9, '#fff') + line('M-58 -16A60 60 0 0 1 -18 -58', '#fff', 6),

    pickles: () => {
      let s = china(84, 62, 'rings');
      [[-24, -18, 20], [20, -14, -18], [-18, 18, -10]].forEach(([x, y, a]) => {
        s += `<g transform="translate(${x} ${y}) rotate(${a})">${path('M-30 2C-28 -14 -10 -13 0 -9C14 -14 30 -12 31 0C30 12 12 13 0 10C-14 14 -31 14 -30 2Z', '#6b8a22', ink(1.8))}${[-20, -9, 3, 14, 22].map((px, i) => circle(px, i % 2 ? 4 : -4, 2.4, '#c3d873', ink(0.6))).join('')}</g>`;
      });
      [[34, 20], [14, 28]].forEach(([x, y]) => {
        s += circle(x, y, 14, '#d7e58f', `stroke="#55701a" stroke-width="4"`) + around(6, 6, (px, py) => oval(x + px, y + py, 2.2, 1.6, '#fff7c4'));
      });
      return s + sprig(46, -30, 40, 0.9);
    },

    // A plate that has been eaten off. Somebody did that.
    scraped: () => china(88, 88, 'thin') + blob(-12, 8, 34, 0.45, '#8a4a12', 13, 'opacity=".5"') + line('M-46 -6Q-10 26 36 8M-34 24Q-4 42 30 30', '#8a4a12', 5, 'opacity=".55"') +
      [[20, -20], [30, -8], [6, -32], [-28, 30]].map(([x, y]) => circle(x, y, 5, '#73bd33', ink(1))).join('') +
      line('M-34 -34L4 -14', INK, 11) + line('M-34 -34L4 -14', CHINA, 7) + circle(-37, -31, 6, CHINA, ink(1.4)) + circle(-31, -39, 6, CHINA, ink(1.4)) +
      `<g transform="translate(24 18) rotate(128) scale(.6)">${fork()}</g>`,

    crumbs: () => {
      const rand = rng(99);
      return Array.from({ length: 22 }, () => blob((rand() - 0.5) * 170, (rand() - 0.5) * 150, 2 + rand() * 7, 0.35, '#e6a84a', Math.floor(rand() * 999), ink(1))).join('');
    },

    stain: () => blob(0, 0, 58, 0.4, '#5a2404', 77, 'opacity=".55"') + blob(60, 44, 14, 0.3, '#5a2404', 78, 'opacity=".55"') + circle(-70, 30, 7, '#5a2404', 'opacity=".55"'),

    // For the cleared table: a clean bowl, the spoon laid down in it.
    finished: () => draw.emptyBowl() + `<g transform="rotate(58) translate(0 6) scale(.9)">${spoon()}</g>`,
  };

  // ---- Second helpings: nothing comes back the way it left. ----

  const smear = (d, color, w = 9) => line(d, color, w, 'opacity=".45"');
  const sector = (r, from, to, fill, extra = '') => {
    const at = (deg) => `${n(Math.cos((deg * Math.PI) / 180) * r)} ${n(Math.sin((deg * Math.PI) / 180) * r)}`;
    return path(`M0 0L${at(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}Z`, fill, extra);
  };
  const crumbs = (x, y, spread, color, seed, count = 9) => {
    const rand = rng(seed);
    return Array.from({ length: count }, () => circle(x + (rand() - 0.5) * spread, y + (rand() - 0.5) * spread, 1.5 + rand() * 3.5, color, ink(0.8))).join('');
  };
  const left = (tool, x, y, turn, size) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${tool()}</g>`;
  const dumpling = (x, y, a, bitten) => `<g transform="translate(${x} ${y}) rotate(${a})">${path('M-27 8C-27 -30 27 -30 27 8Q0 18 -27 8Z', '#f1d596', ink())}${line('M-20 -4l6 5M-8 -17l2 8M8 -17l-2 8', '#c08a3c', 2.2)}${bitten ? path('M13 -19Q4 -10 14 -7Q8 2 20 2Q17 10 27 9C28 -3 22 -13 13 -19Z', '#a8602a', ink(1.6)) : ''}</g>`;
  const link = (x, y, a, short) => {
    const d = short ? 'M-14 2Q2 -6 22 0' : 'M-40 4Q0 -10 40 4';
    return `<g transform="translate(${x} ${y}) rotate(${a})">${line(d, INK, 27)}${line(d, '#8e3a15', 22.5)}${line('M-6 -9l6 14M10 -8l6 12', '#4a1604', 4)}${short ? oval(-15, 2, 7, 11, '#e9a58a', ink(1.6)) : ''}</g>`;
  };
  const candle = (x, y) => line(`M${x} ${y}l0 -22`, INK, 9) + line(`M${x} ${y}l0 -22`, '#6f86d6', 6) + path(`M${x} ${y - 40}Q${x + 9} ${y - 29} ${x} ${y - 24}Q${x - 9} ${y - 29} ${x} ${y - 40}Z`, '#ffc229', ink(1.5)) + circle(x, y - 29, 2.4, '#fff6cf');

  const half = {
    soup: () => china(96, 96) + circle(0, 0, 68, '#f4ecd8', ink()) + circle(0, 0, 59, 'none', 'stroke="#c9791b" stroke-width="3" opacity=".55"') +
      blob(8, 14, 40, 0.14, '#c9891f', 61, ink(1.6)) + line('M-14 8q9 -7 18 0t18 -1M-6 28q9 -6 18 0', '#e7bd63', 3) +
      circle(26, 28, 9, '#c2571c', ink(1.4)) + sprig(-12, 30, 40, 0.5) + left(spoon, 14, -4, 42, 0.78),

    bread: () => shade(84) + path('M-92 -40L-28 -96L95 34L30 92Z', '#f4efe2', ink()) + line('M-78 -40L42 82M-64 -52L56 70', '#c0392b', 3) +
      circle(0, 0, 78, '#a5621f', ink()) + circle(0, 0, 63, '#6e3a12', ink(1.5)) + circle(0, 0, 72, 'none', 'stroke="#e2a352" stroke-width="3.4" stroke-dasharray="9 8"') +
      `<g transform="translate(-8 0) rotate(-20) scale(1.4)">${path('M-34 0C-34 -34 20 -30 16 -18L24 -8L12 0L22 12L10 18C0 30 -34 26 -34 0Z', '#c97f2b', ink())}${path('M16 -18L24 -8L12 0L22 12L10 18Q-2 0 16 -18Z', '#fbe9bc', ink(1.6))}</g>` +
      crumbs(20, 18, 62, '#e6a84a', 62, 16),

    dumplings: () => china(98, 76, 'scallop') + oval(0, 0, 74, 54, '#f3d584', 'opacity=".35"') + smear('M-52 -6Q-20 -34 20 -18M-30 30Q6 44 44 22', '#b5651d') +
      dumpling(-34, 16, -52) + dumpling(26, -6, 24, true) + crumbs(8, 24, 60, '#b5651d', 63) + left(fork, 36, 26, 112, 0.66),

    mash: () => china(96, 96, 'rings') + path('M-62 -30C-40 -64 16 -58 10 -40L-22 -6L6 30C-20 52 -68 26 -62 -30Z', '#f3dfa0', ink()) +
      line('M-48 -26C-38 -44 -8 -48 0 -40M-48 0C-42 16 -26 24 -12 26', '#d9b660', 4.5) + smear('M-6 -12L42 8M-12 4L38 26M-14 20L28 44', '#e8cc7c', 6) +
      [[30, -30], [48, 2], [20, 50], [38, 40], [-4, 56], [52, 24]].map(([x, y]) => circle(x, y, 4.6, '#4f9a2a', ink(0.9))).join('') + left(fork, 24, 8, -124, 0.66),

    roast: () => {
      let s = china(99, 82, 'flower') + smear('M-56 10Q-30 46 20 44M28 -40Q60 -24 62 6', '#a4560f', 12);
      for (let i = 0; i < 5; i++) {
        const y = -30 + i * 14, w = 36 - Math.abs(i - 2) * 5;
        [-1, 1].forEach((k) => {
          const d = `M0 ${y}Q${k * w} ${y - 4} ${k * (w - 4)} ${y + 17}`;
          s += line(d, INK, 8) + line(d, '#f3e6c4', 4.6);
        });
      }
      s += line('M0 -40V36', INK, 13) + line('M0 -40V36', '#e6d3a4', 9);
      s += line('M40 34L66 46', INK, 12) + line('M40 34L66 46', CHINA, 8) + circle(68, 42, 6, CHINA, ink(1.4)) + circle(66, 52, 6, CHINA, ink(1.4)) + circle(37, 32, 9, '#b5561a', ink(1.6));
      return s + blob(-58, -20, 14, 0.14, '#e0a02e', 64, ink(1.8)) + blob(-40, 40, 11, 0.4, '#c9661c', 65, ink(1.4)) + crumbs(30, -34, 30, '#c9661c', 66, 6) + sprig(-46, 24, 70, 1.2, '#2f5d24');
    },

    casserole: () => {
      let s = `<rect x="-80" y="-60" width="176" height="140" rx="30" fill="#1d0503" opacity=".3"/>`;
      [-1, 1].forEach((k) => { s += `<rect x="${k * 82 - 13}" y="-24" width="26" height="48" rx="11" fill="#1f6f78" ${ink()}/>`; });
      s += `<rect x="-86" y="-66" width="172" height="132" rx="30" fill="#2b8a93" ${ink()}/><rect x="-73" y="-53" width="146" height="106" rx="21" fill="${CHINA}" ${ink(1.6)}/>`;
      s += smear('M-4 -30Q30 -10 52 -34M2 26Q34 4 56 30M14 -4L40 6', '#c2781c');
      s += path('M-65 -30Q-65 -46 -48 -46H8L-6 -22L12 -6L-10 14L6 46H-48Q-65 46 -65 30Z', '#e39a28', ink(1.8)) + blob(-42, -16, 13, 0.25, '#f6c648', 67) + blob(-30, 24, 11, 0.25, '#b55c18', 68) + blob(-14, -30, 8, 0.25, '#b55c18', 69);
      return s + crumbs(34, 10, 44, '#e39a28', 70, 7) + left(spoon, 30, 6, -52, 0.82);
    },

    sausages: () => shade(82) + `<g transform="rotate(38)">${path('M70 -14L150 -10Q162 0 150 10L70 14Z', '#2c2a2b', ink())}</g>` + circle(0, 0, 84, '#565253', ink()) + circle(0, 0, 71, '#2a2728') +
      blob(-10, -18, 34, 0.4, '#8a5a1c', 71, 'opacity=".5"') + blob(24, 30, 20, 0.4, '#d9b46a', 72, 'opacity=".45"') + link(-8, 20, 14) + link(20, -30, -34, true) + crumbs(-30, -20, 40, '#5a1d06', 73),

    pie: () => draw.pie() + sector(75, -100, 165, '#c6ced3', ink(2)) + smear('M8 -52Q52 -30 40 6M-4 36Q30 54 48 26M14 -14L30 -2', '#9d0f24', 11) + crumbs(30, 14, 66, '#e2a140', 74, 14) + circle(22, -30, 8, '#c2162e', ink(1)),

    jelly: () => china(98, 98, 'scallop') + blob(6, 12, 58, 0.22, '#d51752', 75, 'opacity=".45"') + blob(-12, 2, 42, 0.2, '#b80d45', 76, ink(), 0.8) + blob(-16, -6, 26, 0.18, '#ff5c86', 77, 'opacity=".8"') +
      circle(36, 30, 9, '#8d0b0b', ink(1.5)) + line('M-36 -16Q-24 -32 -4 -30', '#ffd7e2', 6) + left(spoon, 26, -10, 58, 0.74),

    cake: () => draw.cake() + sector(72, -78, 108, CHINA, ink(2)) + smear('M10 -40Q42 -18 30 12M8 26Q26 44 46 30', '#f29ab0', 10) + crumbs(32, 8, 60, '#f6d28a', 78, 18) + left(fork, 42, 6, 148, 0.7),

    trifle: () => draw.trifle() + blob(18, -12, 46, 0.2, '#c2162e', 79, ink(2)) + blob(20, -10, 34, 0.22, '#f6c33f', 80, ink(1.6)) + blob(22, -8, 18, 0.3, '#c98a3a', 81) + left(spoon, 26, -14, 46, 0.82),
  };

  // Foil, a strip of tape, and somebody's handwriting.
  const tapes = ['for you', 'Tuesday', 'reheat me', 'yours', 'don’t waste', 'for later', 'eat first'];
  const foil = (name, pick) => {
    const rand = rng(500 + pick * 31 + name.length);
    const rim = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * Math.PI * 2;
      const r = 70 + rand() * 18;
      return [Math.cos(a) * r, Math.sin(a) * r * 0.9];
    });
    const shape = `M${rim.map((p) => p.map(n).join(' ')).join('L')}Z`;
    let s = draw[name]() + path(shape, '#1d0503', 'opacity=".3" transform="translate(4 6)"') + path(shape, '#c3cad0', ink());
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % rim.length];
      const m = [(rand() - 0.5) * 50, (rand() - 0.5) * 50];
      s += path(`M${p.map(n)}L${q.map(n)}L${m.map(n)}Z`, ['#e9eef2', '#9aa4ae', '#d5dbe0', '#b0b9c1'][i % 4], 'opacity=".85"');
    });
    s += line('M-52 -30L-14 -44L2 -20M20 36L48 18L60 30M-40 38L-22 22', '#fff', 3) + path(shape, 'none', ink());
    const word = tapes[pick % tapes.length];
    return s + `<g transform="rotate(${n(rand() * 30 - 15)})">${path('M-62 -17L60 -20L64 -8L58 2L65 14L60 20L-60 18L-65 8L-58 -2L-64 -10Z', '#f1dfae', ink(1.6))}<text y="9" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-weight="700" font-size="${word.length > 8 ? 23 : 28}" ${word.length > 6 ? 'textLength="102" lengthAdjust="spacingAndGlyphs"' : ''} fill="#21305f">${word}</text></g>`;
  };

  // Warmed up once too often: a skin, then a black corner, still smoking.
  const burnt = (name) => {
    const rand = rng(900 + name.length);
    let s = draw[name]() + circle(0, 0, 50, '#8a4b0c', 'opacity=".26"') + line('M-34 -4q9 -9 18 0t18 0t16 -3M-30 16q8 -8 16 0t18 -1M-16 -24q8 -7 16 0', '#6a2c05', 3, 'opacity=".7"');
    s += blob(20, 18, 32, 0.3, '#3b1503', 911, 'opacity=".88"') + blob(28, 24, 18, 0.34, '#140702', 912) + blob(-30, -24, 13, 0.4, '#3b1503', 913, 'opacity=".8"');
    for (let i = 0; i < 22; i++) s += circle((rand() - 0.5) * 96, (rand() - 0.5) * 90, 1 + rand() * 2.6, '#140702');
    return s + line('M16 8c-12 -14 10 -22 -2 -38M34 6c-10 -16 12 -24 2 -44', '#d9d0c8', 4, 'opacity=".65"');
  };

  // Things that do not belong together, served as if they did.
  const wrong = {
    jelly: () => {
      let s = draw.jelly();
      [[-48, -8], [-30, 36], [14, 48], [46, 18], [40, -30], [-4, -48]].forEach(([x, y], i) => {
        if (i % 3 === 0) s += circle(x, y, 13, '#d97b6a', ink(1.4)) + crumbs(x, y, 14, '#f6dcc8', 940 + i, 4);
        else if (i % 3 === 1) s += circle(x, y, 10, '#e4641d', ink(1.4)) + circle(x, y, 4, '#f58b2e');
        else [[-7, -3], [2, 4], [8, -6]].forEach(([a, b]) => { s += circle(x + a, y + b, 5.5, '#73bd33', ink(1)); });
      });
      return s + around(14, 50, (x, y) => circle(x, y, 9, '#ff5c86', 'opacity=".28"'));
    },
    mash: () => draw.mash() + [[-44, -14], [-20, -30], [6, -8]].map(([x, y]) => candle(x, y)).join(''),
    roast: () => draw.roast() + [[-20, -26], [2, -40], [22, -22], [-4, -6], [20, 8], [-22, 6]].map(([x, y]) => circle(x, y, 10, '#6f9a2e', ink(1.3)) + line(`M${x - 6} ${y + 4}q0 -11 8 -11M${x + 6} ${y - 2}q0 9 -8 10`, '#b9d668', 2)).join(''),
    trifle: () => draw.trifle() + dumpling(-24, -8, -30) + dumpling(26, 20, 40) + link(6, -34, 18, true),
    pie: () => draw.pie() + Array.from({ length: 36 }, (_, i) => circle(Math.cos(i * 2.4) * Math.sqrt(i) * 6, Math.sin(i * 2.4) * Math.sqrt(i) * 6, 5.5, i % 4 ? '#4f9a2a' : '#73bd33', ink(1))).join(''),
    soup: () => draw.soup() + `<g transform="translate(-4 6) rotate(-24)">${path('M-34 22L36 4L-22 -30Z', '#f6d28a', ink(2))}${line('M-28 -4L12 7', '#c2162e', 4)}${line('M-34 22L-22 -30', '#f29ab0', 12)}</g>`,
  };

  // ---- What the table leaves behind: spills, splashes and things that roll. ----

  // Each piece slides out from the point of impact and stays where it stops.
  const fly = (x, y, inner) => `<g class="fly" style="--x:${n(-x)}px;--y:${n(-y)}px">${inner}</g>`;
  // Liquid lies flat: no shadow and no outline, only its color and the light on it.
  const spill = (color, seed) => {
    const rand = rng(seed);
    let s = blob(-3, -3, 56, 0.42, color, seed, 'opacity=".82"');
    s += blob((rand() - 0.5) * 50, (rand() - 0.5) * 50, 22, 0.4, color, seed + 1, 'opacity=".9"') + line('M-34 -16Q-24 -34 -4 -38', '#fff', 4, 'opacity=".65"') + circle(14, -30, 3, '#fff', 'opacity=".65"');
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2, r = 66 + rand() * 32;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      s += fly(x, y, circle(x, y, 2.5 + rand() * 6, color, 'opacity=".85"'));
    }
    return s;
  };
  const peas = (seed) => {
    const rand = rng(seed);
    return Array.from({ length: 24 }, () => {
      const a = rand() * Math.PI * 2, r = 20 + rand() * 76;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      return fly(x, y, circle(x + 2, y + 3, 6, '#1d0503', 'opacity=".3"') + circle(x, y, 6, rand() > 0.5 ? '#4f9a2a' : '#73bd33', ink(1)) + circle(x - 2, y - 2, 1.6, '#d8f49a'));
    }).join('');
  };
  // A glass that did not survive the elbow room.
  const tipped = (color, seed) =>
    `<g transform="translate(34 14) scale(.7)">${spill(color, seed)}</g><g transform="translate(-44 -20) rotate(24)">${path('M-44 -20L30 -28Q44 0 30 28L-44 20Q-52 0 -44 -20Z', '#cfe8ee', `opacity=".7" ${ink()}`)}${oval(31, 0, 11, 28, '#e8f4f7', ink(1.8))}${oval(31, 0, 6, 20, color)}${line('M-34 -13L18 -18', '#fff', 5)}</g>`;

  const kinds = { half, foil: true, burnt: ['soup', 'mash', 'casserole', 'sausages', 'pie', 'dumplings'], wrong };
  const has = (name, kind) => (kind === 'foil' ? name in half : kind === 'burnt' ? kinds.burnt.includes(name) : name in kinds[kind]);

  // "roast", "roast:half", "roast:foil:3"
  const render = (spec) => {
    const [name, kind, pick] = spec.split(':');
    if (name === 'spill') return spill(`#${kind}`, Number(pick));
    if (name === 'tipped') return tipped(`#${kind}`, Number(pick));
    if (name === 'peas') return peas(Number(kind));
    if (name === 'strew') {
      const rand = rng(Number(kind));
      return Array.from({ length: 16 }, () => blob((rand() - 0.5) * 170, (rand() - 0.5) * 150, 2 + rand() * 8, 0.35, rand() > 0.3 ? '#e6a84a' : '#f7dfa6', Math.floor(rand() * 999), ink(1))).join('');
    }
    if (kind === 'half') return half[name]();
    if (kind === 'foil') return foil(name, Number(pick || 0));
    if (kind === 'burnt') return burnt(name);
    if (kind === 'wrong') return wrong[name]();
    return draw[name]();
  };

  const steam = () => `<g class="steam">${[-28, 4, 34].map((x, i) =>
    line(`M${x} 4C${x - 14} -14 ${x + 14} -30 ${x} -48S${x - 5} -74 ${x + 5} -86`, '#fff8e6', 3.6, `opacity=".5" style="animation-delay:${-i * 1.7}s"`)).join('')}</g>`;

  window.Dishes = {
    draw,
    kit: { INK, CHINA, BLUE, rng, n, circle, oval, path, line, ink, shade, around, blob, petals, sprig, china, spoon, fork },
    rng,
    has,
    svg: (spec, withSteam) => `<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">${render(spec)}${withSteam ? steam() : ''}</svg>`,
  };
})();
