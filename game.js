'use strict';
const $ = s => document.querySelector(s);
const ROUNDS = ['L', 'N', 'L', 'N', 'L', 'N'];
const VOW = { A: 12, E: 13, I: 6, O: 9, U: 3 };
const CON = { B: 2, C: 5, D: 5, F: 1, G: 2, H: 2, J: 1, L: 5, M: 3, N: 5, 'Ñ': 1, P: 3, Q: 1, R: 6, S: 7, T: 4, V: 1, X: 1, Y: 1, Z: 1 };
const BIG = [25, 50, 75, 100];
const LEVELS = {
  kids: { name: 'Niños', n: 8, min: 2, ltime: 90, nn: 4, bigOpts: [0], ntime: 120, tmin: 10, tmax: 99,
    tiers: [[0, 10], [2, 7], [5, 5]], con: 'BCDFGHLMNPRST' },
  adults: { name: 'Adultos', n: 10, min: 3, ltime: 45, nn: 6, bigOpts: [0, 1, 2, 3, 4], ntime: 90, tmin: 101, tmax: 999,
    tiers: [[0, 10], [5, 7], [10, 5]], con: null }
};
let level = 'adults';
try { level = localStorage.getItem('cyl-level') || 'adults'; } catch (e) {}
if (!LEVELS[level]) level = 'adults';
const cfg = () => LEVELS[level];
function getVow() {
  const c = cfg(); let v = 0;
  try { v = +localStorage.getItem('cyl-vow-' + level); } catch (e) {}
  if (!v) v = Math.round(c.n * .4);
  return Math.min(c.n - c.min, Math.max(c.min, v));
}
function setVow(v) { try { localStorage.setItem('cyl-vow-' + level, v); } catch (e) {} }

let game = { round: 0, score: 0 };
let timer = null;

function bag(counts) { return Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k)); }
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
}
function header() {
  $('#hRound').textContent = game.round < ROUNDS.length && game.started
    ? `${cfg().name} · Ronda ${game.round + 1}/${ROUNDS.length} · ${ROUNDS[game.round] === 'L' ? 'Letras' : 'Cifras'}` : '';
  $('#hScore').textContent = game.started ? `Puntos: ${game.score}` : '';
}
function loadBest() { try { return +localStorage.getItem('cyl-best-' + level) || 0; } catch (e) { return 0; } }
function saveBest(v) { try { localStorage.setItem('cyl-best-' + level, v); } catch (e) {} }

function startTimer(sec, barSel, timeSel, onEnd) {
  stopTimer();
  const bar = $(barSel), lab = $(timeSel), box = bar.parentElement;
  let left = sec;
  box.classList.remove('low');
  bar.style.transition = 'none'; bar.style.width = '100%';
  requestAnimationFrame(() => { bar.style.transition = ''; });
  lab.textContent = left + ' s';
  timer = setInterval(() => {
    left--;
    bar.style.width = (left / sec * 100) + '%';
    lab.textContent = left + ' s';
    if (left <= 10) box.classList.add('low');
    if (left <= 0) { stopTimer(); onEnd(); }
  }, 1000);
}
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

/* ---------- LETRAS ---------- */
let L = null;
function nextRound() {
  header();
  if (game.round >= ROUNDS.length) return finish();
  ROUNDS[game.round] === 'L' ? letterPick() : numberPick();
}
function letterPick() {
  const c = cfg().con ? Object.fromEntries(Object.entries(CON).filter(([k]) => cfg().con.includes(k))) : CON;
  L = { letters: [], v: bag(VOW), c: bag(c), word: [] };
  $('#lHelp').textContent = `Elige ${cfg().n} letras (${getVow()} vocales y ${cfg().n - getVow()} consonantes).`;
  renderPick(); show('lPick');
}
function renderPick() {
  const n = cfg().n, mv = getVow(), mc = n - mv;
  const nv = L.letters.filter(x => 'AEIOU'.includes(x)).length, nc = L.letters.length - nv;
  $('#lSlots').innerHTML = Array.from({ length: n }, (_, i) =>
    L.letters[i] ? `<div class="slot f">${L.letters[i]}</div>` : '<div class="slot"></div>').join('');
  const full = L.letters.length >= n;
  $('#bVowel').disabled = full || nv >= mv;
  $('#bCons').disabled = full || nc >= mc;
  $('#lGo').disabled = !full;
}
function draw(kind) {
  const pool = kind === 'v' ? L.v : L.c;
  const i = Math.floor(Math.random() * pool.length);
  L.letters.push(pool.splice(i, 1)[0]);
  renderPick();
}
$('#bVowel').onclick = () => draw('v');
$('#bCons').onclick = () => draw('c');
$('#lGo').onclick = () => {
  L.used = L.letters.map(() => false); L.word = [];
  renderLetters(); show('lPlay');
  startTimer(cfg().ltime, '#lBar', '#lTime', lettersDone);
};
function renderLetters() {
  $('#lTiles').innerHTML = L.letters.map((c, i) =>
    `<button class="tile" data-i="${i}" ${L.used[i] ? 'disabled' : ''}>${c}</button>`).join('');
  $('#lWord').innerHTML = L.word.map(i => `<span>${L.letters[i]}</span>`).join('') || '<small style="color:#9fc4b4;font-size:16px;letter-spacing:0">Toca las letras</small>';
}
function addLetter(i) { if (!L.used[i]) { L.used[i] = true; L.word.push(i); renderLetters(); } }
$('#lTiles').onclick = e => { const b = e.target.closest('.tile'); if (b) addLetter(+b.dataset.i); };
$('#lBack').onclick = () => { const i = L.word.pop(); if (i !== undefined) { L.used[i] = false; renderLetters(); } };
$('#lClear').onclick = () => { L.word = []; L.used = L.letters.map(() => false); renderLetters(); };
$('#lDone').onclick = () => { stopTimer(); lettersDone(); };
document.addEventListener('keydown', e => {
  if (!$('#lPlay').classList.contains('on')) return;
  if (e.key === 'Backspace') return $('#lBack').click();
  if (e.key === 'Enter') return $('#lDone').click();
  const k = e.key.toUpperCase();
  const i = L.letters.findIndex((c, j) => c === k && !L.used[j]);
  if (i >= 0) addLetter(i);
});
function lettersDone() {
  const w = L.word.map(i => L.letters[i]).join('');
  L.final = w;
  L.pts = w.length === cfg().n ? 2 * w.length : w.length;
  $('#lResWord').textContent = w || '—';
  $('#lResInfo').textContent = w ? `${w.length} letras: ${L.pts} puntos si existe.` : 'No has formado ninguna palabra: 0 puntos.';
  const rae = $('#lRae');
  rae.style.display = w ? '' : 'none';
  rae.href = 'https://dle.rae.es/' + encodeURIComponent(w.toLowerCase());
  show('lRes');
}
$('#lOk').onclick = () => { game.score += L.final ? L.pts : 0; game.round++; nextRound(); };
$('#lNo').onclick = () => { game.round++; nextRound(); };

/* ---------- CIFRAS ---------- */
let N = null;
function numberPick() {
  if (cfg().bigOpts.length === 1) return pickNumbers(cfg().bigOpts[0]);
  $('#nChoose').innerHTML = cfg().bigOpts.map(n => `<button class="big" data-n="${n}">${n}</button>`).join('');
  show('nPick');
}
$('#nChoose').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  pickNumbers(+b.dataset.n);
};
function pickNumbers(nb) {
  const big = BIG.slice().sort(() => Math.random() - .5).slice(0, nb);
  const smallPool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort(() => Math.random() - .5);
  const nums = big.concat(smallPool.slice(0, cfg().nn - nb));
  $('#nChoose').innerHTML = '<p>Mezclando…</p>';
  show('nPick');
  setTimeout(() => startNumbers(nums), 30);
}
function solveAll(nums) {
  const reach = new Map();
  const rec = items => {
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      let a = items[i], b = items[j];
      if (a.v < b.v) { const t = a; a = b; b = t; }
      const rest = items.filter((_, k) => k !== i && k !== j);
      const tryOp = (v, op) => {
        const n = { v, a, b, op };
        if (!reach.has(v)) reach.set(v, n);
        if (rest.length) rec(rest.concat(n));
      };
      tryOp(a.v + b.v, '+');
      if (a.v !== b.v) tryOp(a.v - b.v, '−');
      if (b.v !== 1) { tryOp(a.v * b.v, '×'); if (a.v % b.v === 0) tryOp(a.v / b.v, '÷'); }
    }
  };
  rec(nums.map(v => ({ v })));
  return reach;
}
function stepsOf(n, out = []) {
  if (n.op) { stepsOf(n.a, out); stepsOf(n.b, out); out.push(`${n.a.v} ${n.op} ${n.b.v} = ${n.v}`); }
  return out;
}
function startNumbers(nums) {
  const reach = solveAll(nums);
  const c = cfg();
  const cand = [...reach.keys()].filter(v => v >= c.tmin && v <= c.tmax);
  const target = cand.length ? cand[Math.floor(Math.random() * cand.length)] : c.tmin + Math.floor(Math.random() * (c.tmax - c.tmin));
  N = { nums, target, reach, items: nums.map(v => ({ v })), sel: null, op: null, hist: [], log: [], best: null };
  N.items.forEach(considerBest);
  $('#nTarget').textContent = target;
  $('#nOps').innerHTML = ['+', '−', '×', '÷'].map(o => `<button data-op="${o}">${o}</button>`).join('');
  $('#nMsg').textContent = '';
  renderNums(); show('nPlay');
  startTimer(c.ntime, '#nBar', '#nTime', numbersDone);
}
function considerBest(it) {
  if (!N.best || Math.abs(it.v - N.target) < Math.abs(N.best.v - N.target)) N.best = it;
}
function renderNums() {
  $('#nTiles').innerHTML = N.items.map((it, i) =>
    `<button class="tile num ${N.sel === i ? 'sel' : ''} ${it.op ? 'new' : ''}" data-i="${i}">${it.v}</button>`).join('');
  document.querySelectorAll('#nOps button').forEach(b => b.classList.toggle('sel', b.dataset.op === N.op));
  $('#nLog').innerHTML = N.log.join('<br>');
  $('#nUndo').disabled = !N.hist.length;
}
$('#nTiles').onclick = e => {
  const b = e.target.closest('.tile'); if (!b) return;
  const i = +b.dataset.i; $('#nMsg').textContent = '';
  if (N.sel === null || N.op === null) { N.sel = N.sel === i ? null : i; return renderNums(); }
  if (i === N.sel) return;
  let x = N.items[N.sel], y = N.items[i];
  if (x.v < y.v) { const t = x; x = y; y = t; }
  let v;
  if (N.op === '+') v = x.v + y.v;
  else if (N.op === '−') v = x.v - y.v;
  else if (N.op === '×') v = x.v * y.v;
  else { if (x.v % y.v) { $('#nMsg').textContent = 'La división no es exacta.'; return; } v = x.v / y.v; }
  if (v <= 0) { $('#nMsg').textContent = 'El resultado no puede ser 0.'; return; }
  N.hist.push({ items: N.items, log: N.log, best: N.best });
  const node = { v, a: x, b: y, op: N.op };
  N.items = N.items.filter((_, k) => k !== N.sel && k !== i).concat(node);
  N.log = N.log.concat(`${x.v} ${N.op} ${y.v} = ${v}`);
  N.sel = null; N.op = null;
  considerBest(node);
  renderNums();
  if (v === N.target) { stopTimer(); setTimeout(numbersDone, 400); }
};
$('#nOps').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (N.sel === null) { $('#nMsg').textContent = 'Primero toca un número.'; return; }
  N.op = N.op === b.dataset.op ? null : b.dataset.op; $('#nMsg').textContent = ''; renderNums();
};
$('#nUndo').onclick = () => {
  const h = N.hist.pop(); if (!h) return;
  N.items = h.items; N.log = h.log; N.best = h.best; N.sel = null; N.op = null; renderNums();
};
$('#nDone').onclick = () => { stopTimer(); numbersDone(); };
function numbersDone() {
  const d = Math.abs(N.best.v - N.target);
  const t = cfg().tiers.find(([max]) => d <= max);
  const pts = t ? t[1] : 0;
  game.score += pts;
  $('#nrTarget').textContent = N.target;
  $('#nrBest').textContent = N.best.v;
  $('#nrInfo').textContent = d === 0 ? '¡Exacto! +10 puntos.' : `Te has quedado a ${d}: +${pts} puntos.`;
  $('#nrSol').innerHTML = '';
  $('#nrShow').style.display = '';
  header(); show('nRes');
}
$('#nrShow').onclick = () => {
  const n = N.reach.get(N.target);
  $('#nrSol').innerHTML = n ? stepsOf(n).join('<br>') : 'No hay solución exacta con estos números.';
  $('#nrShow').style.display = 'none';
};
$('#nrNext').onclick = () => { game.round++; nextRound(); };

/* ---------- FIN / INICIO ---------- */
function finish() {
  const best = loadBest();
  $('#fScore').textContent = game.score;
  const max = 3 * 2 * cfg().n + 3 * 10;
  let msg = `Máximo posible: ${max}.`;
  if (game.score > best) { saveBest(game.score); msg += ' ¡Nuevo récord!'; }
  else msg += ` Tu récord: ${best}.`;
  $('#fInfo').textContent = msg;
  game.started = false; header(); show('fin');
}
function renderHome() {
  document.querySelectorAll('#levels button').forEach(b => b.classList.toggle('sel', b.dataset.lv === level));
  const c = cfg();
  $('#rules').innerHTML = `<li><b>Letras:</b> elige ${c.n} letras y forma la palabra más larga (${c.ltime} s). 1 punto por letra, el doble si usas las ${c.n}.</li>` +
    `<li><b>Cifras:</b> llega al número objetivo (${c.tmin}-${c.tmax}) con ${c.nn} números y + − × ÷ (${c.ntime} s). 10 puntos si lo clavas, ${c.tiers[1][1]} si te quedas a ${c.tiers[1][0]} o menos, ${c.tiers[2][1]} a ${c.tiers[2][0]}.</li>`;
  $('#vNum').textContent = getVow(); $('#cNum').textContent = c.n - getVow();
  $('#vMinus').disabled = getVow() <= c.min; $('#vPlus').disabled = getVow() >= c.n - c.min;
  const b = loadBest();
  $('#best').textContent = b ? `Tu récord (${c.name}): ${b} puntos` : '';
}
$('#levels').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  level = b.dataset.lv;
  try { localStorage.setItem('cyl-level', level); } catch (err) {}
  renderHome();
};
$('#vMinus').onclick = () => { setVow(getVow() - 1); renderHome(); };
$('#vPlus').onclick = () => { setVow(getVow() + 1); renderHome(); };
function home() {
  game = { round: 0, score: 0, started: false }; header(); renderHome(); show('home');
}
$('#start').onclick = () => { game = { round: 0, score: 0, started: true }; nextRound(); };
$('#again').onclick = home;
home();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
