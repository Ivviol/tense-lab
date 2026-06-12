/* ============================================================
   TENSE LAB — інтерфейс: екрани, вправи, фідбек
   ============================================================ */

const state = loadState();

const ui = {
  tab: 'home',          // home | train | reference
  task: null,
  mode: 'type',         // type | tiles
  answered: false,
  tiles: [],            // плитки в банку: {text, used}
  picked: [],           // індекси вибраних плиток
  retries: [],
  tasksDone: 0,         // лічильник завдань цієї сесії
  sessionDone: 0,
  sessionRight: 0,
  targetKey: null,      // цільове тренування однієї навички
  targetLeft: 0,
};

const $ = sel => document.querySelector(sel);
const app = () => $('#app');

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ============ НАВІГАЦІЯ ============ */
function setTab(tab) {
  ui.tab = tab;
  if (tab === 'train' && !ui.task) nextTask();
  render();
}

function render() {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === ui.tab);
  });
  if (ui.tab === 'home') renderHome();
  else if (ui.tab === 'train') renderTrain();
  else renderReference();
}

/* ============ ГОЛОВНА / ПРОГРЕС ============ */
function renderHome() {
  const stats = computeStats(state);
  const pct = Math.min(100, Math.round(stats.today.done / DAILY_GOAL * 100));

  let heat = '';
  for (const tense of TENSES) {
    const cells = FORM_ORDER.map(form => {
      const key = tense.id + ':' + form;
      const sk = state.skills[key];
      const lvl = sk && sk.seen ? sk.lvl : -1;
      const cls = lvl < 0 ? 'lvl-none' : 'lvl-' + lvl;
      const title = `${tense.en} · ${FORMS[form].ua} — ${lvl < 0 ? 'ще не тренувалось' : 'рівень ' + lvl + ' з 5'}`;
      return `<button class="heat-cell ${cls} fam-${tense.family}" data-skill="${key}" title="${esc(title)}">${FORMS[form].sign}</button>`;
    }).join('');
    heat += `
      <div class="heat-row">
        <div class="heat-label">
          <span class="heat-tense">${esc(tense.en)}</span>
          <span class="heat-tense-ua">${esc(tense.ua)}</span>
        </div>
        <div class="heat-cells">${cells}</div>
      </div>`;
  }

  app().innerHTML = `
    <section class="home anim-in">
      <div class="hero">
        <h1 class="hero-title">Доведи часи<br>до <em>автоматизму</em></h1>
        <p class="hero-sub">9 часів × 3 форми. Трансформації речень з інтервальним повторенням: помилився — повернеться завтра, знаєш — через тиждень.</p>
        <button class="btn-primary btn-big" id="start-btn">
          ${stats.due > 0 ? `Почати тренування <span class="due-badge">${stats.due} до повторення</span>` : 'Почати тренування'}
        </button>
      </div>

      <div class="stat-strip">
        <div class="stat-card">
          <div class="stat-num">${stats.today.done}<span class="stat-dim">/${DAILY_GOAL}</span></div>
          <div class="stat-label">сьогодні</div>
          <div class="goal-bar"><div class="goal-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.streak}</div>
          <div class="stat-label">${streakWord(stats.streak)} поспіль</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.mastered}<span class="stat-dim">/27</span></div>
          <div class="stat-label">на автоматі</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.totalDone ? Math.round(stats.totalRight / stats.totalDone * 100) + '%' : '—'}</div>
          <div class="stat-label">точність</div>
        </div>
      </div>

      <div class="heat-wrap">
        <div class="heat-head">
          <h2>Карта навичок</h2>
          <p class="heat-hint">Натисни на клітинку, щоб тренувати саме цю навичку</p>
        </div>
        <div class="heat-forms-head">
          <span></span>
          <div class="heat-form-signs"><span>+</span><span>–</span><span>?</span></div>
        </div>
        ${heat}
        <div class="heat-legend">
          <span class="legend-item"><i class="heat-demo lvl-none"></i> не тренувалось</span>
          <span class="legend-item"><i class="heat-demo lvl-1 fam-present"></i> вивчається</span>
          <span class="legend-item"><i class="heat-demo lvl-5 fam-present"></i> на автоматі</span>
        </div>
      </div>
    </section>`;

  $('#start-btn').onclick = () => { ui.targetKey = null; ui.task = null; setTab('train'); };
  document.querySelectorAll('.heat-cell').forEach(cell => {
    cell.onclick = () => {
      ui.targetKey = cell.dataset.skill;
      ui.targetLeft = 5;
      ui.task = null;
      setTab('train');
    };
  });
}

function streakWord(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дні';
  return 'днів';
}

/* ============ ТРЕНУВАННЯ ============ */
function nextTask() {
  if (ui.targetKey && ui.targetLeft <= 0) ui.targetKey = null;

  const key = pickNextSkill(state, ui.retries, ui.tasksDone, ui.targetKey);
  const [tenseId, form] = key.split(':');
  ui.task = generateTask(tenseId, form);
  ui.task.skillKey = key;
  ui.answered = false;

  const sk = getSkill(state, key);
  ui.mode = sk.lvl < 2 ? 'tiles' : 'type';

  if (ui.mode === 'tiles') {
    const all = [...ui.task.targetChunks, ...ui.task.distractors]
      .map(text => ({ text, used: false }));
    // перемішування Фішера–Єйтса
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    ui.tiles = all;
    ui.picked = [];
  }
}

function renderTrain() {
  const t = ui.task;
  if (!t) { nextTask(); }
  const task = ui.task;
  const tense = task.tense;
  const newSkill = !state.skills[task.skillKey] || !state.skills[task.skillKey].seen;

  const sessionPct = Math.min(100, Math.round(ui.sessionDone / DAILY_GOAL * 100));

  let answerArea;
  if (ui.mode === 'tiles') {
    const pickedHtml = ui.picked.length
      ? ui.picked.map((idx, i) =>
          `<button class="tile tile-picked" data-pick="${i}">${esc(ui.tiles[idx].text)}</button>`).join('')
      : '<span class="picked-placeholder">Збирай речення з плиток ↓</span>';
    const bankHtml = ui.tiles.map((tile, idx) =>
      `<button class="tile ${tile.used ? 'tile-used' : ''}" data-tile="${idx}" ${tile.used ? 'disabled' : ''}>${esc(tile.text)}</button>`).join('');
    answerArea = `
      <div class="picked-zone" id="picked-zone">${pickedHtml}</div>
      <div class="tile-bank">${bankHtml}</div>`;
  } else {
    answerArea = `
      <input type="text" id="answer-input" class="answer-input" autocomplete="off"
        spellcheck="false" placeholder="Надрукуй речення англійською…">`;
  }

  app().innerHTML = `
    <section class="train anim-in">
      <div class="session-bar">
        <div class="session-fill" style="width:${sessionPct}%"></div>
      </div>

      <div class="task-card fam-border-${tense.family}" id="task-card">
        <div class="task-top">
          <span class="tense-chip fam-${tense.family}">${esc(tense.en)}</span>
          ${ui.targetKey ? '<span class="mode-chip">цільове тренування</span>' : ''}
          ${newSkill ? '<span class="mode-chip new-chip">нова навичка</span>' : ''}
          <span class="mode-chip dim-chip">${ui.mode === 'tiles' ? 'складання' : 'друкування'}</span>
        </div>

        <div class="transform-row">
          <span class="form-badge">${FORMS[task.sourceForm].sign}</span>
          <span class="arrow">→</span>
          <span class="form-badge target-badge">${FORMS[task.targetForm].sign}</span>
          <span class="transform-label">Перетвори ${esc(FORMS[task.targetForm].verb)}</span>
        </div>

        <p class="source-sentence">${esc(task.sourceText)}</p>

        ${answerArea}

        <div class="task-actions">
          <button class="btn-ghost" id="hint-btn">Підказка</button>
          <button class="btn-primary" id="check-btn">Перевірити <kbd>Enter</kbd></button>
        </div>

        <div class="hint-panel" id="hint-panel" hidden>
          <div class="hint-formula">${esc(tense.formulas[task.targetForm])}</div>
          <div class="hint-usage">${esc(tense.usage)}</div>
        </div>

        <div id="feedback"></div>
      </div>
    </section>`;

  if (ui.mode === 'type') {
    const inp = $('#answer-input');
    inp.focus();
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !ui.answered) submitAnswer();
    });
  } else {
    document.querySelectorAll('[data-tile]').forEach(b => {
      b.onclick = () => {
        const idx = +b.dataset.tile;
        if (ui.tiles[idx].used || ui.answered) return;
        ui.tiles[idx].used = true;
        ui.picked.push(idx);
        renderTrain();
      };
    });
    document.querySelectorAll('[data-pick]').forEach(b => {
      b.onclick = () => {
        if (ui.answered) return;
        const i = +b.dataset.pick;
        ui.tiles[ui.picked[i]].used = false;
        ui.picked.splice(i, 1);
        renderTrain();
      };
    });
  }

  $('#check-btn').onclick = () => { if (!ui.answered) submitAnswer(); };
  $('#hint-btn').onclick = () => { $('#hint-panel').hidden = !$('#hint-panel').hidden; };
}

function currentAnswer() {
  if (ui.mode === 'type') return $('#answer-input').value;
  return ui.picked.map(i => ui.tiles[i].text).join(' ');
}

function submitAnswer() {
  const task = ui.task;
  const answer = currentAnswer();
  if (!answer.trim()) return;

  const correct = checkAnswer(answer, task.targetChunks);
  ui.answered = true;
  ui.tasksDone++;
  ui.sessionDone++;
  if (correct) ui.sessionRight++;
  if (ui.targetKey) ui.targetLeft--;

  recordAnswer(state, task.skillKey, correct);
  if (!correct) ui.retries.push({ key: task.skillKey, after: ui.tasksDone + 2 });

  renderFeedback(correct, answer);
}

function renderFeedback(correct, answer) {
  const task = ui.task;
  const tense = task.tense;
  const card = $('#task-card');
  const fb = $('#feedback');

  if (ui.mode === 'type') $('#answer-input').disabled = true;
  $('#check-btn').style.display = 'none';
  $('#hint-btn').style.display = 'none';

  if (correct) {
    card.classList.add('flash-right');
    fb.innerHTML = `
      <div class="feedback right anim-in">
        <div class="fb-head">✓ Правильно!</div>
        <p class="fb-answer">${esc(task.targetText)}</p>
        <button class="btn-primary" id="next-btn">Далі <kbd>Enter</kbd></button>
      </div>`;
  } else {
    card.classList.add('shake');
    // можливо, користувач склав інший час або іншу форму
    const guess = classifyAnswer(answer, task.ctx);
    let diagnosis = '';
    if (guess && (guess.tenseId !== task.tenseId || guess.form !== task.targetForm)) {
      const gTense = TENSES.find(x => x.id === guess.tenseId);
      diagnosis = `
        <p class="fb-diagnosis">Ти склав <b>${esc(gTense.en)}</b> (${FORMS[guess.form].ua.toLowerCase()}),
        а потрібен <b>${esc(tense.en)}</b> — ${esc(tense.cue)}.</p>`;
    }
    fb.innerHTML = `
      <div class="feedback wrong anim-in">
        <div class="fb-head">✗ Не зовсім</div>
        ${diagnosis}
        <div class="fb-compare">
          <div class="fb-row"><span class="fb-tag">Твоя відповідь</span><span class="fb-user">${esc(answer)}</span></div>
          <div class="fb-row"><span class="fb-tag">Правильно</span><span class="fb-correct">${esc(task.targetText)}</span></div>
        </div>
        <div class="fb-formula">
          <b>${esc(tense.en)} (${FORMS[task.targetForm].sign})</b> &nbsp;${esc(tense.formulas[task.targetForm])}
        </div>
        <button class="btn-primary" id="next-btn">Далі <kbd>Enter</kbd></button>
      </div>`;
  }

  const nextBtn = $('#next-btn');
  nextBtn.focus();
  nextBtn.onclick = goNext;
}

function goNext() {
  nextTask();
  renderTrain();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && ui.tab === 'train' && ui.answered) {
    e.preventDefault();
    goNext();
  }
});

/* ============ ДОВІДНИК ============ */
function renderReference() {
  const cards = TENSES.map(tense => {
    // приклад: she + cook + dinner з маркером цього часу
    const subj = SUBJECTS.find(s => s.text === 'she');
    const verb = VERBS.find(v => v.base === 'cook');
    const marker = tense.markers[0];
    const examples = FORM_ORDER.map(form => {
      const chunks = buildChunks(subj, verb, 'dinner', marker, tense.id, form);
      return `<div class="ref-example">
        <span class="form-badge form-badge-sm">${FORMS[form].sign}</span>
        <span class="ref-sentence">${esc(displaySentence(chunks, form))}</span>
      </div>`;
    }).join('');
    const markerChips = tense.markers.map(m => `<span class="marker-chip">${esc(m)}</span>`).join('');
    const formulas = FORM_ORDER.map(f =>
      `<div class="ref-formula-row"><span class="form-badge form-badge-sm">${FORMS[f].sign}</span><code>${esc(tense.formulas[f])}</code></div>`
    ).join('');

    return `
      <article class="ref-card fam-border-${tense.family}">
        <div class="ref-head">
          <span class="tense-chip fam-${tense.family}">${esc(tense.en)}</span>
          <span class="ref-ua">${esc(tense.ua)}</span>
        </div>
        <p class="ref-usage">${esc(tense.usage)}</p>
        <div class="ref-formulas">${formulas}</div>
        <div class="ref-examples">${examples}</div>
        <div class="ref-markers">${markerChips}</div>
      </article>`;
  }).join('');

  app().innerHTML = `
    <section class="reference anim-in">
      <h1 class="page-title">Довідник часів</h1>
      <div class="ref-grid">${cards}</div>
    </section>`;
}

/* ============ СТАРТ ============ */
document.querySelectorAll('.nav-btn').forEach(b => {
  b.onclick = () => setTab(b.dataset.tab);
});
render();
