// The shelf: slices the visitor chose to keep, stored in this browser only,
// and the picture that can be saved of each one.

const LIMIT = 24;
const $ = (id) => document.getElementById(id);

const REACHED = [
  'dipped, and lifted in time',
  'soaked as far as souper',
  'soaked as far as soupe',
  'soaked down to sūpan',
];

const times = (n) => (n === 0 ? 'whole' : n === 1 ? 'torn once' : n === 2 ? 'torn twice' : `torn ${n} times`);
export const describeKept = (k) => `${REACHED[k.level]} · ${times(k.tears)}`;

// IndexedDB holds the pictures. Where it is refused, the shelf lasts the visit.
function store() {
  let db = null;
  const memory = new Map();
  const run = (mode, act) => new Promise((ok, no) => {
    const tx = db.transaction('slices', mode);
    const request = act(tx.objectStore('slices'));
    tx.oncomplete = () => ok(request?.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
  return {
    lasting: true,
    async open() {
      try {
        db = await new Promise((ok, no) => {
          const request = indexedDB.open('supping-sop', 1);
          request.onupgradeneeded = () => request.result.createObjectStore('slices', { keyPath: 'id' });
          request.onsuccess = () => ok(request.result);
          request.onerror = () => no(request.error);
        });
        return await run('readonly', (s) => s.getAll());
      } catch {
        db = null;
        this.lasting = false;
        return [];
      }
    },
    async put(item) {
      memory.set(item.id, item);
      if (!db) return;
      try { await run('readwrite', (s) => s.put(item)); } catch { this.lasting = false; }
    },
    async drop(id) {
      memory.delete(id);
      if (!db) return;
      try { await run('readwrite', (s) => s.delete(id)); } catch { this.lasting = false; }
    },
  };
}

const image = (url) => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = url;
});

// Cuts off the empty space a tear leaves, so that every slice stands on the shelf.
function trim(picture) {
  const { width, height } = picture;
  const data = picture.getContext('2d').getImageData(0, 0, width, height).data;
  let low = height - 1;
  const empty = (y) => {
    let n = 0;
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 128) n++;
    return n < width * 0.04;
  };
  while (low > 40 && empty(low)) low--;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = Math.min(height, low + 8);
  c.getContext('2d').drawImage(picture, 0, 0);
  return c;
}

// A card to take away: the slice against the wall, its foot above the wine.
async function card(item) {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d');
  g.fillStyle = '#b4c3b8';
  g.fillRect(0, 0, 1200, 1500);
  const light = g.createRadialGradient(150, 80, 0, 150, 80, 1500);
  light.addColorStop(0, 'rgba(255,250,230,.22)');
  light.addColorStop(1, 'rgba(20,30,30,.16)');
  g.fillStyle = light;
  g.fillRect(0, 0, 1200, 1500);
  const wine = g.createLinearGradient(0, 1190, 0, 1500);
  wine.addColorStop(0, '#3f0814');
  wine.addColorStop(1, '#16020a');
  g.fillStyle = wine;
  g.fillRect(0, 1190, 1200, 310);

  const img = await image(item.url);
  const w = 900;
  const h = (w * img.height) / img.width;
  // a torn slice is short, so it is hung at the middle of the wall
  const y = Math.max(40, (1190 - h) / 2 - 10);
  g.save();
  g.shadowColor = 'rgba(20,10,10,.32)';
  g.shadowBlur = 36;
  g.shadowOffsetX = 34;
  g.shadowOffsetY = 30;
  g.drawImage(img, 150, y, w, h);
  g.restore();

  g.textAlign = 'center';
  g.fillStyle = '#f1dcc0';
  g.font = 'italic 58px SopFell, Georgia, serif';
  g.fillText('a sop', 600, 1300);
  g.font = 'italic 36px SopFell, Georgia, serif';
  g.fillText(describeKept(item), 600, 1360);
  if (item.said) g.fillText(`the bowl said: ${item.said}`, 600, 1408);
  g.globalAlpha = 0.6;
  g.font = 'italic 30px SopFell, Georgia, serif';
  g.fillText('supp.ing', 600, 1466);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

export async function makeShelf({ say, onClose }) {
  const db = store();
  let items = (await db.open()).sort((a, b) => a.at - b.at);
  for (const item of items) item.url = URL.createObjectURL(item.blob);
  let chosen = null;
  let armed = null; // the first of the two presses that throw a slice out
  const disarm = () => {
    clearTimeout(armed);
    armed = null;
    $('toss').textContent = 'throw it out';
  };
  // the page behind an open dialog is not announced, so it has its own voice
  const tell = (text) => { $('told').textContent = text; if (!dialog.open) say(text); };
  const dialog = $('larder');
  const button = $('shelf');

  const thumb = (item) => {
    const img = document.createElement('img');
    img.src = item.url;
    img.alt = '';
    img.draggable = false;
    return img;
  };

  function show() {
    button.hidden = !items.length;
    button.querySelector('.slices').replaceChildren(...items.slice(-3).map(thumb));
    button.querySelector('.count').textContent = items.length < 2 ? 'your shelf' : `your shelf · ${items.length}`;
    button.setAttribute('aria-label', `Your shelf: ${items.length} kept ${items.length === 1 ? 'slice' : 'slices'}. Open it.`);
    if (!dialog.open) return;
    const list = $('rows');
    list.replaceChildren(...[...items].reverse().map((item) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', describeKept(item));
      b.setAttribute('aria-pressed', String(item === chosen));
      b.append(thumb(item));
      b.addEventListener('click', () => { disarm(); chosen = item; show(); list.querySelector('[aria-pressed="true"]')?.focus(); });
      li.append(b);
      return li;
    }));
    $('one').hidden = !chosen;
    $('none').hidden = !!items.length;
    if (chosen) {
      $('big').src = chosen.url;
      $('big').alt = `A kept slice, ${describeKept(chosen)}.`;
      $('about').textContent = chosen.said ? `${describeKept(chosen)} · the bowl said: ${chosen.said}` : describeKept(chosen);
    }
    $('where').textContent = db.lasting
      ? 'Kept in this browser and nowhere else.'
      : 'This browser will not store them, so they last as long as this visit. Save the ones you want.';
  }

  button.addEventListener('click', () => {
    chosen = items[items.length - 1] ?? null;
    dialog.showModal();
    show();
  });
  $('shut').addEventListener('click', () => dialog.close());
  // only a press on the dark around the dialog closes it, not one on its margin
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  let emptied = false;
  dialog.addEventListener('close', () => {
    disarm();
    $('told').textContent = '';
    if (!items.length) $('hold').focus({ preventScroll: true });
    onClose?.();
    // said last, on the page, since the dialog it was thrown out from has gone
    if (emptied) say('Thrown out.');
    emptied = false;
  });
  $('save').addEventListener('click', async () => {
    const item = chosen;
    if (!item) return;
    const url = URL.createObjectURL(await card(item));
    const a = document.createElement('a');
    a.href = url;
    a.download = `sop-${item.seed.toString(36)}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    tell('Saved as a picture.');
  });
  // two presses, so that one slip does not lose a slice: a double click or a
  // held key is still one
  $('toss').addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });
  $('toss').addEventListener('click', (e) => {
    if (e.detail > 1) return;
    if (!armed) {
      $('toss').textContent = 'really throw it out?';
      armed = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    const i = items.indexOf(chosen);
    if (i < 0) return;
    URL.revokeObjectURL(chosen.url);
    db.drop(chosen.id);
    items.splice(i, 1);
    chosen = items[Math.min(i, items.length - 1)] ?? null;
    show();
    if (items.length) { tell('Thrown out.'); return; }
    emptied = true;
    dialog.close();
  });

  show();

  return {
    get open() { return dialog.open; },
    get full() { return items.length >= LIMIT; },
    get count() { return items.length; },
    // Where the next slice will stand, for the flight from the fork.
    landing() {
      button.hidden = false;
      const row = button.querySelector('.slices').getBoundingClientRect();
      const n = Math.min(3, items.length + 1);
      const thumb = row.width * 0.31;
      const gap = row.width * 0.03;
      return { thumb, x: row.left + (row.width - n * thumb - (n - 1) * gap) / 2 + (n - 1) * (thumb + gap), bottom: row.bottom };
    },
    trim,
    // Stores the slice at once; the returned function sets it on the shelf.
    async add(picture, facts) {
      const blob = await new Promise((ok) => trim(picture).toBlob(ok, 'image/webp', 0.92));
      const item = { id: `${Date.now()}-${facts.seed}`, at: Date.now(), blob, ...facts };
      await db.put(item);
      return () => {
        item.url = URL.createObjectURL(blob);
        items.push(item);
        show();
      };
    },
  };
}
