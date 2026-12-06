'use strict';

/* ============================================================
   Math Steps: arithmetic practice for elementary school.
   Everything is stored locally on the device (localStorage).
   ============================================================ */

const QUESTIONS_PER_ROUND = 10;
const PASS_SCORE = 8;                       // correct answers needed to earn points
                                            // (all 10 correct are needed to unlock the next level)
const REPEAT_FACTORS = [1, 0.6, 0.4, 0.25]; // by number of previous passes
const MASTERED_FACTOR = 0.1;                // after 3 perfect rounds
const MASTERED_AFTER = 3;
const TIMED_MULTIPLIER = 1.5;
const RECORD_SECONDS = 60;               // Record mode: as many as possible in this time
const STORAGE_KEY = 'mathsteps.v1';

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const lerp = (a, b, t) => Math.round(a + (b - a) * t);

function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/* ---------- question generators ----------
   Every generator receives t in [0, 1]: how far into the round we are.
   Questions start easier and get harder through the round.             */

function add(maxSum, minA = 0) {
  const a = rand(minA, maxSum);
  const b = rand(0, maxSum - a);
  return { text: `${a} + ${b}`, answer: a + b };
}
function sub(maxA, minA = 1) {
  const a = rand(minA, maxA);
  const b = rand(0, a);
  return { text: `${a} − ${b}`, answer: a - b };
}
function mul(tables, maxB = 10) {
  const a = pick(tables);
  const b = rand(1, maxB);
  return Math.random() < 0.5
    ? { text: `${a} × ${b}`, answer: a * b }
    : { text: `${b} × ${a}`, answer: a * b };
}
function div(divisors, maxQ = 10) {
  const d = pick(divisors);
  const q = rand(1, maxQ);
  return { text: `${d * q} ÷ ${d}`, answer: q };
}

const LEVELS = [
  // Adding & taking away
  { group: 'Adding & taking away', name: 'Add within 10', desc: '3 + 4', time: 50,
    gen: (t) => add(lerp(5, 10, t)) },
  { group: 'Adding & taking away', name: 'Take away within 10', desc: '9 − 5', time: 50,
    gen: (t) => sub(lerp(5, 10, t)) },
  { group: 'Adding & taking away', name: 'Add within 20', desc: '8 + 7', time: 60,
    gen: (t) => {
      // later questions cross ten more often (8 + 7)
      const a = rand(lerp(2, 5, t), 12);
      const b = rand(Math.max(1, lerp(1, 10 - a + 1, t)), 20 - a);
      return { text: `${a} + ${b}`, answer: a + b };
    } },
  { group: 'Adding & taking away', name: 'Take away within 20', desc: '15 − 8', time: 60,
    gen: (t) => {
      const a = rand(lerp(10, 12, t), 20);
      const b = rand(lerp(1, 4, t), Math.min(a, lerp(6, 12, t)));
      return { text: `${a} − ${b}`, answer: a - b };
    } },

  // Bigger numbers
  { group: 'Bigger numbers', name: 'Mixed + and − to 20', desc: '13 − 6, 9 + 8', time: 60,
    gen: (t) => (Math.random() < 0.5 ? add(lerp(12, 20, t)) : sub(lerp(12, 20, t), 5)) },
  { group: 'Bigger numbers', name: 'Add tens', desc: '30 + 40, 52 + 20', time: 70,
    gen: (t) => {
      if (t < 0.5) {
        const a = rand(1, 8) * 10, b = rand(1, (100 - a) / 10) * 10;
        return { text: `${a} + ${b}`, answer: a + b };
      }
      const a = rand(11, 79), b = rand(1, Math.floor((99 - a) / 10)) * 10;
      return { text: `${a} + ${b}`, answer: a + b };
    } },
  { group: 'Bigger numbers', name: '+ and − within 100', desc: '47 + 28, 63 − 19', time: 100,
    gen: (t) => {
      const max = lerp(50, 100, t);
      if (Math.random() < 0.5) {
        const a = rand(10, max - 10), b = rand(5, max - a);
        return { text: `${a} + ${b}`, answer: a + b };
      }
      const a = rand(20, max), b = rand(5, a - 5);
      return { text: `${a} − ${b}`, answer: a - b };
    } },

  // Times & divide
  { group: 'Times & divide', name: 'Times 2, 5, 10', desc: '5 × 6', time: 60,
    gen: (t) => mul(t < 0.4 ? [2, 10] : [2, 5, 10]) },
  { group: 'Times & divide', name: 'Times tables to 10', desc: '7 × 8', time: 80,
    gen: (t) => mul(t < 0.4 ? [2, 3, 4, 5, 10] : [3, 4, 6, 7, 8, 9], lerp(6, 10, t)) },
  { group: 'Times & divide', name: 'Divide', desc: '56 ÷ 7', time: 90,
    gen: (t) => div(t < 0.4 ? [2, 5, 10] : [3, 4, 6, 7, 8, 9], lerp(6, 10, t)) },

  // Challenge
  { group: 'Challenge', name: 'Missing number', desc: '7 + ? = 12', time: 100,
    gen: (t) => {
      const kind = t < 0.4 ? pick(['add', 'sub']) : pick(['add', 'sub', 'mul']);
      if (kind === 'add') { const a = rand(2, 15), x = rand(1, 10); return { text: `${a} + ? = ${a + x}`, answer: x }; }
      if (kind === 'sub') { const x = rand(5, 20), b = rand(1, x - 1); return { text: `? − ${b} = ${x - b}`, answer: x }; }
      const a = rand(2, 9), x = rand(2, 10); return { text: `${a} × ? = ${a * x}`, answer: x };
    } },
  { group: 'Challenge', name: 'All four operations', desc: '+  −  ×  ÷', time: 100,
    gen: (t) => {
      const op = pick(['+', '−', '×', '÷']);
      if (op === '+') return add(lerp(20, 100, t), 5);
      if (op === '−') return sub(lerp(20, 100, t), 10);
      if (op === '×') return mul([2, 3, 4, 5, 6, 7, 8, 9, 10]);
      return div([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    } },
  { group: 'Challenge', name: 'Two steps', desc: '3 × 4 + 5', time: 120,
    gen: (t) => {
      const kind = pick(['mul-add', 'mul-sub', 'paren']);
      if (kind === 'mul-add') { const a = rand(2, lerp(5, 9, t)), b = rand(2, 9), c = rand(1, 20); return { text: `${a} × ${b} + ${c}`, answer: a * b + c }; }
      if (kind === 'mul-sub') { const a = rand(2, lerp(5, 9, t)), b = rand(2, 9), c = rand(1, a * b); return { text: `${a} × ${b} − ${c}`, answer: a * b - c }; }
      const a = rand(1, 6), b = rand(1, 6), c = rand(2, lerp(4, 9, t)); return { text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c };
    } },
];

const basePoints = (i) => 10 + 5 * i; // level 1 = 10, level 13 = 70

/* ---------- storage ---------- */
function defaultState() {
  return { points: 0, goal: 3, levels: {}, days: {} };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return s ? { ...defaultState(), ...s } : defaultState();
  } catch { return defaultState(); }
}
function save() {
  state.updatedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  scheduleSync(); // cloud sync, if turned on
}

let state = load();
let mode = localStorage.getItem('mathsteps.mode') || 'practice';
if (!['practice', 'timed', 'record'].includes(mode)) mode = 'practice';

function levelStats(i, m = mode) {
  const L = (state.levels[i] ||= {});
  return (L[m] ||= { plays: 0, passes: 0, perfects: 0, best: 0, bestTimeLeft: 0, record: 0 });
}
function sumStat(i, key) {
  const L = state.levels[i];
  return L ? (L.practice?.[key] || 0) + (L.timed?.[key] || 0) : 0;
}
// A level is completed by answering all questions correctly (Practice or Timed).
const isCompleted = (i) => sumStat(i, 'perfects') > 0;
const isUnlocked = (i) => i === 0 || isCompleted(i - 1);

function repeatFactor(stats) {
  if (stats.perfects >= MASTERED_AFTER) return MASTERED_FACTOR;
  return REPEAT_FACTORS[Math.min(stats.passes, REPEAT_FACTORS.length - 1)];
}

/* ---------- days & streaks ---------- */
function day(key = todayKey()) {
  return (state.days[key] ||= { rounds: 0, passed: 0, points: 0, done: false });
}
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }

function currentStreak() {
  let d = new Date();
  // If today isn't done yet, the streak is still alive from yesterday.
  if (!state.days[todayKey(d)]?.done) d = addDays(d, -1);
  let n = 0;
  while (state.days[todayKey(d)]?.done) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak() {
  const keys = Object.keys(state.days).filter((k) => state.days[k].done).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    const d = new Date(k + 'T12:00:00');
    run = prev && todayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/* ---------- screens ---------- */
function show(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('screen-' + name).classList.add('active');
  window.scrollTo(0, 0);
  if (name === 'result') renderResultExtra();
  if (name === 'progress') { renderSync(); checkForUpdate(); }
}

function starsHTML(n) {
  return [0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');
}
const starsFor = (correct) => (correct >= 10 ? 3 : correct >= 9 ? 2 : correct >= PASS_SCORE ? 1 : 0);

const MODE_HINTS = {
  practice: 'No clock. Get all 10 right to unlock the next level.',
  timed: 'Beat the clock! ×1.5 points plus a bonus for time left.',
  record: `${RECORD_SECONDS} seconds, no question limit. Answer as many as you can!`,
};

function renderHome() {
  $('home-points').textContent = state.points.toLocaleString();
  $('home-streak').textContent = currentStreak();
  const td = state.days[todayKey()];
  $('home-today').textContent = `${Math.min(td?.passed || 0, state.goal)}/${state.goal}`;

  document.querySelectorAll('#mode-switch .seg').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('mode-hint').textContent = MODE_HINTS[mode];

  const list = $('level-list');
  list.innerHTML = '';
  let lastGroup = null;
  LEVELS.forEach((lvl, i) => {
    if (lvl.group !== lastGroup) {
      const g = document.createElement('div');
      g.className = 'group-title';
      g.textContent = lvl.group;
      list.appendChild(g);
      lastGroup = lvl.group;
    }
    const st = levelStats(i);
    const unlocked = isUnlocked(i);

    let side, descExtra = '';
    if (mode === 'record') {
      side = st.record
        ? `<div class="level-record">🏆 ${st.record}</div><div class="level-pts">record</div>`
        : `<div class="level-record muted">–</div><div class="level-pts">no record yet</div>`;
      descExtra = ` · ${RECORD_SECONDS}s`;
    } else {
      const factor = repeatFactor(st);
      const maxPts = Math.round(basePoints(i) * factor * (mode === 'timed' ? TIMED_MULTIPLIER : 1));
      const mastered = st.perfects >= MASTERED_AFTER;
      side = `<div class="level-stars">${starsHTML(starsFor(st.best))}</div>
        <div class="level-pts ${mastered ? 'mastered' : ''}">${mastered ? 'Mastered' : 'up to'} ${maxPts} pts</div>`;
      if (mode === 'timed') descExtra = ` · ${lvl.time}s`;
    }

    const btn = document.createElement('button');
    btn.className = 'level' + (isCompleted(i) ? ' passed' : '');
    btn.disabled = !unlocked;
    btn.innerHTML = `
      <div class="level-num">${unlocked ? i + 1 : '🔒'}</div>
      <div class="level-body">
        <div class="level-name">${lvl.name}</div>
        <div class="level-desc">${lvl.desc}${descExtra}</div>
      </div>
      <div class="level-side">${side}</div>`;
    btn.addEventListener('click', () => startRound(i));
    list.appendChild(btn);
  });
}

/* ---------- game ---------- */
let game = null;

function roundSeconds(g) { return g.mode === 'record' ? RECORD_SECONDS : LEVELS[g.level].time; }

function startRound(levelIndex) {
  stopTimer();
  game = {
    level: levelIndex,
    mode,
    q: 0,
    correct: 0,
    input: '',
    locked: false,
    seen: new Set(),
    current: null,
    endsAt: null,
  };
  const isRecord = mode === 'record';
  if (mode !== 'practice') game.endsAt = Date.now() + roundSeconds(game) * 1000;

  const rec = levelStats(levelIndex, 'record').record;
  $('game-title').textContent = isRecord ? `Level ${levelIndex + 1} · 🏆 ${rec}` : `Level ${levelIndex + 1}`;
  $('progress-track').classList.toggle('hidden', isRecord);
  $('timebar-track').classList.toggle('hidden', mode === 'practice');
  $('timer').textContent = '';
  $('timer').classList.remove('low');
  show('game');
  nextQuestion();
  if (game.endsAt) startTimer();
}

function makeQuestion() {
  const lvl = LEVELS[game.level];
  // Difficulty ramps over the first 10 questions; in Record mode it then stays at the top.
  const t = Math.min(1, game.q / (QUESTIONS_PER_ROUND - 1));
  if (game.seen.size > 200) game.seen.clear();
  let q;
  for (let tries = 0; tries < 30; tries++) {
    q = lvl.gen(t);
    if (!game.seen.has(q.text)) break;
  }
  game.seen.add(q.text);
  return q;
}

function updateCounter() {
  if (game.mode === 'record') {
    $('q-count').innerHTML = `Score <b>${game.correct}</b>`;
  } else {
    $('q-count').textContent = `${Math.min(game.q + 1, QUESTIONS_PER_ROUND)} / ${QUESTIONS_PER_ROUND}`;
    $('progress-fill').style.width = `${(game.q / QUESTIONS_PER_ROUND) * 100}%`;
  }
}

function nextQuestion() {
  if (game.mode !== 'record' && game.q >= QUESTIONS_PER_ROUND) return finishRound();
  game.current = makeQuestion();
  game.input = '';
  game.locked = false;
  $('question').textContent = game.current.text;
  $('feedback').textContent = '';
  $('answer').className = 'answer';
  updateCounter();
  renderInput();
}

function renderInput() {
  $('answer').innerHTML = game.input ? game.input : '<span class="placeholder">?</span>';
}

function pressKey(k) {
  if (!game || game.locked) return;
  if (k === 'del') game.input = game.input.slice(0, -1);
  else if (k === 'ok') return checkAnswer();
  else if (game.input.length < 4) game.input = (game.input === '0' ? '' : game.input) + k;
  renderInput();
}

function checkAnswer() {
  if (!game.input) return;
  game.locked = true;
  const ok = Number(game.input) === game.current.answer;
  const box = $('answer');
  if (ok) {
    game.correct++;
    box.className = 'answer correct';
    $('feedback').textContent = pick(['Nice!', 'Yes!', 'Correct!', 'Great!', 'Super!']);
  } else {
    box.className = 'answer wrong';
    $('feedback').textContent = `Answer: ${game.current.answer}`;
  }
  game.q++;
  updateCounter();
  const g = game;
  const wait = ok ? (g.mode === 'record' ? 300 : 500) : (g.mode === 'record' ? 1000 : 1400);
  setTimeout(() => { if (game === g && !g.finished) nextQuestion(); }, wait);
}

/* timer */
let timerId = null;
function startTimer() {
  const total = roundSeconds(game) * 1000;
  const tick = () => {
    if (!game || !game.endsAt) return;
    const left = Math.max(0, game.endsAt - Date.now());
    const s = Math.ceil(left / 1000);
    $('timer').textContent = `${s}s`;
    $('timer').classList.toggle('low', s <= 10);
    $('timebar-fill').style.width = `${(left / total) * 100}%`;
    if (left <= 0) { game.timeUp = true; finishRound(); }
  };
  $('timebar-fill').style.transition = 'none';
  $('timebar-fill').style.width = '100%';
  requestAnimationFrame(() => { $('timebar-fill').style.transition = ''; tick(); });
  timerId = setInterval(tick, 250);
}
function stopTimer() { clearInterval(timerId); timerId = null; }

/* ---------- results & points ---------- */
let lastLevel = 0;

function pointsCard(total, rows) {
  return `<div class="points-total">+${total}</div>` +
    rows.map(([a, b]) => `<div class="points-row"><span>${a}</span><span>${b}</span></div>`).join('');
}

function recordDay(passed, earned, entry) {
  const d = day();
  (d.log ||= []).push({ at: Date.now(), ...entry });
  d.rounds++;
  if (passed) d.passed++;
  d.points += earned;
  const goalJustMet = !d.done && d.passed >= state.goal;
  if (goalJustMet) d.done = true;
  return goalJustMet;
}

function finishRecordRun() {
  const i = game.level;
  const st = levelStats(i, 'record');
  const prev = st.record;
  const isNew = game.correct > prev;
  const earned = isNew ? basePoints(i) : 0;

  st.plays++;
  if (isNew) st.record = game.correct;
  state.points += earned;
  // A record run counts toward the daily goal when it gets at least a full round's worth right.
  const goalJustMet = recordDay(game.correct >= QUESTIONS_PER_ROUND, earned,
    { level: i, mode: 'record', correct: game.correct, answered: game.q, points: earned, newRecord: isNew });
  save();

  $('result-stars').innerHTML = isNew ? '<span class="on">🏆</span>' : '';
  $('result-title').textContent = isNew ? 'New record!' : "Time's up!";
  $('result-score').textContent = `${game.correct} correct of ${game.q} answered`;
  $('points-card').innerHTML = isNew
    ? pointsCard(earned, [[prev ? `Beat old record of ${prev}` : 'First record', `+${earned}`]])
    : pointsCard(0, [[`Record to beat: ${prev}`, prev - game.correct === 0 ? 'tie!' : `${prev - game.correct} more`]]);
  $('result-note').textContent = goalJustMet
    ? `🎉 Daily goal reached! Streak: ${currentStreak()} day${currentStreak() === 1 ? '' : 's'}.`
    : isNew ? `Can you beat ${st.record} next time?` : `Beat your record to earn ${basePoints(i)} points.`;
  $('btn-next').classList.add('hidden');
}

function finishRound() {
  if (!game || game.finished) return;
  game.finished = true;
  stopTimer();
  lastLevel = game.level;

  if (game.mode === 'record') {
    finishRecordRun();
    show('result');
    game = null;
    return;
  }

  const i = game.level;
  const lvl = LEVELS[i];
  const st = levelStats(i, game.mode);
  const passed = game.correct >= PASS_SCORE;
  const perfect = game.correct === QUESTIONS_PER_ROUND;
  const timeLeft = game.endsAt ? Math.max(0, Math.round((game.endsAt - Date.now()) / 1000)) : 0;
  const hasNext = i + 1 < LEVELS.length;
  const nextWasUnlocked = hasNext && isUnlocked(i + 1);

  // Points
  const base = basePoints(i);
  const factor = repeatFactor(st);           // based on history BEFORE this round
  const prevPasses = st.passes;
  let earned = 0;
  const rows = [];
  if (passed) {
    const accuracy = Math.round(base * (game.correct / QUESTIONS_PER_ROUND));
    rows.push([`Level ${i + 1} · ${game.correct}/${QUESTIONS_PER_ROUND}`, accuracy]);
    let sub = accuracy;
    if (game.mode === 'timed') {
      const timed = Math.round(accuracy * (TIMED_MULTIPLIER - 1));
      const bonus = Math.round(base * 0.5 * (timeLeft / lvl.time));
      rows.push(['Timed ×1.5', `+${timed}`]);
      if (bonus) rows.push([`Time bonus (${timeLeft}s left)`, `+${bonus}`]);
      sub += timed + bonus;
    }
    if (factor < 1) rows.push([st.perfects >= MASTERED_AFTER ? 'Mastered level' : `Passed ${prevPasses}× before`, `×${Math.round(factor * 100)}%`]);
    earned = Math.max(1, Math.round(sub * factor));
  }

  // Update stats
  st.plays++;
  if (passed) st.passes++;
  if (perfect) st.perfects++;
  st.best = Math.max(st.best, game.correct);
  if (passed && game.mode === 'timed') st.bestTimeLeft = Math.max(st.bestTimeLeft, timeLeft);
  state.points += earned;
  const nextUnlocked = hasNext && isUnlocked(i + 1);
  const goalJustMet = recordDay(passed, earned,
    { level: i, mode: game.mode, correct: game.correct, answered: QUESTIONS_PER_ROUND, points: earned,
      timeLeft: game.mode === 'timed' ? timeLeft : undefined, timeUp: !!game.timeUp, unlocked: nextUnlocked && !nextWasUnlocked });
  save();

  // Render
  $('result-stars').innerHTML = starsHTML(starsFor(game.correct));
  $('result-title').textContent = perfect ? 'Perfect!' : passed ? 'Great job!' : game.timeUp ? "Time's up!" : 'Almost!';
  $('result-score').textContent = `${game.correct} / ${QUESTIONS_PER_ROUND} correct`;
  $('points-card').innerHTML = passed
    ? pointsCard(earned, rows)
    : pointsCard(0, [[`Get ${PASS_SCORE} right to earn points.`, '']]);

  let note = '';
  if (goalJustMet) note = `🎉 Daily goal reached! Streak: ${currentStreak()} day${currentStreak() === 1 ? '' : 's'}.`;
  else if (hasNext && nextUnlocked && !nextWasUnlocked) note = `🔓 Level ${i + 2} unlocked!`;
  else if (hasNext && !nextUnlocked) note = `Get all ${QUESTIONS_PER_ROUND} right to unlock Level ${i + 2}.`;
  else if (passed && factor < 1 && hasNext && !isCompleted(i + 1)) note = `You've got this one! Try Level ${i + 2} for full points.`;
  else if (passed && factor < 1 && hasNext) note = 'Repeats give fewer points. Harder levels give more!';
  $('result-note').textContent = note;

  $('btn-next').classList.toggle('hidden', !nextUnlocked);
  $('btn-next').textContent = `Next: Level ${i + 2}`;
  show('result');
  game = null;
}

/* ---------- progress screen ---------- */
let calMonth = new Date(); calMonth.setDate(1);
let selectedDay = todayKey();

const MODE_LABEL = { practice: 'Practice', timed: 'Timed', record: 'Record' };
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function entryHTML(e) {
  const lvl = LEVELS[e.level];
  const time = new Date(e.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  let result, badge = '';
  if (e.mode === 'record') {
    result = `${e.correct} correct of ${e.answered}`;
    if (e.newRecord) badge = '<span class="badge gold">🏆 New record</span>';
  } else {
    result = `${e.correct}/${e.answered}${e.timeUp ? ' · time ran out' : e.mode === 'timed' ? ` · ${e.timeLeft}s left` : ''}`;
    if (e.correct === e.answered) badge = '<span class="badge good">Perfect</span>';
    else if (e.correct >= PASS_SCORE) badge = '<span class="badge">Passed</span>';
    else badge = '<span class="badge bad">Not passed</span>';
    if (e.unlocked) badge += ` <span class="badge good">🔓 Level ${e.level + 2}</span>`;
  }
  return `<div class="entry">
    <div class="entry-time">${time}</div>
    <div class="entry-body">
      <div class="entry-title">Level ${e.level + 1} · ${esc(lvl ? lvl.name : '')}</div>
      <div class="entry-sub">${MODE_LABEL[e.mode] || e.mode} · ${result}</div>
      <div class="entry-badges">${badge}</div>
    </div>
    <div class="entry-pts">${e.points ? '+' + e.points : '0'}</div>
  </div>`;
}

function renderDayDetail() {
  const box = $('day-detail');
  const info = state.days[selectedDay];
  const date = new Date(selectedDay + 'T12:00:00');
  const title = date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  if (!info || !info.rounds) {
    box.innerHTML = `<div class="dd-head"><b>${title}</b></div><p class="dd-empty">No practice on this day.</p>`;
    return;
  }
  const log = (info.log || []).slice().reverse();
  box.innerHTML = `
    <div class="dd-head"><b>${title}</b>${info.done ? '<span class="badge good">Goal met</span>' : ''}</div>
    <div class="dd-summary">
      <span><b>${info.rounds}</b> played</span>
      <span><b>${info.passed}</b> passed</span>
      <span><b>${info.points}</b> points</span>
    </div>
    ${log.length ? log.map(entryHTML).join('') : '<p class="dd-empty">Details are recorded from this version onwards.</p>'}`;
}

function renderProgress() {
  $('p-streak').textContent = currentStreak();
  $('p-best').textContent = bestStreak();
  $('p-days').textContent = Object.values(state.days).filter((d) => d.done).length;
  $('goal-select').value = String(state.goal);
  renderBackupNote();

  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('cal-title').textContent = calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const cal = $('calendar');
  cal.innerHTML = '';
  ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d) => {
    const el = document.createElement('div'); el.className = 'cal-dow'; el.textContent = d; cal.appendChild(el);
  });
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
  for (let k = 0; k < offset; k++) { const el = document.createElement('div'); el.className = 'cal-day empty'; cal.appendChild(el); }
  const daysIn = new Date(y, m + 1, 0).getDate();
  const today = todayKey();
  for (let dnum = 1; dnum <= daysIn; dnum++) {
    const key = todayKey(new Date(y, m, dnum));
    const info = state.days[key];
    const el = document.createElement('button');
    el.dataset.key = key;
    el.className = 'cal-day' + (key === selectedDay ? ' selected' : '') +
      (info?.done ? ' done' : info?.rounds ? ' partial' : '') +
      (key === today ? ' today' : '') +
      (key > today ? ' future' : '');
    el.textContent = dnum;
    if (key > today) el.disabled = true;
    cal.appendChild(el);
  }
  renderDayDetail();
}

/* ---------- events ---------- */
document.querySelectorAll('#mode-switch .seg').forEach((b) =>
  b.addEventListener('click', () => {
    mode = b.dataset.mode;
    localStorage.setItem('mathsteps.mode', mode);
    renderHome();
  }));

$('keypad').addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.k;
  if (k) pressKey(k);
});
document.addEventListener('keydown', (e) => {
  if (!$('screen-game').classList.contains('active')) return;
  if (/^[0-9]$/.test(e.key)) pressKey(e.key);
  else if (e.key === 'Backspace') pressKey('del');
  else if (e.key === 'Enter') pressKey('ok');
});

$('btn-quit').addEventListener('click', () => { stopTimer(); game = null; renderHome(); show('home'); });
$('btn-next').addEventListener('click', () => startRound(lastLevel + 1));
$('btn-retry').addEventListener('click', () => startRound(lastLevel));
$('btn-home').addEventListener('click', () => { renderHome(); show('home'); });
$('btn-progress').addEventListener('click', () => { calMonth = new Date(); calMonth.setDate(1); selectedDay = todayKey(); renderProgress(); show('progress'); });
$('calendar').addEventListener('click', (e) => {
  const b = e.target.closest('.cal-day[data-key]');
  if (!b || b.disabled) return;
  selectedDay = b.dataset.key;
  renderProgress();
});
$('btn-back').addEventListener('click', () => { renderHome(); show('home'); });
$('cal-prev').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() - 1); renderProgress(); });
$('cal-next').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() + 1); renderProgress(); });
$('goal-select').addEventListener('change', (e) => {
  state.goal = Number(e.target.value);
  const d = state.days[todayKey()];
  if (d && d.passed >= state.goal) d.done = true;
  save(); renderProgress();
});
$('btn-reset').addEventListener('click', () => {
  if (confirm('Reset all points, levels and days? This cannot be undone.\nTip: save a backup first.')) {
    state = defaultState(); save(); renderProgress();
  }
});

// Keep the timer honest if the app is backgrounded and resumed.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && game?.endsAt && Date.now() >= game.endsAt) { game.timeUp = true; finishRound(); }
});

/* ---------- backup & restore ---------- */
// Progress lives only on this device. A backup file lets it survive reinstalling the app
// or moving to a new phone.
function backupFileName() { return `math-steps-backup-${todayKey()}.json`; }

function renderBackupNote() {
  const t = localStorage.getItem('mathsteps.lastBackup');
  $('backup-note').textContent = t
    ? `Last backup: ${new Date(Number(t)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : 'No backup yet. Save one before deleting the app.';
}

async function doBackup() {
  const data = JSON.stringify({
    app: 'math-steps', format: 1, exportedAt: new Date().toISOString(),
    state,
    prefs: { mode: localStorage.getItem('mathsteps.mode'), theme: localStorage.getItem('mathsteps.theme') },
  });
  const file = new File([data], backupFileName(), { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Math Steps backup' }); // iPhone: "Save to Files"
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    localStorage.setItem('mathsteps.lastBackup', String(Date.now()));
    renderBackupNote();
    renderResultExtra();
  } catch (err) {
    if (err?.name !== 'AbortError') alert('Could not save the backup.');
  }
}
$('btn-backup').addEventListener('click', doBackup);

$('btn-restore').addEventListener('click', () => $('restore-file').click());
$('restore-file').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'math-steps' || !data.state || typeof data.state.levels !== 'object') throw new Error('bad file');
    const when = new Date(data.exportedAt).toLocaleDateString();
    const pts = (data.state.points || 0).toLocaleString();
    if (!confirm(`Restore backup from ${when} (${pts} points)?\nThis replaces the progress on this phone.`)) return;
    state = { ...defaultState(), ...data.state };
    save();
    if (data.prefs?.mode) localStorage.setItem('mathsteps.mode', data.prefs.mode);
    if (data.prefs?.theme) { localStorage.setItem('mathsteps.theme', data.prefs.theme); applyTheme(data.prefs.theme); }
    mode = data.prefs?.mode || mode;
    selectedDay = todayKey();
    renderProgress();
    alert('Progress restored!');
  } catch {
    alert("That file isn't a Math Steps backup.");
  }
});

// Ask the browser not to clear our storage when the phone runs low on space.
navigator.storage?.persist?.().catch(() => {});

/* ---------- update app ---------- */
// The version lives in version.js (loaded by the page and the service worker).
// On open and when returning to the app, we fetch the server's version.js and compare.
const RUNNING_VERSION = String(window.APP_VERSION || '?');
const APP_FILES = ['./', './index.html', './style.css', './app.js', './version.js', './sw.js', './manifest.webmanifest'];
let updateAvailable = null; // null = unknown (offline / not checked yet)
let lastUpdateCheck = 0;

async function checkForUpdate(force = false) {
  if (!navigator.onLine || (!force && Date.now() - lastUpdateCheck < 60000)) return renderUpdate();
  lastUpdateCheck = Date.now();
  try {
    const text = await (await fetch('version.js?t=' + Date.now(), { cache: 'no-store' })).text();
    const latest = (text.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/) || [])[1];
    if (latest) updateAvailable = latest !== RUNNING_VERSION ? latest : false;
  } catch { /* offline or server unreachable: keep previous answer */ }
  renderUpdate();
}

function renderUpdate() {
  const has = !!updateAvailable;
  $('update-banner').classList.toggle('hidden', !has);
  $('btn-update').classList.toggle('hidden', !has);
  $('btn-update-check').classList.toggle('hidden', has);
  $('update-note').textContent = has
    ? `Version ${updateAvailable} is ready (you have ${RUNNING_VERSION}). Your progress is kept.`
    : updateAvailable === false ? `✓ Up to date · version ${RUNNING_VERSION}`
    : `Version ${RUNNING_VERSION}`;
}

async function doUpdate() {
  const btns = [$('btn-update'), $('btn-banner-update')], note = $('update-note');
  btns.forEach((b) => { b.disabled = true; b.textContent = 'Updating…'; });
  try {
    // Fetch fresh copies first: if we're offline this fails and nothing is removed.
    await Promise.all(APP_FILES.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (!r.ok) throw new Error(r.status); })));
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('mathsteps-')).map((k) => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    location.reload();
  } catch {
    btns.forEach((b) => { b.disabled = false; b.textContent = 'Update'; });
    $('btn-update').textContent = 'Update app';
    note.textContent = "Couldn't update. Check the internet connection and try again.";
  }
}

$('btn-update').addEventListener('click', doUpdate);
$('btn-banner-update').addEventListener('click', doUpdate);
$('btn-update-check').addEventListener('click', async () => {
  $('update-note').textContent = 'Checking…';
  await checkForUpdate(true);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });
window.addEventListener('online', () => checkForUpdate(true));

/* ---------- theme ---------- */
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  document.querySelectorAll('#theme-switch .seg').forEach((b) => b.classList.toggle('active', b.dataset.theme === (t || 'system')));
  // Match the browser/status bar to the page background.
  requestAnimationFrame(() => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]').setAttribute('content', bg);
  });
}
document.querySelectorAll('#theme-switch .seg').forEach((b) =>
  b.addEventListener('click', () => {
    localStorage.setItem('mathsteps.theme', b.dataset.theme);
    applyTheme(b.dataset.theme);
  }));
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(localStorage.getItem('mathsteps.theme')));
applyTheme(localStorage.getItem('mathsteps.theme'));

/* ---------- cloud sync (GitHub Gist) ----------
   After every change the progress is written to a secret Gist in the user's GitHub account.
   The token is kept only on this device (never in backups).
   Conflict rule: the newer copy wins (state.updatedAt), except unsynced local changes are never dropped. */
const SYNC_KEY = 'mathsteps.sync';
const GIST_FILE = 'math-steps-progress.json';
const REMIND_AFTER_DAYS = 3;
let sync = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { return {}; } })();
let syncTimer = null, syncing = false;

function saveSync() { localStorage.setItem(SYNC_KEY, JSON.stringify(sync)); }
const syncOn = () => !!sync.token;

async function gh(path, opts = {}) {
  const res = await fetch('https://api.github.com' + path, {
    ...opts,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${sync.token}`,
      Accept: 'application/vnd.github+json',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) { const e = new Error('GitHub ' + res.status); e.status = res.status; throw e; }
  return res.json();
}

function progressPayload() {
  return JSON.stringify({ app: 'math-steps', format: 1, exportedAt: new Date().toISOString(), state }, null, 1);
}

async function readGist(id) {
  const g = await gh('/gists/' + id);
  const f = g.files?.[GIST_FILE];
  if (!f) return null;
  const text = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content;
  return JSON.parse(text);
}

async function findGist() {
  for (let page = 1; page <= 5; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`);
    const g = list.find((x) => x.files && x.files[GIST_FILE]);
    if (g) return g.id;
    if (list.length < 100) return null;
  }
  return null;
}

async function createGist() {
  const g = await gh('/gists', {
    method: 'POST',
    body: JSON.stringify({
      description: 'Math Steps progress (auto-sync, please do not edit)',
      public: false,
      files: { [GIST_FILE]: { content: progressPayload() } },
    }),
  });
  sync.gistId = g.id;
}

function scheduleSync() {
  if (!syncOn()) return;
  sync.pending = true;
  saveSync();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushNow, 1200);
  renderSync();
}

async function pushNow() {
  if (!syncOn() || syncing) return;
  if (!navigator.onLine) return renderSync();
  syncing = true;
  renderSync();
  const version = state.updatedAt;
  try {
    const body = JSON.stringify({ files: { [GIST_FILE]: { content: progressPayload() } } });
    if (!sync.gistId) await createGist();
    else {
      try { await gh('/gists/' + sync.gistId, { method: 'PATCH', body }); }
      catch (e) { if (e.status === 404) await createGist(); else throw e; }
    }
    sync.lastSync = Date.now();
    sync.error = null;
    if (state.updatedAt === version) sync.pending = false;
    else setTimeout(pushNow, 500); // something changed while uploading
  } catch (e) {
    sync.error = e.status === 401 ? 'auth' : 'network';
  } finally {
    syncing = false;
    saveSync();
    renderSync();
  }
}

function adoptState(remoteState) {
  state = { ...defaultState(), ...remoteState };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); // no updatedAt bump: it's the cloud's copy
  if ($('screen-home').classList.contains('active')) renderHome();
  if ($('screen-progress').classList.contains('active')) renderProgress();
}

// On app open / return: take the cloud copy if another device saved something newer.
async function pullIfNewer() {
  if (!syncOn() || !sync.gistId || syncing || game || !navigator.onLine) return;
  try {
    const remote = (await readGist(sync.gistId))?.state;
    if (remote && !sync.pending && (remote.updatedAt || 0) > (state.updatedAt || 0)) {
      adoptState(remote);
      sync.lastSync = Date.now();
    } else if (sync.pending || !remote) {
      sync.pending = true;
      pushNow();
    }
    sync.error = null;
  } catch (e) {
    if (e.status === 404) { sync.gistId = null; sync.pending = true; pushNow(); }
    else if (e.status === 401) sync.error = 'auth';
  }
  saveSync();
  renderSync();
}

async function connectSync() {
  const token = $('sync-token').value.trim();
  const msg = $('sync-msg');
  if (!token) { msg.textContent = 'Paste the token first.'; return; }
  const btn = $('btn-sync-connect');
  btn.disabled = true; btn.textContent = 'Connecting…'; msg.textContent = '';
  sync = { token };
  try {
    const id = await findGist();
    if (id) {
      sync.gistId = id;
      const remote = (await readGist(id))?.state;
      const localEmpty = !state.points && !Object.keys(state.days).length;
      const when = remote?.updatedAt ? new Date(remote.updatedAt).toLocaleDateString() : 'earlier';
      if (remote && (localEmpty || confirm(
        `Found saved progress in GitHub: ${(remote.points || 0).toLocaleString()} points, last saved ${when}.\n\n` +
        `OK = use the saved progress\nCancel = keep this phone's progress (${state.points.toLocaleString()} points) and overwrite the saved one`))) {
        adoptState(remote);
        sync.lastSync = Date.now();
      } else {
        sync.pending = true;
      }
    } else {
      await createGist();
      sync.lastSync = Date.now();
    }
    saveSync();
    $('sync-token').value = '';
    if (sync.pending) await pushNow();
  } catch (e) {
    sync = {};
    msg.textContent = e.status === 401 ? "That token didn't work. Check that you copied all of it."
      : (e.status === 403 || e.status === 404) ? 'The token needs the "gist" permission ticked.'
      : "Couldn't reach GitHub. Check the internet connection.";
  } finally {
    saveSync();
    btn.disabled = false; btn.textContent = 'Connect';
    renderSync();
  }
}

function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function syncStatusText() {
  if (sync.error === 'auth') return '⚠️ The GitHub token stopped working. Disconnect and connect again.';
  if (syncing) return '☁️ Saving to GitHub…';
  if (sync.pending && !navigator.onLine) return '☁️ Offline. Will save when back online.';
  if (sync.pending && sync.error) return "⚠️ Couldn't save to GitHub. Will try again.";
  if (sync.pending) return '☁️ Saving to GitHub…';
  return sync.lastSync ? `☁️ Saved to GitHub ${timeAgo(sync.lastSync)}` : '☁️ Connected';
}

function renderSync() {
  const on = syncOn();
  $('sync-off').classList.toggle('hidden', on);
  $('sync-on').classList.toggle('hidden', !on);
  $('sync-pill').textContent = on ? 'On' : 'Off';
  $('sync-pill').classList.toggle('on', on && sync.error !== 'auth');
  if (on) $('sync-status').textContent = syncStatusText();
  renderResultExtra();
}

/* Results screen: cloud status, or a backup reminder when nothing has been saved for a while. */
function needsBackupReminder() {
  const hasProgress = state.points > 0 || Object.keys(state.levels).length > 0;
  if (!hasProgress) return false;
  const limit = REMIND_AFTER_DAYS * 86400000;
  if (syncOn()) return sync.error === 'auth' || (!!sync.lastSync && Date.now() - sync.lastSync > limit);
  const last = Number(localStorage.getItem('mathsteps.lastBackup') || 0);
  return Date.now() - last > limit;
}

function renderResultExtra() {
  const box = $('result-extra');
  if (needsBackupReminder()) {
    const last = Number(localStorage.getItem('mathsteps.lastBackup') || 0);
    box.innerHTML = `
      <div class="nudge">
        <div class="nudge-text"><b>💾 Save your progress</b>
          <span>${last ? `Last backup ${timeAgo(last)}.` : 'No backup yet.'} Or turn on automatic sync in Progress.</span></div>
        <button class="btn small" id="btn-nudge-backup">Back up</button>
      </div>`;
    $('btn-nudge-backup').onclick = doBackup;
  } else if (syncOn()) {
    box.innerHTML = `<p class="sync-line">${syncStatusText()}</p>`;
  } else {
    box.innerHTML = '';
  }
}

$('btn-sync-connect').addEventListener('click', connectSync);
$('btn-sync-now').addEventListener('click', () => { sync.pending = true; sync.error = sync.error === 'auth' ? 'auth' : null; pushNow(); });
$('btn-sync-off').addEventListener('click', () => {
  if (!confirm('Turn off automatic sync?\nProgress stays on this phone and in GitHub.')) return;
  sync = {}; saveSync(); renderSync();
});
window.addEventListener('online', () => { if (sync.pending) pushNow(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) pullIfNewer(); });
setInterval(() => { if ($('screen-progress').classList.contains('active') && syncOn()) renderSync(); }, 30000);

renderHome();
renderSync();
pullIfNewer();
checkForUpdate(true);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
