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

E.reset();
// Svårighet hålls inom nivåns spann (nivå 1 = 1–3)
E.setLevel(1); play(() => false); check(E.state.level === 1, 'svårighet går inte under nivåns min');
E.setLevel(10); check(E.state.level === 3, 'setLevel begränsas till nivåns max');
play(() => true); play(() => true); check(E.state.level === 3, 'svårighet går inte över nivåns max');
check(!E.setWorld(2) && E.state.world === 1, 'låst nivå kan inte väljas');

// Klara nivå 1 -> nivå 2 låses upp, svårighet byts
E.reset();
let done1 = null, n = 0;
while (!done1 && n < 20) { n++; const o = play(() => true).out; if (o.worldComplete) done1 = o; }
check(n === 10 && done1.worldComplete === 1 && done1.nextWorld === 2, `nivå 1 klar efter 10 perfekta omgångar (${n})`);
check(E.state.world === 2 && E.state.level === 3, 'nivå 2 aktiv med startsvårighet 3');
check(E.worldAnimals(1).every(id => E.state.animals.includes(id)), 'alla djur i nivå 1 samlade');
r = play(() => true);
check(E.worldAnimals(2).includes(r.out.animal), 'nytt djur kommer från nivå 2');
E.setLevel(1); play(() => false); check(E.state.level === 3, 'svårighet i nivå 2 går inte under 3');
check(r.qs.filter(q => !q.review).every(q => q.word.lvl >= 2 && q.word.lvl <= 5), 'nivå 2 ger ord från rätt svårighet (± boost)');

// Spela om klar nivå -> guld från den nivån
check(E.setWorld(1) && E.state.level === 2, 'kan gå tillbaka till klar nivå');
r = play(() => true);
check(r.out.gold && E.worldAnimals(1).includes(r.out.animal) && !r.out.worldComplete, 'omspelad nivå ger guld-djur från nivån');

// Alla 40 -> sedan guld
E.reset();
for (let i = 0; i < 45; i++) play(() => true);
check(E.state.animals.length === 40 && E.state.gold.length === 5 && E.state.world === 4, `40 djur + 5 guld efter 45 perfekta omgångar (guld: ${E.state.gold.length})`);

// Gammal data (utan nivå) med djur utspridda: hamnar i första ej klara nivån
const old = JSON.parse(E.exportData());
delete old.world; old.level = 7;
old.animals = [...E.worldAnimals(1), ...E.worldAnimals(3).slice(0, 4)]; old.gold = [];
E.importData(JSON.stringify(old));
check(E.state.world === 2 && E.state.level === 5 && E.isUnlocked(2) && !E.isUnlocked(3), 'gammal data: nivå 2 aktiv, svårighet justerad till 5');
old.animals = E.worldAnimals(3).slice(0, 4); old.level = 7;
E.importData(JSON.stringify(old));
check(E.state.world === 1 && E.state.level === 3 && E.state.animals.length === 4, 'gammal data: djur i senare nivå behålls, nivå 1 aktiv');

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
