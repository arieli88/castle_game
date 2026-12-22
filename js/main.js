// Screen flow: start -> nickname & character -> game -> results + leaderboard.
import { Game, RESCUE_NAME } from './game.js';
import { createInput } from './input.js';
import { initAudio, sfx, playMusic, toggleMute, isMuted } from './audio.js';
import { online, cleanNickname, signIn, saveScore, topScores, myRank } from './firebase.js';
import { HEROES, drawPerson, heroPose } from './art.js';
import { LEVELS } from './levels.js';

const $ = (s) => document.querySelector(s);
const input = createInput(document);
const game = new Game($('#game'), input, { onEnd, onPause: (v) => ($('#pause').hidden = !v) });

const prefs = {
  hero: localStorage.getItem('castle-hero') || 'boy',
  rescue: localStorage.getItem('castle-rescue') || 'princess',
  nickname: localStorage.getItem('castle-nick') || '',
};
let lastEntry = null;

function show(id) {
  document.querySelectorAll('.screen').forEach((s) => (s.hidden = s.id !== id));
  document.body.classList.toggle('playing', id === null);
  if (id === 'login') previewLoop();
}
function menuSound() { initAudio(); if (!game.running) playMusic('menu'); }

// touch devices get on-screen buttons
const markTouch = () => document.body.classList.add('touch');
if (matchMedia('(pointer: coarse)').matches) markTouch();
addEventListener('touchstart', markTouch, { once: true, passive: true });

$('#mode-note').textContent = online ? '' : 'Firebase עוד לא מחובר: לוח המובילים נשמר רק בדפדפן הזה.';
$('#go-login').addEventListener('click', () => { menuSound(); show('login'); $('#nick').focus(); });
$('#go-board').addEventListener('click', () => { menuSound(); show('board'); renderBoard($('#board-list')); });
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { menuSound(); show('start'); }));

// ---------- login ----------
$('#nick').value = prefs.nickname;
document.querySelector(`input[name=hero][value=${prefs.hero}]`).checked = true;
document.querySelector(`input[name=rescue][value=${prefs.rescue}]`).checked = true;

let previewing = false;
function previewLoop() {
  if (previewing) return;
  previewing = true;
  const canvases = [...document.querySelectorAll('canvas[data-hero]')];
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvases.forEach((c) => { c.width = 150 * dpr; c.height = 170 * dpr; });
  const tick = (now) => {
    if ($('#login').hidden) { previewing = false; return; }
    const t = now / 1000;
    canvases.forEach((c) => {
      const ctx = c.getContext('2d'), key = c.dataset.hero, sel = document.querySelector(`input[name=hero][value=${key}]`).checked;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, 150, 170);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(75, 158, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
      drawPerson(ctx, 72, 156, 1, HEROES[key], heroPose(sel ? 'cheer' : 'idle', 0, t), { t, s: 1.45, expression: sel ? 'wow' : 'happy', blink: t % 3.3 < 0.12 });
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  initAudio();
  const nick = cleanNickname($('#nick').value);
  const err = $('#login-error');
  if (!nick) { err.textContent = 'הכינוי צריך להיות באורך 2 עד 16 תווים.'; $('#nick').focus(); return; }
  err.textContent = '';
  prefs.nickname = nick;
  prefs.hero = document.querySelector('input[name=hero]:checked').value;
  prefs.rescue = document.querySelector('input[name=rescue]:checked').value;
  localStorage.setItem('castle-nick', nick); localStorage.setItem('castle-hero', prefs.hero); localStorage.setItem('castle-rescue', prefs.rescue);
  const btn = $('#start-btn');
  btn.disabled = true; btn.textContent = 'מתחברים…';
  try { await withTimeout(signIn(), 8000); }
  catch (ex) { console.warn('sign-in failed', ex); }
  btn.disabled = false; btn.textContent = 'מתחילים לשחק';
  startGame();
});

function startGame() {
  show(null);
  sfx('start');
  if (document.body.classList.contains('touch')) {
    document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
  // dev only: http://localhost:5173/?level=2 starts at level 2 (ignored on the hosted site)
  const dev = location.hostname === 'localhost' ? Number(new URLSearchParams(location.search).get('level')) : 0;
  const level = Number.isInteger(dev) && dev >= 1 && dev <= LEVELS.length ? dev - 1 : 0;
  requestAnimationFrame(() => { game.resize(); game.start(prefs.hero, prefs.rescue, level, document.body.classList.contains('touch')); });
}

// ---------- in game ----------
// Ctrl+W (Ctrl shoots, W aims up) closes the tab and a page can't block it; ask before leaving instead
addEventListener('beforeunload', (e) => { if (game.running) { e.preventDefault(); e.returnValue = ''; } });
const muteBtn = $('#btn-mute');
const syncMute = () => { muteBtn.textContent = isMuted() ? '🔇' : '🔊'; muteBtn.setAttribute('aria-label', isMuted() ? 'הפעלת סאונד' : 'השתקה'); };
syncMute();
muteBtn.addEventListener('click', () => { initAudio(); toggleMute(); syncMute(); muteBtn.blur(); });
$('#btn-pause').addEventListener('click', (e) => { game.setPaused(true); e.currentTarget.blur(); });
$('#resume').addEventListener('click', () => game.setPaused(false));
$('#quit').addEventListener('click', () => { game.quit(); $('#pause').hidden = true; show('start'); playMusic('menu'); });
// cheats: press = (or +) and - (together or one after the other), then within 2 s a top-row digit:
// 1-6 jumps to that level, 0 toggles god mode. Key repeat keeps held keys fresh.
const cheatT = { plus: -1e9, minus: -1e9 };
addEventListener('keydown', (e) => {
  const now = performance.now();
  // e.code is the key's position, e.key the character: check both so any layout or keyboard works
  if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '=' || e.key === '+') cheatT.plus = now;
  else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') cheatT.minus = now;
  if (!game.running || e.repeat || now - cheatT.plus > 2000 || now - cheatT.minus > 2000) return;
  const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : null);
  if (!d) return;
  cheatT.plus = cheatT.minus = -1e9;
  if (d === '0') game.toggleGod();
  else if (d >= '1' && Number(d) <= LEVELS.length) game.skipTo(Number(d) - 1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && game.running) game.setPaused(true); });

// ---------- results ----------
async function onEnd({ win, score, level, hero, cheated }) {
  show('over');
  playMusic('menu');
  $('#over-title').textContent = win ? `קיבלתם את הדיפלומה! 🎓 והצלתם את ${RESCUE_NAME[prefs.rescue]}` : `נגמרו החיים בשלב ${level}`;
  $('#over-score').textContent = score.toLocaleString('en-US');
  const status = $('#over-status');
  lastEntry = { nickname: prefs.nickname, score, level, hero };
  if (cheated) { status.textContent = 'שיחקתם עם צ׳יטים, אז התוצאה לא נשמרה.'; renderBoard($('#over-board'), lastEntry); return; }
  status.textContent = 'שומרים את התוצאה…';
  try {
    await withTimeout(saveScore(lastEntry), 10000);
    status.textContent = online ? 'התוצאה נשמרה בלוח המובילים.' : 'התוצאה נשמרה בדפדפן הזה.';
  } catch (ex) {
    console.warn('save failed', ex);
    status.textContent = 'לא הצלחנו לשמור את התוצאה. בדקו את החיבור לאינטרנט.';
  }
  renderBoard($('#over-board'), lastEntry);
}
$('#again').addEventListener('click', () => { initAudio(); startGame(); });

async function renderBoard(el, mine) {
  el.replaceChildren(Object.assign(document.createElement('li'), { className: 'empty', textContent: 'טוען…' }));
  let list;
  try { list = await withTimeout(topScores(10), 10000); }
  catch (ex) { console.warn(ex); el.firstChild.textContent = 'לא הצלחנו לטעון את לוח המובילים.'; return; }
  el.replaceChildren();
  if (!list.length) { el.append(Object.assign(document.createElement('li'), { className: 'empty', textContent: 'עדיין אין תוצאות. היו הראשונים!' })); return; }
  let marked = false;
  list.forEach((r, i) => {
    const li = document.createElement('li');
    if (mine && !marked && r.nickname === mine.nickname) { li.className = 'mine'; marked = true; }
    const cell = (cls, text) => Object.assign(document.createElement('span'), { className: cls, textContent: text });
    li.append(cell('rank', String(i + 1)), cell('name', r.nickname), cell('lvl', `שלב ${r.level}${r.level >= LEVELS.length ? ' 🏰' : ''}`), cell('pts', Number(r.score).toLocaleString('en-US')));
    el.append(li);
  });
  // players outside the top list see their place in a badge above the table
  const badge = el.previousElementSibling;
  badge.hidden = true;
  try {
    const r = prefs.nickname && (await withTimeout(myRank(prefs.nickname), 8000));
    if (r && r.rank > list.length) { badge.textContent = `המקום שלך: ${r.rank} מתוך ${r.total}`; badge.hidden = false; }
  } catch (ex) { console.warn('rank failed', ex); }
}

show('start');
