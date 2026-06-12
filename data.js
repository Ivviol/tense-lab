/* ============================================================
   TENSE LAB — дані: часи, дієслова, підмети
   ============================================================ */

const FORMS = {
  aff:   { sign: '+', ua: 'Ствердження', verb: 'на ствердження' },
  neg:   { sign: '–', ua: 'Заперечення', verb: 'на заперечення' },
  quest: { sign: '?', ua: 'Питання',     verb: 'на питання' },
};

const FORM_ORDER = ['aff', 'neg', 'quest'];

const TENSES = [
  {
    id: 'present_simple',
    en: 'Present Simple',
    ua: 'Теперішній простий',
    family: 'present',
    usage: 'Регулярні дії, звички, факти, розклади.',
    cue: 'дія регулярна або є фактом, без прив’язки до конкретного моменту',
    formulas: {
      aff:   'S + V / V-s',
      neg:   'S + don’t / doesn’t + V',
      quest: 'Do / Does + S + V?',
    },
    markers: ['every day', 'every morning', 'on Mondays', 'twice a week'],
  },
  {
    id: 'past_simple',
    en: 'Past Simple',
    ua: 'Минулий простий',
    family: 'past',
    usage: 'Завершена дія в минулому із зазначеним або зрозумілим часом.',
    cue: 'дія сталася і завершилася в минулому — є вказівка на час (yesterday, last week)',
    formulas: {
      aff:   'S + V2',
      neg:   'S + didn’t + V',
      quest: 'Did + S + V?',
    },
    markers: ['yesterday', 'last week', 'two days ago', 'last summer'],
  },
  {
    id: 'future_simple',
    en: 'Future Simple',
    ua: 'Майбутній простий',
    family: 'future',
    usage: 'Рішення, обіцянки, прогнози щодо майбутнього.',
    cue: 'дія станеться в майбутньому — рішення, обіцянка чи прогноз',
    formulas: {
      aff:   'S + will + V',
      neg:   'S + won’t + V',
      quest: 'Will + S + V?',
    },
    markers: ['tomorrow', 'next week', 'soon'],
  },
  {
    id: 'present_continuous',
    en: 'Present Continuous',
    ua: 'Теперішній тривалий',
    family: 'present',
    usage: 'Дія відбувається прямо зараз або в цей період.',
    cue: 'дія триває просто зараз, у момент мовлення',
    formulas: {
      aff:   'S + am / is / are + V-ing',
      neg:   'S + am / is / are + not + V-ing',
      quest: 'Am / Is / Are + S + V-ing?',
    },
    markers: ['now', 'right now', 'at the moment'],
  },
  {
    id: 'past_continuous',
    en: 'Past Continuous',
    ua: 'Минулий тривалий',
    family: 'past',
    usage: 'Дія тривала в певний момент у минулому.',
    cue: 'дія саме тривала в конкретний момент минулого',
    formulas: {
      aff:   'S + was / were + V-ing',
      neg:   'S + wasn’t / weren’t + V-ing',
      quest: 'Was / Were + S + V-ing?',
    },
    markers: ['at 5 pm yesterday', 'all evening yesterday', 'when you called'],
  },
  {
    id: 'future_continuous',
    en: 'Future Continuous',
    ua: 'Майбутній тривалий',
    family: 'future',
    usage: 'Дія триватиме в певний момент у майбутньому.',
    cue: 'дія триватиме в конкретний момент майбутнього',
    formulas: {
      aff:   'S + will be + V-ing',
      neg:   'S + won’t be + V-ing',
      quest: 'Will + S + be + V-ing?',
    },
    markers: ['at this time tomorrow', 'all day tomorrow', 'at noon tomorrow'],
  },
  {
    id: 'present_perfect',
    en: 'Present Perfect',
    ua: 'Теперішній доконаний',
    family: 'present',
    usage: 'Результат дії важливий зараз; досвід до теперішнього моменту.',
    cue: 'результат дії важливий зараз або це досвід «до тепер» (час не вказано точно)',
    formulas: {
      aff:   'S + have / has + V3',
      neg:   'S + haven’t / hasn’t + V3',
      quest: 'Have / Has + S + V3?',
    },
    markers: ['this week', 'twice', 'before', 'this month'],
  },
  {
    id: 'past_perfect',
    en: 'Past Perfect',
    ua: 'Минулий доконаний',
    family: 'past',
    usage: 'Дія завершилася до іншого моменту чи дії в минулому.',
    cue: 'дія завершилася ДО іншого моменту в минулому («передминулий» час)',
    formulas: {
      aff:   'S + had + V3',
      neg:   'S + hadn’t + V3',
      quest: 'Had + S + V3?',
    },
    markers: ['by then', 'by 5 o’clock', 'before the meeting'],
  },
  {
    id: 'future_perfect',
    en: 'Future Perfect',
    ua: 'Майбутній доконаний',
    family: 'future',
    usage: 'Дія завершиться до певного моменту в майбутньому.',
    cue: 'дія буде завершена ДО певного моменту в майбутньому (by…)',
    formulas: {
      aff:   'S + will have + V3',
      neg:   'S + won’t have + V3',
      quest: 'Will + S + have + V3?',
    },
    markers: ['by next Friday', 'by the end of the month', 'by 2030'],
  },
];

const FAMILY_UA = { present: 'Present', past: 'Past', future: 'Future' };

/* Дієслова: всі форми зберігаємо явно, щоб уникнути помилок правопису.
   Лише динамічні дієслова (стативні на кшталт know/like не працюють у Continuous). */
const VERBS = [
  { base: 'drink',  s: 'drinks',  ing: 'drinking', past: 'drank',   p3: 'drunk',   objects: ['coffee', 'tea', 'juice'] },
  { base: 'play',   s: 'plays',   ing: 'playing',  past: 'played',  p3: 'played',  objects: ['football', 'chess', 'the guitar'] },
  { base: 'watch',  s: 'watches', ing: 'watching', past: 'watched', p3: 'watched', objects: ['TV', 'a movie', 'the news'] },
  { base: 'read',   s: 'reads',   ing: 'reading',  past: 'read',    p3: 'read',    objects: ['a book', 'the newspaper', 'magazines'] },
  { base: 'write',  s: 'writes',  ing: 'writing',  past: 'wrote',   p3: 'written', objects: ['emails', 'a report', 'letters'] },
  { base: 'cook',   s: 'cooks',   ing: 'cooking',  past: 'cooked',  p3: 'cooked',  objects: ['dinner', 'breakfast', 'soup'] },
  { base: 'clean',  s: 'cleans',  ing: 'cleaning', past: 'cleaned', p3: 'cleaned', objects: ['the room', 'the kitchen', 'the windows'] },
  { base: 'learn',  s: 'learns',  ing: 'learning', past: 'learned', p3: 'learned', objects: ['English', 'new words', 'French'] },
  { base: 'buy',    s: 'buys',    ing: 'buying',   past: 'bought',  p3: 'bought',  objects: ['bread', 'vegetables', 'fruit'] },
  { base: 'meet',   s: 'meets',   ing: 'meeting',  past: 'met',     p3: 'met',     objects: ['friends', 'clients', 'new people'] },
  { base: 'visit',  s: 'visits',  ing: 'visiting', past: 'visited', p3: 'visited', objects: ['the museum', 'friends', 'Kyiv'] },
  { base: 'walk',   s: 'walks',   ing: 'walking',  past: 'walked',  p3: 'walked',  objects: ['the dog'] },
  { base: 'swim',   s: 'swims',   ing: 'swimming', past: 'swam',    p3: 'swum',    objects: ['in the pool', 'in the sea'] },
  { base: 'run',    s: 'runs',    ing: 'running',  past: 'ran',     p3: 'run',     objects: ['in the park', 'five kilometers'] },
  { base: 'study',  s: 'studies', ing: 'studying', past: 'studied', p3: 'studied', objects: ['math', 'history', 'biology'] },
  { base: 'eat',    s: 'eats',    ing: 'eating',   past: 'ate',     p3: 'eaten',   objects: ['breakfast', 'pizza', 'salad'] },
  { base: 'drive',  s: 'drives',  ing: 'driving',  past: 'drove',   p3: 'driven',  objects: ['to work', 'a car'] },
  { base: 'paint',  s: 'paints',  ing: 'painting', past: 'painted', p3: 'painted', objects: ['the fence', 'pictures'] },
  { base: 'fix',    s: 'fixes',   ing: 'fixing',   past: 'fixed',   p3: 'fixed',   objects: ['the car', 'the computer', 'the bike'] },
  { base: 'water',  s: 'waters',  ing: 'watering', past: 'watered', p3: 'watered', objects: ['the plants', 'the flowers'] },
  { base: 'sing',   s: 'sings',   ing: 'singing',  past: 'sang',    p3: 'sung',    objects: ['songs', 'in the choir'] },
  { base: 'work',   s: 'works',   ing: 'working',  past: 'worked',  p3: 'worked',  objects: ['in the garden', 'from home', 'at the office'] },
];

/* person: 1sg → am/was/have/do; 3sg → is/was/has/does; pl → are/were/have/do */
const SUBJECTS = [
  { text: 'I',            person: '1sg', proper: true },
  { text: 'you',          person: 'pl' },
  { text: 'he',           person: '3sg' },
  { text: 'she',          person: '3sg' },
  { text: 'we',           person: 'pl' },
  { text: 'they',         person: 'pl' },
  { text: 'Anna',         person: '3sg', proper: true },
  { text: 'Tom',          person: '3sg', proper: true },
  { text: 'my brother',   person: '3sg' },
  { text: 'our teacher',  person: '3sg' },
  { text: 'my parents',   person: 'pl' },
  { text: 'Tom and Anna', person: 'pl',  proper: true },
  { text: 'the children', person: 'pl' },
];

/* Порядок розблокування навичок: від простих родин до perfect */
const SKILL_ORDER = [
  'present_simple:aff', 'present_simple:neg', 'present_simple:quest',
  'past_simple:aff', 'past_simple:neg', 'past_simple:quest',
  'future_simple:aff', 'future_simple:neg', 'future_simple:quest',
  'present_continuous:aff', 'present_continuous:neg', 'present_continuous:quest',
  'past_continuous:aff', 'past_continuous:neg', 'past_continuous:quest',
  'future_continuous:aff', 'future_continuous:neg', 'future_continuous:quest',
  'present_perfect:aff', 'present_perfect:neg', 'present_perfect:quest',
  'past_perfect:aff', 'past_perfect:neg', 'past_perfect:quest',
  'future_perfect:aff', 'future_perfect:neg', 'future_perfect:quest',
];

const DAILY_GOAL = 20;
