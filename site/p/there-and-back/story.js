// What the cloth says. Each word form and date here is sourced in docs/there-and-back.md.
// Spellings between underscores are sewn in red.
const the = (ch) => (ch === '*' ? 'star' : ch);
const pick = (list) => { let i = 0; return () => list[i++ % list.length]; };
const fish = pick(['Here a fish gets in.', 'Here is another fish.', 'Here a fish is surprised.', 'Here the fish are talking.']);
const lost = pick([(c) => `Here the ${c} is lost.`, (c) => `Here nobody saw the ${c} go.`, (c) => `Here they do without the ${c}.`]);
const when = { 13: 'in the 1200s', 14: 'in the 1300s', 15: 'in the 1400s', '13-14': 'in the 1200s and 1300s', '14-15': 'in the 1300s and 1400s', '14-16': 'from the 1300s to the 1500s', '13-16': 'from the 1200s to the 1500s', '15-16': 'in the 1400s and 1500s' };

export const story = {
  first: '*sūpan', cousin: '*suppa', french: 'soper',
  open: 'Here two cousins part. Push the sea.',
  push: ['The sea. Hold to push the boat toward England.', 'The sea. Hold to push the boat back for the cousin.', 'The sea. Hold to push the boat home to England.'],
  over: (c) => `Here the ${the(c)} goes in.`,
  back: (c) => `Here the ${the(c)} is got back.`,
  lost: (c) => lost()(the(c)),
  found: (c) => `Here a stray ${c} climbs in.`,
  ashore1: 'Here it comes ashore, damp.',
  wear: [
    { to: 'sūpan', say: 'Here someone writes it down: _sūpan_, to sip.', hold: 2600 },
    { to: 'supe', say: 'Here the end wears off.', hold: 1500 },
    { to: 'sup', say: 'Here it is _sup_. That took a thousand years.', hold: 2600 },
  ],
  leave1: 'Here the boat goes back for the cousin.',
  caught: (k) => ({ loaf: 'Here a loaf gets in.', onion: 'Here an onion gets in.', cheese: 'Here a cheese gets in.', cask: 'Here a cask gets in. Good.' })[k] ?? fish(),
  ashore2: 'Here the cousin has learned French.',
  french2: 'It was wet bread. Now it is the evening meal: _soper_.',
  leave2: 'Here it goes over. There is weather.',
  gull: (c) => `Here a gull wants the ${c}.`,
  shoo: 'Here the gull thinks again.',
  taken: (c) => `Here the gull has the ${c}.`,
  whale: 'Here the sea stands up.',
  ashore3: (w) => `Here comes ashore: _${w}_.`,
  mend: 'Here the English mend it with their own wool.',
  wrote: (f) => `Here they write _${f.form}_, as some did ${when[f.c]}.`,
  settle: 'Here they settle on _supper_.',
  meet: 'Here the cousins meet.',
  verb: 'Here it takes its coat off: _sup_, to eat supper.',
  table: 'Here nobody can tell them apart.',
  last: 'Here they sup.',
  step: (n, leg) => ['Here the boat is out.', 'Here is a good deal of sea.', 'Here is the middle of the sea.', leg === 1 ? 'Here is the other side, nearly.' : 'Here is land, nearly.', 'Here is land.'][n],
  // Spellings of the noun in English, with their centuries, from the New English Dictionary.
  forms: [
    { form: 'super', c: '13-14' }, { form: 'supere', c: '13' }, { form: 'soper', c: '13-16' }, { form: 'sopper', c: '14' }, { form: 'sopere', c: '14-15' },
    { form: 'souper', c: '14-16' }, { form: 'soupere', c: '14-15' }, { form: 'suppere', c: '15' }, { form: 'soupper', c: '15-16' }, { form: 'supper', c: 'since' },
  ],
  // The nearest recorded spelling to whatever got out of the boat.
  hear(got) {
    const o = got.includes('o'), u = got.includes('u') || !o, pp = got.includes('pp'), e = /re$/.test(got);
    let form = `s${o ? 'o' : ''}${u ? 'u' : ''}${pp ? 'pp' : 'p'}er${e ? 'e' : ''}`;
    if (!this.forms.some((f) => f.form === form)) form = form.slice(0, -1);
    return this.forms.find((f) => f.form === form);
  },
  tips: ['A fast boat picks nothing up.', 'Gulls like an o.', 'A steep sea tips them out at the front.', 'Slow down and they swim back.', 'A gull does not like being bounced.'],
  count(n, all) { return n === all ? `All ${all} ways they spelled it. The sea has nothing more to teach you.` : `${n} of ${all} ways they spelled it. ${this.tips[(n + (this.told = (this.told ?? -2) + 1)) % this.tips.length]}`; },
};
when.since = 'from the 1400s on';
