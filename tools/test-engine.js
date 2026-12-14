// Simulerar spel för att testa motorn: node tools/test-engine.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const store = {};
const ctx = { window: {}, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, Math, JSON, Date, Object, Set };
ctx.window = ctx; vm.createContext(ctx);
const root = path.join(__dirname, '..');
const files = [...Array.from({ length: 10 }, (_, i) => `words/level${String(i + 1).padStart(2, '0')}.js`), 'animals.js', 'engine.js'];
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const E = ctx.Engine;
let fails = 0;
const check = (cond, msg) => { if (!cond) { fails++; console.log('FEL:', msg); } else console.log('ok:', msg); };

function play(correctFn) {
  const qs = E.buildRound();
  const res = qs.map(q => E.answer(q, correctFn(q) ? q.word.w : q.word.d[0]));
  return { qs, out: E.finishRound(qs, res) };
}
check(E.WORDS.length === 1000, '1000 ord laddade');
check(E.state.level === 2, 'startnivå 2');

// Omgång med 10 rätt ger djur
let r = play(() => true);
check(r.qs.length === 10, 'omgång har 10 frågor');
check(new Set(r.qs.map(q => q.word.w)).size === 10, 'inga dubbletter i omgången');
check(r.qs.every(q => q.options.length === 3 && q.options.includes(q.word.w)), 'tre alternativ inkl. rätt svar');
check(r.out.animal && E.state.animals.length === 1, '10/10 ger ett djur');
// Två höga omgångar i rad -> nivå upp
r = play(() => true);
check(E.state.level === 3 && r.out.levelChange === 1, 'nivå höjs efter två omgångar med ≥9 rätt');

// Många fel -> nivå ned, felord återkommer
let wrongWords;
r = play((q) => { return false; });
wrongWords = r.qs.map(q => q.word.w);
check(r.out.levelChange === -1 && E.state.level === 2, 'nivå sänks vid ≥4 fel');
check(!r.out.animal, 'inget djur vid fel');
r = play(() => true);
const reviewed = r.qs.filter(q => wrongWords.includes(q.word.w));
check(reviewed.length === 3, `max 3 felord återkommer i nästa omgång (fick ${reviewed.length})`);
check(reviewed.every(q => q.review), 'felord markeras som repetition');

// Alla felord ska komma tillbaka inom några omgångar och till slut bli bemästrade
for (let i = 0; i < 30; i++) play(() => true);
const left = wrongWords.filter(w => E.state.words[w].due !== null);
check(left.length === 0, `alla felord har repeterats och bemästrats (kvar: ${left.length})`);

// Nivågränser
E.setLevel(1); play(() => false); check(E.state.level === 1, 'nivå går inte under 1');
E.setLevel(10); play(() => true); play(() => true); check(E.state.level === 10, 'nivå går inte över 10');

// Samla alla djur -> guld
E.reset();
for (let i = 0; i < 45; i++) play(() => true);
check(E.state.animals.length === 40 && E.state.gold.length === 5, `40 djur + guld efter 45 perfekta omgångar (guld: ${E.state.gold.length})`);

// Regelberöm förekommer
E.reset(); let praised = 0;
for (let i = 0; i < 20; i++) if (play(() => true).out.rulePraise) praised++;
check(praised > 0, `regelberöm ges (${praised} gånger på 20 omgångar)`);

// Export/import
const dump = E.exportData(); E.reset(); E.importData(dump);
check(E.state.round === 20, 'export/import bevarar data');

// Markering av svår del
const hl = w => { const o = E.WORDS.find(x => x.w === w); return o.hl ? o.w.slice(o.hl[0], o.hl[1]) : null; };
console.log('markering:', ['ljus', 'sjukhus', 'restaurang', 'kväll', 'stjärna', 'choklad', 'hjärta', 'sommar', 'fönster', 'jacka', 'pengar', 'sax', 'tandborste', 'kjol', 'cykel', 'skog', 'giraff', 'journalist', 'ingenjör', 'knäet'].map(w => `${w}→${hl(w)}`).join(', '));
const noHl = E.WORDS.filter(w => !w.hl).map(w => w.w);
console.log(`ord utan markering: ${noHl.length}`, noHl.slice(0, 20).join(', '));
console.log(fails ? `\n${fails} test misslyckades` : '\nAlla test OK');
process.exit(fails ? 1 : 0);
