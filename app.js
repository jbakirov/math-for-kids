'use strict';

/* ============================================================
   Math Steps: arithmetic practice for elementary school.
   Everything is stored locally on the device (localStorage).
   ============================================================ */

const QUESTIONS_PER_ROUND = 10;
const PASS_SCORE = 8;                       // correct answers needed to pass
const REPEAT_FACTORS = [1, 0.6, 0.4, 0.25]; // by number of previous passes
const MASTERED_FACTOR = 0.1;                // after 3 perfect rounds
const MASTERED_AFTER = 3;
const TIMED_MULTIPLIER = 1.5;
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
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

let state = load();
let mode = localStorage.getItem('mathsteps.mode') || 'practice';

function levelStats(i, m = mode) {
  const L = (state.levels[i] ||= {});
  return (L[m] ||= { plays: 0, passes: 0, perfects: 0, best: 0, bestTimeLeft: 0 });
}
function everPassed(i) {
  const L = state.levels[i];
  return !!L && ((L.practice?.passes || 0) + (L.timed?.passes || 0) > 0);
}
function isUnlocked(i) { return i === 0 || everPassed(i - 1); }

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
}

function starsHTML(n) {
  return [0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');
}
const starsFor = (correct) => (correct >= 10 ? 3 : correct >= 9 ? 2 : correct >= PASS_SCORE ? 1 : 0);

function renderHome() {
  $('home-points').textContent = state.points.toLocaleString();
  $('home-streak').textContent = currentStreak();
  const td = state.days[todayKey()];
  $('home-today').textContent = `${Math.min(td?.passed || 0, state.goal)}/${state.goal}`;

  document.querySelectorAll('.seg').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('mode-hint').textContent = mode === 'timed'
    ? 'Beat the clock! ×1.5 points plus a bonus for time left.'
    : 'No clock. Take your time.';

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
    const factor = repeatFactor(st);
    const maxPts = Math.round(basePoints(i) * factor * (mode === 'timed' ? TIMED_MULTIPLIER : 1));
    const mastered = st.perfects >= MASTERED_AFTER;

    const btn = document.createElement('button');
    btn.className = 'level' + (st.passes ? ' passed' : '');
    btn.disabled = !unlocked;
    btn.innerHTML = `
      <div class="level-num">${unlocked ? i + 1 : '🔒'}</div>
      <div class="level-body">
        <div class="level-name">${lvl.name}</div>
        <div class="level-desc">${lvl.desc}${mode === 'timed' ? ` · ${lvl.time}s` : ''}</div>
      </div>
      <div class="level-side">
        <div class="level-stars">${starsHTML(starsFor(st.best))}</div>
        <div class="level-pts ${mastered ? 'mastered' : ''}">${mastered ? 'Mastered' : 'up to'} ${maxPts} pts</div>
      </div>`;
    btn.addEventListener('click', () => startRound(i));
    list.appendChild(btn);
  });
}

/* ---------- game ---------- */
let game = null;

function startRound(levelIndex) {
  stopTimer();
  const lvl = LEVELS[levelIndex];
  game = {
    level: levelIndex,
    mode,
    q: 0,
    correct: 0,
    input: '',
    locked: false,
    seen: new Set(),
    current: null,
    endsAt: mode === 'timed' ? Date.now() + lvl.time * 1000 : null,
  };
  $('game-title').textContent = `Level ${levelIndex + 1}`;
  $('timebar-track').classList.toggle('hidden', mode !== 'timed');
  $('timer').textContent = '';
  $('timer').classList.remove('low');
  show('game');
  nextQuestion();
  if (game.endsAt) startTimer();
}

function makeQuestion() {
  const lvl = LEVELS[game.level];
  const t = game.q / (QUESTIONS_PER_ROUND - 1);
  let q;
  for (let tries = 0; tries < 30; tries++) {
    q = lvl.gen(t);
    if (!game.seen.has(q.text)) break;
  }
  game.seen.add(q.text);
  return q;
}

function nextQuestion() {
  if (game.q >= QUESTIONS_PER_ROUND) return finishRound();
  game.current = makeQuestion();
  game.input = '';
  game.locked = false;
  $('question').textContent = game.current.text;
  $('q-count').textContent = `${game.q + 1} / ${QUESTIONS_PER_ROUND}`;
  $('progress-fill').style.width = `${(game.q / QUESTIONS_PER_ROUND) * 100}%`;
  $('feedback').textContent = '';
  $('answer').className = 'answer';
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
  $('progress-fill').style.width = `${(game.q / QUESTIONS_PER_ROUND) * 100}%`;
  const g = game;
  setTimeout(() => { if (game === g && !g.finished) nextQuestion(); }, ok ? 500 : 1400);
}

/* timer */
let timerId = null;
function startTimer() {
  const total = LEVELS[game.level].time * 1000;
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

function finishRound() {
  if (!game || game.finished) return;
  game.finished = true;
  stopTimer();

  const i = game.level;
  const lvl = LEVELS[i];
  const st = levelStats(i, game.mode);
  const passed = game.correct >= PASS_SCORE;
  const perfect = game.correct === QUESTIONS_PER_ROUND;
  const timeLeft = game.endsAt ? Math.max(0, Math.round((game.endsAt - Date.now()) / 1000)) : 0;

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
  const d = day();
  d.rounds++;
  if (passed) d.passed++;
  d.points += earned;
  const goalJustMet = !d.done && d.passed >= state.goal;
  if (goalJustMet) d.done = true;
  save();

  // Render
  lastLevel = i;
  $('result-stars').innerHTML = starsHTML(starsFor(game.correct));
  $('result-title').textContent = perfect ? 'Perfect!' : passed ? 'Great job!' : game.timeUp ? "Time's up!" : 'Almost!';
  $('result-score').textContent = `${game.correct} / ${QUESTIONS_PER_ROUND} correct`;

  if (passed) {
    $('points-card').innerHTML =
      `<div class="points-total">+${earned}</div>` +
      rows.map(([a, b]) => `<div class="points-row"><span>${a}</span><span>${b}</span></div>`).join('');
  } else {
    $('points-card').innerHTML =
      `<div class="points-total">+0</div><div class="points-row"><span>Get ${PASS_SCORE} right to pass and earn points.</span></div>`;
  }

  const hasNext = i + 1 < LEVELS.length;
  let note = '';
  if (goalJustMet) note = `🎉 Daily goal reached! Streak: ${currentStreak()} day${currentStreak() === 1 ? '' : 's'}.`;
  else if (passed && factor < 1 && hasNext && !everPassed(i + 1)) note = `You've got this one! Try Level ${i + 2} for full points.`;
  else if (passed && factor < 1 && hasNext) note = 'Repeats give fewer points. Harder levels give more!';
  $('result-note').textContent = note;

  $('btn-next').classList.toggle('hidden', !(passed && hasNext));
  $('btn-next').textContent = `Next: Level ${i + 2}`;
  show('result');
  game = null;
}

/* ---------- progress screen ---------- */
let calMonth = new Date(); calMonth.setDate(1);

function renderProgress() {
  $('p-streak').textContent = currentStreak();
  $('p-best').textContent = bestStreak();
  $('p-days').textContent = Object.values(state.days).filter((d) => d.done).length;
  $('goal-select').value = String(state.goal);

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
    const el = document.createElement('div');
    el.className = 'cal-day' +
      (info?.done ? ' done' : info?.rounds ? ' partial' : '') +
      (key === today ? ' today' : '') +
      (key > today ? ' future' : '');
    el.textContent = dnum;
    if (info) el.title = `${info.passed} passed · ${info.points} pts`;
    cal.appendChild(el);
  }
}

/* ---------- events ---------- */
document.querySelectorAll('.seg').forEach((b) =>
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
$('btn-progress').addEventListener('click', () => { calMonth = new Date(); calMonth.setDate(1); renderProgress(); show('progress'); });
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
  if (confirm('Reset all points, levels and days? This cannot be undone.')) {
    state = defaultState(); save(); renderProgress();
  }
});

// Keep the timer honest if the app is backgrounded and resumed.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && game?.endsAt && Date.now() >= game.endsAt) { game.timeUp = true; finishRound(); }
});

renderHome();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
