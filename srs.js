/* ============================================================
   TENSE LAB — інтервальне повторення (система Лейтнера)
   Навичка = комбінація «час × форма» (27 навичок).
   ============================================================ */

const STORAGE_KEY = 'tenselab_v1';

/* Інтервали в днях для рівнів 0..5. Рівень 5 = «на автоматі». */
const INTERVALS = [0, 1, 3, 7, 14, 30];
const MAX_LEVEL = INTERVALS.length - 1;

function todayKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* зіпсовані дані — починаємо заново */ }
  return { version: 1, skills: {}, days: {}, created: Date.now() };
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getSkill(state, key) {
  if (!state.skills[key]) {
    state.skills[key] = { lvl: 0, due: 0, seen: false, right: 0, wrong: 0 };
  }
  return state.skills[key];
}

function recordAnswer(state, key, correct) {
  const sk = getSkill(state, key);
  sk.seen = true;
  if (correct) {
    sk.right++;
    sk.lvl = Math.min(MAX_LEVEL, sk.lvl + 1);
  } else {
    sk.wrong++;
    sk.lvl = Math.max(0, sk.lvl - 2);
  }
  sk.due = Date.now() + INTERVALS[sk.lvl] * 24 * 60 * 60 * 1000;

  const day = todayKey();
  if (!state.days[day]) state.days[day] = { done: 0, right: 0 };
  state.days[day].done++;
  if (correct) state.days[day].right++;

  saveState(state);
}

/* Які навички «дозріли» до повторення */
function dueSkills(state) {
  const now = Date.now();
  return SKILL_ORDER.filter(key => {
    const sk = state.skills[key];
    return sk && sk.seen && sk.due <= now && sk.lvl < MAX_LEVEL;
  }).sort((a, b) => state.skills[a].due - state.skills[b].due);
}

/* Наступна ще не бачена навичка (у педагогічному порядку) */
function nextUnseen(state) {
  return SKILL_ORDER.find(key => !state.skills[key] || !state.skills[key].seen) || null;
}

/* Найслабші вже бачені навички — для практики, коли все повторено */
function weakestSkills(state, n = 5) {
  const seen = SKILL_ORDER.filter(key => state.skills[key] && state.skills[key].seen);
  return seen.sort((a, b) => {
    const A = state.skills[a], B = state.skills[b];
    return (A.lvl - B.lvl) || (A.due - B.due);
  }).slice(0, n);
}

/* Вибір наступної навички для тренування.
   retries — черга навичок після помилки: {key, after} (after = лічильник
   виконаних завдань, після якого навичку треба показати знову). */
function pickNextSkill(state, retries, tasksDone, targetKey = null) {
  if (targetKey) return targetKey; // цільове тренування з теплокарти

  const readyRetry = retries.find(r => r.after <= tasksDone);
  if (readyRetry) {
    retries.splice(retries.indexOf(readyRetry), 1);
    return readyRetry.key;
  }

  const due = dueSkills(state);
  if (due.length) return due[0];

  const unseen = nextUnseen(state);
  if (unseen) return unseen;

  const weak = weakestSkills(state);
  if (weak.length) return weak[Math.floor(Math.random() * weak.length)];

  return SKILL_ORDER[Math.floor(Math.random() * SKILL_ORDER.length)];
}

/* Статистика для головного екрана */
function computeStats(state) {
  const day = state.days[todayKey()] || { done: 0, right: 0 };
  let totalDone = 0, totalRight = 0;
  for (const k in state.days) { totalDone += state.days[k].done; totalRight += state.days[k].right; }

  // стрік: поспіль днів із done > 0, рахуючи від сьогодні (або вчора, якщо сьогодні ще не тренувався)
  let streak = 0;
  const d = new Date();
  if (!state.days[todayKey(d)] || state.days[todayKey(d)].done === 0) d.setDate(d.getDate() - 1);
  while (state.days[todayKey(d)] && state.days[todayKey(d)].done > 0) {
    streak++;
    d.setDate(d.getDate() - 1);
  }

  const mastered = SKILL_ORDER.filter(k => state.skills[k] && state.skills[k].lvl >= MAX_LEVEL).length;
  const due = dueSkills(state).length;

  return { today: day, totalDone, totalRight, streak, mastered, due };
}
