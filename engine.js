/* ============================================================
   TENSE LAB — двигун: генерація речень, перевірка відповідей
   ============================================================ */

/* ---------- допоміжні дієслова за особою ---------- */
function bePresent(person) { return person === '1sg' ? 'am' : person === '3sg' ? 'is' : 'are'; }
function bePast(person)    { return (person === '1sg' || person === '3sg') ? 'was' : 'were'; }
function havePresent(person) { return person === '3sg' ? 'has' : 'have'; }
function doPresent(person)   { return person === '3sg' ? 'does' : 'do'; }

const NEG_BE_PRESENT = { is: "isn't", are: "aren't" }; // am → окремий випадок "I am not"
const NEG_BE_PAST    = { was: "wasn't", were: "weren't" };

/* ---------- генерація: масив чанків (фраз-плиток) ----------
   Чанк — це одна «плитка» в режимі складання: підмет, допоміжне,
   дієслово, додаток і маркер — кожен окремо. */
function buildChunks(subj, verb, obj, marker, tenseId, form) {
  const p = subj.person;
  const S = subj.text;
  const tail = [obj, marker].filter(Boolean);

  switch (tenseId + ':' + form) {
    case 'present_simple:aff':   return [S, p === '3sg' ? verb.s : verb.base, ...tail];
    case 'present_simple:neg':   return [S, p === '3sg' ? "doesn't" : "don't", verb.base, ...tail];
    case 'present_simple:quest': return [doPresent(p), S, verb.base, ...tail];

    case 'past_simple:aff':   return [S, verb.past, ...tail];
    case 'past_simple:neg':   return [S, "didn't", verb.base, ...tail];
    case 'past_simple:quest': return ['did', S, verb.base, ...tail];

    case 'future_simple:aff':   return [S, 'will', verb.base, ...tail];
    case 'future_simple:neg':   return [S, "won't", verb.base, ...tail];
    case 'future_simple:quest': return ['will', S, verb.base, ...tail];

    case 'present_continuous:aff': return [S, bePresent(p), verb.ing, ...tail];
    case 'present_continuous:neg':
      return p === '1sg'
        ? [S, 'am', 'not', verb.ing, ...tail]
        : [S, NEG_BE_PRESENT[bePresent(p)], verb.ing, ...tail];
    case 'present_continuous:quest': return [bePresent(p), S, verb.ing, ...tail];

    case 'past_continuous:aff':   return [S, bePast(p), verb.ing, ...tail];
    case 'past_continuous:neg':   return [S, NEG_BE_PAST[bePast(p)], verb.ing, ...tail];
    case 'past_continuous:quest': return [bePast(p), S, verb.ing, ...tail];

    case 'future_continuous:aff':   return [S, 'will', 'be', verb.ing, ...tail];
    case 'future_continuous:neg':   return [S, "won't", 'be', verb.ing, ...tail];
    case 'future_continuous:quest': return ['will', S, 'be', verb.ing, ...tail];

    case 'present_perfect:aff':   return [S, havePresent(p), verb.p3, ...tail];
    case 'present_perfect:neg':   return [S, havePresent(p) === 'has' ? "hasn't" : "haven't", verb.p3, ...tail];
    case 'present_perfect:quest': return [havePresent(p), S, verb.p3, ...tail];

    case 'past_perfect:aff':   return [S, 'had', verb.p3, ...tail];
    case 'past_perfect:neg':   return [S, "hadn't", verb.p3, ...tail];
    case 'past_perfect:quest': return ['had', S, verb.p3, ...tail];

    case 'future_perfect:aff':   return [S, 'will', 'have', verb.p3, ...tail];
    case 'future_perfect:neg':   return [S, "won't", 'have', verb.p3, ...tail];
    case 'future_perfect:quest': return ['will', S, 'have', verb.p3, ...tail];
  }
  throw new Error('Unknown tense/form: ' + tenseId + ':' + form);
}

/* ---------- текстове подання ---------- */
function displaySentence(chunks, form) {
  let text = chunks.join(' ');
  text = text.charAt(0).toUpperCase() + text.slice(1);
  return text + (form === 'quest' ? '?' : '.');
}

/* Розгортання скорочень → канонічна форма для порівняння */
const EXPANSIONS = [
  ["won't", 'will not'],
  ["don't", 'do not'], ["doesn't", 'does not'], ["didn't", 'did not'],
  ["isn't", 'is not'], ["aren't", 'are not'],
  ["wasn't", 'was not'], ["weren't", 'were not'],
  ["hasn't", 'has not'], ["haven't", 'have not'], ["hadn't", 'had not'],
  ["i'm", 'i am'], ["you're", 'you are'], ["we're", 'we are'], ["they're", 'they are'],
  ["he's", 'he is'], ["she's", 'she is'], // у Continuous; для Perfect обробляємо окремо гілкуванням
];

function normalizeBase(text) {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.?!,;:"«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonical(chunks) {
  let text = normalizeBase(chunks.join(' '));
  for (const [from, to] of EXPANSIONS) {
    text = text.split(from).join(to);
  }
  // загальні суфіксні скорочення
  text = text.replace(/(\w)'ll\b/g, '$1 will')
             .replace(/(\w)'ve\b/g, '$1 have')
             .replace(/(\w)'re\b/g, '$1 are')
             .replace(/(\w)'d\b/g, '$1 had');
  return text;
}

/* Відповідь користувача → набір можливих прочитань
   ('s може означати is або has — пробуємо обидва). */
function userCandidates(input) {
  let text = normalizeBase(input);
  for (const [from, to] of EXPANSIONS.filter(e => !e[0].endsWith("'s"))) {
    text = text.split(from).join(to);
  }
  text = text.replace(/(\w)'ll\b/g, '$1 will')
             .replace(/(\w)'ve\b/g, '$1 have')
             .replace(/(\w)'re\b/g, '$1 are')
             .replace(/(\w)'d\b/g, '$1 had')
             .replace(/(\w)'m\b/g, '$1 am');

  let candidates = [text];
  // кожне 's гілкуємо на is/has
  while (candidates.some(c => /\w's\b/.test(c))) {
    const next = [];
    for (const c of candidates) {
      if (/\w's\b/.test(c)) {
        next.push(c.replace(/(\w)'s\b/, '$1 is'));
        next.push(c.replace(/(\w)'s\b/, '$1 has'));
      } else {
        next.push(c);
      }
    }
    candidates = next.slice(0, 16); // запобіжник
  }
  return candidates;
}

function checkAnswer(input, targetChunks) {
  const target = canonical(targetChunks);
  return userCandidates(input).includes(target);
}

/* Якщо відповідь не збіглася — можливо, користувач склав ІНШИЙ час
   або іншу форму. Перевіряємо всі 27 варіантів цього ж речення. */
function classifyAnswer(input, ctx) {
  const candidates = userCandidates(input);
  for (const tense of TENSES) {
    for (const form of FORM_ORDER) {
      const chunks = buildChunks(ctx.subj, ctx.verb, ctx.obj, ctx.marker, tense.id, form);
      if (candidates.includes(canonical(chunks))) {
        return { tenseId: tense.id, form };
      }
    }
  }
  return null;
}

/* ---------- дистрактори для режиму плиток ---------- */
const AUX_SWAPS = {
  do: 'does', does: 'do', "don't": "doesn't", "doesn't": "don't",
  is: 'are', are: 'is', am: 'is', "isn't": "aren't", "aren't": "isn't",
  was: 'were', were: 'was', "wasn't": "weren't", "weren't": "wasn't",
  has: 'have', have: 'has', "hasn't": "haven't", "haven't": "hasn't",
  did: 'does', "didn't": "doesn't", had: 'has', "hadn't": "hasn't",
  will: 'would', "won't": "wouldn't",
};

function buildDistractors(chunks, verb) {
  const found = [];
  for (const ch of chunks) {
    if (AUX_SWAPS[ch] && !chunks.includes(AUX_SWAPS[ch])) found.push(AUX_SWAPS[ch]);
  }
  // невірна форма дієслова
  const verbForms = [verb.base, verb.s, verb.ing, verb.past, verb.p3];
  const used = verbForms.filter(f => chunks.includes(f));
  const unused = verbForms.filter(f => !chunks.includes(f));
  if (used.length && unused.length) {
    found.push(unused[Math.floor(Math.random() * unused.length)]);
  }
  // максимум 3 дистрактори, без дублікатів
  return [...new Set(found)].slice(0, 3);
}

/* ---------- генерація завдання ---------- */
function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generateTask(tenseId, targetForm) {
  const tense = TENSES.find(t => t.id === tenseId);
  const sourceForm = randomItem(FORM_ORDER.filter(f => f !== targetForm));

  // питання від першої особи звучать дивно в дрилах — виключаємо "I"
  const questInvolved = targetForm === 'quest' || sourceForm === 'quest';
  let subjPool = questInvolved ? SUBJECTS.filter(s => s.person !== '1sg') : SUBJECTS;

  const verb = randomItem(VERBS);
  const obj = randomItem(verb.objects);
  let marker = randomItem(tense.markers);
  let subj = randomItem(subjPool);
  // "Were you reading when you called?" — конфлікт, перебираємо маркер
  if (subj.text === 'you' && marker.includes('you')) {
    marker = randomItem(tense.markers.filter(m => !m.includes('you'))) || 'at 5 pm yesterday';
  }

  const ctx = { subj, verb, obj, marker };
  const sourceChunks = buildChunks(subj, verb, obj, marker, tenseId, sourceForm);
  const targetChunks = buildChunks(subj, verb, obj, marker, tenseId, targetForm);

  return {
    tenseId,
    tense,
    sourceForm,
    targetForm,
    ctx,
    sourceText: displaySentence(sourceChunks, sourceForm),
    targetChunks,
    targetText: displaySentence(targetChunks, targetForm),
    distractors: buildDistractors(targetChunks, verb),
  };
}
