// Run: node test.mjs [folder with animals.txt and wikt.txt reference lists]
import fs from 'node:fs';
const html = fs.readFileSync(new URL('index.html', import.meta.url), 'utf8');
const core = html.split('/*CORE*/')[1].split('/*END*/')[0];
const {DATA, makeRound, makeOptions, learn, fair, BY} = new Function(core + ';return {DATA,makeRound,makeOptions,learn,fair,BY}')();
const must = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } };

must(new Set(DATA.map(a => a.word)).size === DATA.length, 'answer words are unique');
const real = new Set(DATA.flatMap(a => [a.word, ...a.ok]));
for (const a of DATA) {
  must(a.hook && a.jokes.length === 2, a.name + ' fields');
  for (const j of a.jokes) must(!real.has(j), 'joke is a real word: ' + j);
  for (let i = 0, seen = []; i < 300; i++) {
    const o = makeOptions(a, seen), wrong = o.filter(x => x.t !== 'yes').map(x => x.w);
    must(o.length === 6 && new Set(o.map(x => x.w)).size === 6, a.name + ' six different');
    must(o.filter(x => fair(a, x.w)).length === 1, a.name + ' one right answer');
    must(o.filter(x => x.t === 'joke').length === 1, a.name + ' one joke');
    must(!wrong.some(w => seen.includes(w)), a.name + ' new wrong options');
    seen = wrong;
  }
}
// Players who always miss 8 particular words, and know the rest.
let hard = 0, easy = 0, players = 60, rounds = 40, closest = 1e9, again = 0, total = 0;
for (let k = 0; k < players; k++) {
  const p = {}, shown = {}, bad = new Set([...DATA].sort(() => Math.random() - .5).slice(0, 8).map(a => a.name));
  let n = 0;
  for (let r = 1; r <= rounds; r++) {
    const q = makeRound(p, n, shown);
    must(q.length === 10 && new Set(q).size === 10, 'ten different questions');
    q.forEach((name, i) => {
      const o = makeOptions(BY[name], p[name]?.seen, shown, ++n, q.slice(i + 1));
      if (p[name]) closest = Math.min(closest, n - p[name].n - 1);
      for (const x of o) if (x.t !== 'joke') { total++; if (n - shown[x.w] <= 20) again++; shown[x.w] = n; }
      bad.has(name) ? hard++ : easy++;
      learn(p, name, !bad.has(name), n);
      p[name].seen = o.filter(x => x.t !== 'yes').map(x => x.w);
    });
  }
  must(Object.keys(p).length === DATA.length, 'every animal met in 40 rounds');
}
hard /= players * 8; easy /= players * (DATA.length - 8);
console.log(`${DATA.length} animals. In ${rounds} rounds a missed word is asked ${hard.toFixed(1)} times, a known one ${easy.toFixed(1)}.`);
console.log(`Fewest questions between repeats: ${closest}. Option words seen in the 20 questions before: ${(again / total * 100).toFixed(1)}%.`);
must(closest >= 20, '20 other questions between repeats');
must(hard > easy * 2, 'mistakes come back more often');

const dir = process.argv[2];
if (dir) {
  const wp = fs.readFileSync(dir + '/animals.txt', 'utf8').split('\n|-'), wk = fs.readFileSync(dir + '/wikt.txt', 'utf8').split('\n'), wkt = wk.join('\n');
  const one = {wolves: 'wolf', geese: 'goose', puppies: 'dog', cows: 'cattle', finches: 'finch', foxes: 'fox', hippos: 'hippo', rhinos: 'rhino', kittens: 'cat', 'wild boar': 'boar', cockroaches: 'cockroach', mice: 'mouse', butterflies: 'butterfl', ladybirds: 'ladybug', peacocks: 'peafowl', mosquitoes: 'mosquito', peccaries: 'peccar', platypuses: 'platypus', buffaloes: 'buffalo', guineafowl: 'guinea fowl', bullfinches: 'bullfinch', thrushes: 'thrush', pandas: 'panda', vultures: 'vulture', pugs: 'pugs', chicks: 'chick', wildebeest: 'wildebeest'};
  // No other answer that a reference lists for this animal may count as wrong.
  for (const a of DATA) {
    const s = (one[a.name] || a.name.replace(/s$/, '')), name = new RegExp('^[^a-z]*' + s + '\\b', 'i');
    const text = wp.filter(r => name.test(r.trim().replace(/^[|\s[]+/, ''))).join(' ').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, ' ').toLowerCase();
    const also = DATA.filter(d => d !== a && !fair(a, d.word) && (new RegExp('\\b' + d.word + '\\b').test(text) || new RegExp('\\b' + d.word + ' of ' + s, 'i').test(wkt)));
    if (also.length) console.log('CHECK ' + a.name + ': ' + also.map(d => d.word));
  }
  for (const a of DATA) {
    const s = one[a.name] || a.name.replace(/s$/, '');
    const inWp = wp.some(r => r.slice(0, 120).toLowerCase().includes(s) && r.toLowerCase().includes(a.word));
    const inWk = new RegExp('\\b' + a.word + '\\b[^\\n]{0,60}' + s, 'i').test(wkt);
    if (!inWp || !inWk) console.log((inWp ? 'WP only' : inWk ? 'WK only' : 'UNSOURCED') + ': ' + a.word + ' of ' + a.name);
  }
}
console.log(process.exitCode ? 'FAILED' : 'All checks passed');
