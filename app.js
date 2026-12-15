// Gränssnitt och spelflöde.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const PRAISE = ['Snyggt!', 'Rätt!', 'Toppen!', 'Klockrent!', 'Grymt!', 'Helt rätt!', 'Yes! 🎉', 'Kanon!', 'Superbra!'];
  const WRONG_INTRO = ['Nästan! Så här stavas det:', 'Klurigt ord! Så här stavas det:', 'Bra försök! Rätt stavning är:', 'Det här är ett knepigt ord:'];

  // Omgången: 'choice' = tre alternativ. (Förberett för 'type' = skriv själv i en senare version.)
  let round = null; // { mode, questions, results, i }

  // ---------- Vyer ----------
  function show(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    window.scrollTo(0, 0);
    if (name === 'start') renderStart();
    if (name === 'collection') renderCollection();
    if (name === 'parent') renderParent();
  }
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

  // ---------- Start ----------
  function renderStart() {
    const st = Engine.state;
    const owned = st.animals;
    const id = owned.length ? owned[owned.length - 1] : 'regnbagsuggla';
    $('hero').innerHTML = animalSvg(id);
    $('hero').classList.toggle('gold', st.gold.includes(id));
    $('hero-name').textContent = owned.length ? ANIMALS.find(a => a.id === id).name : 'Vem hittar du först?';
    $('hero').style.filter = owned.length ? '' : 'brightness(0) opacity(.15)';
    $('collection-count').textContent = `(${owned.length}/${ANIMALS.length})`;
    const W = Engine.WORLDS[st.world - 1];
    const ids = Engine.worldAnimals(W.n);
    const have = ids.filter(x => owned.includes(x)).length;
    const allDone = Engine.WORLDS.every(x => Engine.worldComplete(x.n));
    $('world-badge').innerHTML = `<b>Nivå ${W.n} · ${esc(W.name)}</b>
      <div class="paws">${ids.map(x => `<i class="${owned.includes(x) ? 'on' : ''}"></i>`).join('')}</div>
      <span>${allDone ? 'Alla nivåer klara! Samla guld-djur ✨' : have === ids.length ? 'Nivån är klar! Samla guld-djur ✨' : `${have}/${ids.length} djur`}</span>`;
    const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
    $('install-tip').hidden = standalone || !/iphone|ipad/i.test(navigator.userAgent);
  }

  // ---------- Quiz ----------
  function startRound() {
    Speech.unlock();
    round = { mode: 'choice', questions: Engine.buildRound(), results: [], i: 0 };
    $('dots').innerHTML = round.questions.map(() => '<span class="dot"></span>').join('');
    show('quiz');
    showQuestion();
  }

  function showQuestion() {
    const q = round.questions[round.i];
    $('dots').querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('current', i === round.i));
    $('sentence').innerHTML = esc(q.word.s).replace('___', '<span class="blank" id="blank">____</span>');
    $('feedback').hidden = true;
    const opts = $('options');
    opts.classList.remove('locked');
    opts.hidden = false;
    opts.innerHTML = '';
    q.options.forEach(text => {
      const b = document.createElement('button');
      b.className = 'option';
      b.textContent = text;
      b.addEventListener('click', () => choose(b, text));
      opts.appendChild(b);
    });
    speakWord();
  }

  function speakWord() {
    const q = round && round.questions[round.i];
    if (!q) return;
    Speech.speak(q.word.w);
    const b = $('btn-speak');
    b.classList.remove('playing'); void b.offsetWidth; b.classList.add('playing');
  }

  function choose(btn, text) {
    const q = round.questions[round.i];
    const ok = Engine.answer(q, text);
    round.results.push(ok);
    $('options').classList.add('locked');
    const dot = $('dots').children[round.i];
    dot.classList.add(ok ? 'ok' : 'miss');
    const blank = $('blank');
    blank.textContent = q.word.w;
    blank.classList.add('filled');

    if (ok) {
      btn.classList.add('correct');
      toast(pick(PRAISE));
      setTimeout(next, 1100);
    } else {
      btn.classList.add('chosen-wrong');
      [...$('options').children].forEach(b => { if (b.textContent === q.word.w) b.classList.add('reveal'); });
      $('fb-title').textContent = pick(WRONG_INTRO);
      $('fb-word').innerHTML = markWord(q.word);
      $('fb-tip').textContent = '💡 ' + Engine.RULES[q.word.r].tip;
      $('feedback').hidden = false;
      $('options').hidden = true;
      setTimeout(() => Speech.speak(q.word.w), 250);
    }
  }

  function markWord(word) {
    if (!word.hl) return esc(word.w);
    const [a, b] = word.hl;
    return esc(word.w.slice(0, a)) + '<mark>' + esc(word.w.slice(a, b)) + '</mark>' + esc(word.w.slice(b));
  }

  function toast(text) {
    const t = $('toast');
    t.hidden = true; void t.offsetWidth;
    t.textContent = text;
    t.hidden = false;
  }

  function next() {
    $('toast').hidden = true;
    round.i++;
    if (round.i >= round.questions.length) finish();
    else showQuestion();
  }

  // ---------- Resultat ----------
  function finish() {
    const res = Engine.finishRound(round.questions, round.results);
    const n = res.score, tot = res.total;
    let msg;
    if (n === tot) msg = `Perfekt! Alla ${tot} rätt! 🎉`;
    else if (n >= 8) msg = `Bra jobbat, du klarade ${n} av ${tot}! 💪`;
    else if (n >= 6) msg = `Fint kämpat! Du klarade ${n} av ${tot}. 😊`;
    else msg = `Bra att du övar! Du klarade ${n} av ${tot}. De kluriga orden kommer tillbaka, så lär du dig dem lite i taget. 🌱`;
    $('score').textContent = `${n} / ${tot}`;
    $('result-msg').textContent = msg;

    const extras = [];
    if (res.rulePraise) extras.push(`🌟 Du har blivit grym på ${res.rulePraise}!`);
    if (res.levelChange > 0) extras.push('🚀 Du är redo för lite svårare ord!');
    if (res.levelChange < 0) extras.push('🌤️ Nu kör vi några uppvärmningsrundor!');
    const W = Engine.WORLDS[res.world - 1];
    const left = Engine.worldAnimals(res.world).filter(x => !Engine.state.animals.includes(x)).length;
    if (n === tot - 1 && left > 0) extras.push('Bara ett ord från ett nytt djur – nästa gång kanske! 🐾');
    else if (res.animal && !res.gold && left > 0) extras.push(left === 1 ? `Bara 1 djur kvar på ${W.name}! 🐾` : `Bara ${left} djur kvar på ${W.name}! 🐾`);
    else if (res.levelChange === 0 && n >= 9 && Engine.state.highStreak === 1 && Engine.state.level < W.max) {
      extras.push('En till riktigt bra omgång, så låser du upp nya ord! ⭐');
    }
    $('extra-msgs').innerHTML = extras.map(t => `<li>${esc(t)}</li>`).join('');

    const wd = $('world-done');
    if (res.worldComplete) {
      const N = res.nextWorld && Engine.WORLDS[res.nextWorld - 1];
      wd.innerHTML = `<p class="trophy">🏆</p><p><b>Du har klarat Nivå ${W.n} – ${esc(W.name)}!</b></p>` +
        (N ? `<p>Nivå ${N.n} – ${esc(N.name)} är upplåst! 🔓</p>`
           : '<p>Du har klarat alla nivåer! Spela vidare för att göra djuren till guld ✨</p>');
      wd.hidden = false;
    } else {
      wd.hidden = true;
    }

    const reward = $('reward');
    if (res.animal) {
      const a = ANIMALS.find(x => x.id === res.animal);
      $('reward-title').textContent = res.gold ? 'Ditt djur blev guld! ✨' : 'Du hittade ett nytt djur!';
      $('reward-animal').innerHTML = animalSvg(a.id);
      $('reward-animal').classList.toggle('gold', res.gold);
      $('reward-name').textContent = a.name;
      reward.hidden = false;
      confetti();
    } else {
      reward.hidden = true;
    }
    round = null;
    show('result');
  }

  function confetti() {
    const box = $('confetti');
    const colors = ['#FF5FA2', '#7C4DFF', '#FFD23F', '#22B573', '#5CC8FF', '#FF9F43'];
    let html = '';
    for (let i = 0; i < 80; i++) {
      html += `<i style="left:${Math.random() * 100}%;background:${pick(colors)};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s;transform:rotate(${Math.random() * 360}deg)"></i>`;
    }
    box.innerHTML = html;
    setTimeout(() => { box.innerHTML = ''; }, 5000);
  }

  // ---------- Samling ----------
  function renderCollection() {
    const st = Engine.state;
    $('collection-count2').textContent = `${st.animals.length}/${ANIMALS.length}`;
    $('worlds').innerHTML = Engine.WORLDS.map(W => {
      const list = ANIMALS.filter(a => a.world === W.n);
      const have = list.filter(a => st.animals.includes(a.id)).length;
      const open = Engine.isUnlocked(W.n), done = Engine.worldComplete(W.n), active = st.world === W.n;
      const tag = active ? '<span class="tag now">▶ Spelar nu</span>'
        : done ? '<span class="tag done">✅ Klar</span>'
        : !open ? `<span class="tag">🔒 Klara nivå ${W.n - 1} först</span>` : '';
      const tiles = list.map(a => {
        const has = st.animals.includes(a.id);
        const gold = st.gold.includes(a.id);
        return `<div class="tile ${has ? '' : 'locked'} ${gold ? 'gold' : ''}">${animalSvg(a.id)}<p>${has ? esc(a.name) + (gold ? ' ✨' : '') : '???'}</p></div>`;
      }).join('');
      const play = open && !active ? `<button class="btn small" data-world="${W.n}">${done ? 'Spela igen' : 'Spela den här nivån'}</button>` : '';
      return `<section class="world ${open ? '' : 'closed'} ${done ? 'complete' : ''}">
        <div class="world-head"><h3>Nivå ${W.n} · ${esc(W.name)}</h3><span class="count">${have}/${list.length}</span></div>
        ${tag}<div class="grid">${tiles}</div>${play}</section>`;
    }).join('');
    $('worlds').querySelectorAll('[data-world]').forEach(b => b.addEventListener('click', () => {
      if (Engine.setWorld(+b.dataset.world)) show('start');
    }));
  }

  // ---------- Föräldraspärr ----------
  let gateAnswer = 0;
  function openGate() {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    gateAnswer = a * b;
    $('gate-q').textContent = `${a} × ${b}`;
    $('gate-input').value = '';
    $('gate').hidden = false;
    setTimeout(() => $('gate-input').focus(), 50);
  }
  function checkGate() {
    if (parseInt($('gate-input').value, 10) === gateAnswer) {
      $('gate').hidden = true;
      show('parent');
    } else {
      $('gate-input').value = '';
      $('gate-input').placeholder = 'Försök igen';
    }
  }
  $('gate-ok').addEventListener('click', checkGate);
  $('gate-input').addEventListener('keydown', e => { if (e.key === 'Enter') checkGate(); });
  $('gate-cancel').addEventListener('click', () => { $('gate').hidden = true; });

  // ---------- Föräldravy ----------
  function renderParent() {
    const s = Engine.stats();
    const pct = v => v === null ? '–' : Math.round(v * 100) + ' %';
    const recent = s.recent.length ? s.recent.map(h => `${h.score}`).join(' · ') : 'Inga omgångar än';
    const hard = s.hardest.length
      ? s.hardest.map(h => `<tr><td>${esc(h.w)}${h.review ? ' 🔁' : ''}</td><td>${h.wrong} fel av ${h.tries}</td></tr>`).join('')
      : '<tr><td class="muted">Inga felsvar än.</td><td></td></tr>';
    const rules = s.rules.filter(r => r.n > 0).sort((a, b) => a.acc - b.acc)
      .map(r => `<tr><td>${esc(r.name)}</td><td><div class="bar"><i style="width:${Math.round(r.acc * 100)}%"></i></div></td><td>${pct(r.acc)}</td></tr>`).join('')
      || '<tr><td class="muted">Ingen data än.</td></tr>';
    const CW = s.worlds[s.world - 1];
    let lv = '';
    for (let i = CW.min; i <= CW.max; i++) lv += `<button data-level="${i}" class="${i === s.level ? 'on' : ''}">${i}</button>`;
    const worldRows = s.worlds.map(w => `<tr><td>Nivå ${w.n} · ${esc(w.name)}</td><td>${w.have}/${w.total}</td><td>${w.complete ? '✅' : w.unlocked ? (w.n === s.world ? '▶' : '') : '🔒'}</td></tr>`).join('');

    $('parent-body').innerHTML = `
      <div class="panel">
        <div class="kpis">
          <div class="kpi"><b>${s.world}</b><span>nivå (${esc(CW.name)})</span></div>
          <div class="kpi"><b>${s.level}</b><span>ordsvårighet (1–10)</span></div>
          <div class="kpi"><b>${s.rounds}</b><span>spelade omgångar</span></div>
          <div class="kpi"><b>${s.mastered}</b><span>ord som sitter</span></div>
          <div class="kpi"><b>${s.inReview}</b><span>ord att repetera</span></div>
          <div class="kpi"><b>${s.animals}/${ANIMALS.length}</b><span>djur insamlade</span></div>
          <div class="kpi"><b>${s.gold}</b><span>guld-djur</span></div>
        </div>
        <p class="muted">Senaste omgångarna (rätt av 10): ${recent}</p>
      </div>
      <div class="panel">
        <h3>Nivåer</h3>
        <table class="table">${worldRows}</table>
        <p class="muted">En nivå är klar när alla tio djur är samlade. Då låses nästa nivå upp. Klara nivåer kan spelas igen via samlingen och ger då guld-djur.</p>
      </div>
      <div class="panel">
        <h3>Svåraste orden</h3>
        <table class="table">${hard}</table>
        <p class="muted">🔁 = kommer tillbaka i kommande omgångar.</p>
      </div>
      <div class="panel">
        <h3>Träffsäkerhet per stavningsregel</h3>
        <p class="muted">Baserat på de 20 senaste försöken per regel.</p>
        <table class="table">${rules}</table>
      </div>
      <div class="panel">
        <h3>Ordsvårighet på nivå ${CW.n}</h3>
        <div class="level-row" id="level-row">${lv}</div>
        <p class="muted">Svårigheten anpassas annars automatiskt inom nivåns spann (${CW.min}–${CW.max}): ner vid 4+ fel, upp efter två omgångar i rad med 9–10 rätt.</p>
      </div>
      <div class="panel">
        <h3>Säkerhetskopia</h3>
        <p class="muted">iPhone kan ibland rensa sparad data. Kopiera koden och spara den (t.ex. i Anteckningar). Klistra in den här för att återställa.</p>
        <textarea id="backup"></textarea>
        <div class="row">
          <button class="btn" id="btn-export">Visa &amp; kopiera kod</button>
          <button class="btn" id="btn-import">Återställ från kod</button>
        </div>
      </div>
      <div class="panel">
        <h3>Börja om</h3>
        <div class="row"><button class="btn danger" id="btn-reset">Nollställ all data</button></div>
      </div>`;

    $('level-row').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      Engine.setLevel(+b.dataset.level);
      renderParent();
    }));
    $('btn-export').addEventListener('click', async () => {
      const data = Engine.exportData();
      $('backup').value = data;
      try { await navigator.clipboard.writeText(data); $('btn-export').textContent = 'Kopierad! ✔'; }
      catch (e) { $('backup').select(); }
    });
    $('btn-import').addEventListener('click', () => {
      try {
        Engine.importData($('backup').value.trim());
        alert('Datan är återställd!');
        renderParent();
      } catch (e) { alert('Koden kunde inte läsas. Kontrollera att hela koden är inklistrad.'); }
    });
    $('btn-reset').addEventListener('click', () => {
      if (confirm('Vill du verkligen nollställa all data? Samlade djur och statistik försvinner.')) {
        Engine.reset();
        renderParent();
      }
    });
  }

  // ---------- Knappar ----------
  $('btn-play').addEventListener('click', startRound);
  $('btn-again').addEventListener('click', startRound);
  $('btn-collection').addEventListener('click', () => show('collection'));
  $('btn-result-collection').addEventListener('click', () => show('collection'));
  $('btn-home').addEventListener('click', () => show('start'));
  $('btn-speak').addEventListener('click', speakWord);
  $('btn-next').addEventListener('click', next);
  $('btn-parent').addEventListener('click', openGate);
  $('btn-quit').addEventListener('click', () => {
    if (confirm('Vill du avsluta omgången?')) { round = null; show('start'); }
  });

  // ---------- Service worker (offline) ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  show('start');
})();
