// Spelmotor: ord, nivåanpassning, repetition av felord, statistik och belöningar.
(function () {
  'use strict';

  const STORAGE_KEY = 'ordquiz-v1';
  const ROUND_SIZE = 10;
  const MAX_REVIEW_PER_ROUND = 3;
  const REVIEW_INTERVALS = [1, 3, 7]; // antal omgångar tills ordet kommer tillbaka
  const START_LEVEL = 2;
  const RULE_WINDOW = 20;

  const RULES = {
    sj:   { name: 'sj-ljud',          tip: 'sj-ljudet kan stavas på många sätt: sj, sk, skj, stj, sch, ch, g eller j.' },
    tj:   { name: 'tj-ljud',          tip: 'tj-ljudet kan stavas tj, k eller kj. Före e, i, y, ä och ö blir det ofta k.' },
    j:    { name: 'j-ljud',           tip: 'j-ljudet kan stavas j, g, gj, hj, dj eller lj.' },
    ng:   { name: 'ng-ljud',          tip: 'ng-ljudet stavas ng – men n före k (bänk) och g före n (regn, lugn).' },
    dbl:  { name: 'dubbelteckning',   tip: 'Efter en kort vokal kommer ofta dubbel konsonant: katt, simma, tillbaka.' },
    ck:   { name: 'ck',               tip: 'Efter kort vokal skriver man ck i stället för kk: jacka, docka, mycket.' },
    x:    { name: 'x-ljud',           tip: 'Ljudet "ks" stavas oftast med x: sax, läxa, exakt.' },
    lan:  { name: 'lånord',           tip: 'Lånord från andra språk behåller ofta sin ursprungliga stavning.' },
    tyst: { name: 'tysta bokstäver',  tip: 'Här finns en bokstav som inte hörs när man säger ordet.' },
    sam:  { name: 'sammansatta ord',  tip: 'Sammansatta ord skrivs ihop, och båda delarna behåller sin stavning.' },
    'å':  { name: 'o eller å',        tip: 'å-ljudet stavas ibland med o: sova, kompis, orm.' },
    'ä':  { name: 'e eller ä',        tip: 'ä-ljudet stavas ibland med e, och ibland med ä – titta på ordet!' },
    c:    { name: 'c-ord',            tip: 'c låter som s i ord som cykel och citron – och som k i andra ord.' },
  };

  // ---------- Orddata ----------
  const WORDS = [];
  const BY_LEVEL = {};
  const BY_WORD = {};
  for (let lvl = 1; lvl <= 10; lvl++) {
    BY_LEVEL[lvl] = [];
    const raw = (window.WORD_LEVELS || {})[lvl] || '';
    raw.split('\n').forEach(line => {
      line = line.trim();
      if (!line) return;
      const [w, s, d1, d2, r] = line.split('|');
      const word = { w, s, d: [d1, d2], r, lvl, hl: highlight(w, [d1, d2], r) };
      WORDS.push(word);
      BY_LEVEL[lvl].push(word);
      BY_WORD[w] = word;
    });
  }

  // Den "svåra delen" = där den vanligaste felstavningen skiljer sig från rätt ord,
  // utökad till hela ljudet (t.ex. "lj" i ljus, "ll" i kväll).
  function isCons(ch) {
    return !!ch && !'aeiouyåäöéü'.includes(ch.toLowerCase()) && /\p{L}/u.test(ch);
  }
  function diffSpan(word, d) {
    let p = 0;
    while (p < word.length && p < d.length && word[p] === d[p]) p++;
    let s = 0;
    while (s < word.length - p && s < d.length - p &&
           word[word.length - 1 - s] === d[d.length - 1 - s]) s++;
    let a = p, b = word.length - s;
    if (b <= a) { a = Math.max(0, p - 1); b = a + 1; } // bokstav saknas i rätt ord
    return [a, b];
  }
  function highlight(word, wrongs, rule) {
    for (const d of wrongs) {
      let [a, b] = diffSpan(word, d);
      if (b - a === 1) {
        if (rule === 'dbl' || rule === 'ck') {
          const same = ch => ch === word[a] || (rule === 'ck' && (ch === 'c' || ch === 'k'));
          while (a > 0 && same(word[a - 1])) a--;
          while (b < word.length && same(word[b])) b++;
        } else if (['sj', 'tj', 'j', 'ng', 'x', 'c'].includes(rule) && isCons(word[a])) {
          while (a > 0 && b - a < 3 && isCons(word[a - 1])) a--;
          while (b < word.length && b - a < 3 && isCons(word[b])) b++;
        }
      }
      if (b - a < word.length) return [a, b];
    }
    return null; // hela ordet skiljer sig – markera inget
  }

  // ---------- Sparat läge ----------
  function freshState() {
    return {
      v: 1,
      level: START_LEVEL, // ordsvårighet 1–10, hålls inom aktiv nivås spann
      world: 1,          // aktiv nivå (1–4), se window.WORLDS
      round: 0,          // antal spelade omgångar
      highStreak: 0,     // omgångar i rad med ≥9 rätt
      words: {},         // ord -> { a: försök, x: fel, due, step, rep, m }
      rules: {},         // regel -> sträng med senaste svaren ("1" rätt / "0" fel)
      praised: {},       // regel -> omgång då beröm gavs
      animals: [],       // insamlade djur-id
      gold: [],          // djur-id i guldversion
      history: [],       // { t, lvl, score }
    };
  }
  // ---------- Nivåer (4 st, 10 djur var) ----------
  const WORLDS = window.WORLDS;
  const worldInfo = w => WORLDS[w - 1];
  const worldAnimals = w => window.ANIMALS.filter(a => a.world === w).map(a => a.id);
  const worldComplete = w => worldAnimals(w).every(id => state.animals.includes(id));
  const isUnlocked = w => w === 1 || (w <= WORLDS.length && worldComplete(w - 1));
  const firstIncomplete = () => { for (const W of WORLDS) if (!worldComplete(W.n)) return W.n; return WORLDS.length; };
  const clampLevel = (l, w) => Math.max(worldInfo(w).min, Math.min(worldInfo(w).max, l));

  // Gammal data (från före nivåerna) eller trasig nivå: välj första ej klara nivån.
  function normalize(s) {
    const hadWorld = typeof s.world === 'number';
    s = Object.assign(freshState(), s);
    state = s;
    if (!hadWorld || s.world < 1 || s.world > WORLDS.length || !isUnlocked(s.world)) s.world = firstIncomplete();
    s.level = clampLevel(s.level, s.world);
    return s;
  }

  let state = freshState();
  state = load();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && s.v === 1) return normalize(s);
    } catch (e) { /* trasig data – börja om */ }
    return freshState();
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ---------- Hjälpfunktioner ----------
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const ws = w => state.words[w] || (state.words[w] = { a: 0, x: 0, due: null, step: 0, rep: 0, m: false });

  // ---------- Bygg en omgång ----------
  function buildRound() {
    const chosen = [];
    const taken = new Set();
    const add = word => { if (word && !taken.has(word.w)) { taken.add(word.w); chosen.push(word); } };

    // 1. Felord som ska repeteras (äldst först)
    const due = Object.entries(state.words)
      .filter(([w, s]) => s.due !== null && s.due <= state.round && BY_WORD[w])
      .sort((a, b) => a[1].due - b[1].due)
      .slice(0, MAX_REVIEW_PER_ROUND)
      .map(([w]) => BY_WORD[w]);
    due.forEach(add);

    // 2. Ibland ett lite lättare ord som självförtroende-boost
    if (state.level > 1 && Math.random() < 0.4) {
      add(pickFrom(BY_LEVEL[state.level - 1], taken));
    }

    // 3. Fyll på med ord från aktuell nivå: osedda först, sedan ej bemästrade, sedan vilka som helst
    while (chosen.length < ROUND_SIZE) {
      const w = pickFrom(BY_LEVEL[state.level], taken);
      if (!w) break;
      add(w);
    }
    // Säkerhetsnät om nivån skulle ta slut
    while (chosen.length < ROUND_SIZE) {
      const w = pickFrom(WORDS, taken);
      if (!w) break;
      add(w);
    }

    return shuffle(chosen).map(word => ({
      word,
      options: shuffle([word.w, word.d[0], word.d[1]]),
      review: due.includes(word),
    }));
  }

  function pickFrom(list, taken) {
    const avail = list.filter(w => !taken.has(w.w));
    const unseen = avail.filter(w => !state.words[w.w]);
    const notMastered = avail.filter(w => state.words[w.w] && !state.words[w.w].m && state.words[w.w].due === null);
    const pool = unseen.length ? unseen : notMastered.length ? notMastered : avail;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  // ---------- Registrera svar ----------
  function answer(q, chosenText) {
    const ok = chosenText === q.word.w;
    const s = ws(q.word.w);
    s.a++;
    if (!ok) {
      s.x++;
      s.step = 0;
      s.rep = 0;
      s.m = false;
      s.due = state.round + 1; // kommer tillbaka nästa omgång
    } else if (s.due !== null) {
      s.rep++;
      s.step++;
      if (s.rep >= 2) { s.due = null; s.m = true; }
      else s.due = state.round + 1 + REVIEW_INTERVALS[Math.min(s.step, REVIEW_INTERVALS.length - 1)];
    } else {
      s.m = true;
    }
    const r = (state.rules[q.word.r] || '') + (ok ? '1' : '0');
    state.rules[q.word.r] = r.slice(-RULE_WINDOW);
    save();
    return ok;
  }

  // ---------- Avsluta omgång ----------
  function finishRound(questions, results) {
    const score = results.filter(Boolean).length;
    const wrong = questions.length - score;
    const out = { score, total: questions.length, levelChange: 0, animal: null, gold: false, rulePraise: null,
                  world: state.world, worldComplete: null, nextWorld: null };
    const W = worldInfo(state.world);

    state.round++;
    state.history.push({ t: Date.now(), lvl: state.level, world: state.world, score });
    if (state.history.length > 500) state.history.shift();

    // Nivåanpassning
    // Nivåanpassning inom nivåns spann
    if (wrong >= 4 && state.level > W.min) {
      state.level--;
      state.highStreak = 0;
      out.levelChange = -1;
    } else if (score >= 9) {
      state.highStreak++;
      if (state.highStreak >= 2 && state.level < W.max) {
        state.level++;
        state.highStreak = 0;
        out.levelChange = 1;
      }
    } else {
      state.highStreak = 0;
    }

    // Belöning för alla rätt: ett nytt djur från aktiv nivå, eller guld om nivån redan är klar
    if (score === questions.length) {
      const all = worldAnimals(state.world);
      const missing = all.filter(id => !state.animals.includes(id));
      if (missing.length) {
        out.animal = missing[Math.floor(Math.random() * missing.length)];
        state.animals.push(out.animal);
        if (missing.length === 1) {
          out.worldComplete = state.world;
          const next = WORLDS.find(x => !worldComplete(x.n));
          if (next) {
            out.nextWorld = next.n;
            state.world = next.n;
            state.level = next.start;
            state.highStreak = 0;
          }
        }
      } else {
        const notGold = all.filter(id => !state.gold.includes(id));
        if (notGold.length) {
          out.animal = notGold[Math.floor(Math.random() * notGold.length)];
          out.gold = true;
          state.gold.push(out.animal);
        } else {
          out.animal = all[Math.floor(Math.random() * all.length)];
          out.gold = true;
        }
      }
    }

    // Beröm för en regel hon blivit bra på
    const practiced = [...new Set(questions.map(q => q.word.r))];
    for (const r of shuffle(practiced)) {
      const hist = state.rules[r] || '';
      if (hist.length < 10) continue;
      const acc = hist.split('').filter(c => c === '1').length / hist.length;
      const last = state.praised[r];
      if (acc >= 0.8 && (last === undefined || state.round - last >= 6)) {
        state.praised[r] = state.round;
        out.rulePraise = RULES[r].name;
        break;
      }
    }

    save();
    return out;
  }

  // ---------- Statistik för föräldravyn ----------
  function stats() {
    const hardest = Object.entries(state.words)
      .filter(([, s]) => s.x > 0)
      .sort((a, b) => (b[1].x - a[1].x) || (b[1].x / b[1].a - a[1].x / a[1].a))
      .slice(0, 20)
      .map(([w, s]) => ({ w, wrong: s.x, tries: s.a, review: s.due !== null }));
    const rules = Object.keys(RULES).map(r => {
      const h = state.rules[r] || '';
      return { r, name: RULES[r].name, n: h.length, acc: h.length ? h.split('').filter(c => c === '1').length / h.length : null };
    });
    const mastered = Object.values(state.words).filter(s => s.m).length;
    const inReview = Object.values(state.words).filter(s => s.due !== null).length;
    const recent = state.history.slice(-10);
    const worlds = WORLDS.map(W => ({ n: W.n, name: W.name, min: W.min, max: W.max,
      have: worldAnimals(W.n).filter(id => state.animals.includes(id)).length,
      total: worldAnimals(W.n).length, complete: worldComplete(W.n), unlocked: isUnlocked(W.n) }));
    return { level: state.level, world: state.world, worlds, rounds: state.round, hardest, rules, mastered, inReview, recent,
             animals: state.animals.length, gold: state.gold.length };
  }

  window.Engine = {
    RULES, WORDS, ROUND_SIZE, WORLDS,
    worldAnimals, worldComplete, isUnlocked,
    get state() { return state; },
    buildRound, answer, finishRound, stats,
    setLevel(l) { state.level = clampLevel(l, state.world); state.highStreak = 0; save(); },
    setWorld(w) {
      if (!isUnlocked(w)) return false;
      state.world = w; state.level = worldInfo(w).start; state.highStreak = 0; save();
      return true;
    },
    exportData() { return JSON.stringify(state); },
    importData(json) {
      const s = JSON.parse(json);
      if (!s || s.v !== 1) throw new Error('Ogiltig fil');
      normalize(s);
      save();
    },
    reset() { state = freshState(); save(); },
  };
})();
