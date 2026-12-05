import './style.css';
import * as E from './engine';
import { CATEGORIES, ALL_ID } from './words';
import * as A from './audio';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const screens = ['menu', 'cats', 'setup', 'pass', 'game'];
function go(name: string) {
  for (const s of screens) $('s-' + s).hidden = s !== name;
  if (name === 'menu') refreshMenu();
}

// ---------- stats ----------
interface Stats { botPlayed: number; botWon: number; bestStreak: number; passPlayed: number }
const stats: Stats = { botPlayed: 0, botWon: 0, bestStreak: 0, passPlayed: 0, ...JSON.parse(localStorage.getItem('hangman.stats') || '{}') };
const saveStats = () => localStorage.setItem('hangman.stats', JSON.stringify(stats));
function refreshMenu() {
  const p = A.getPrefs();
  $('music-btn').setAttribute('aria-pressed', String(p.music)); $('sfx-btn').setAttribute('aria-pressed', String(p.sfx));
  const db = $('m-daily'); db.textContent = dly.doneOn === dnum() ? (dly.won ? 'Daily word ✓' : 'Daily word (played)') : 'Daily word';
  $('daily-streak').textContent = dly.streak && dailyLive() ? 'Daily streak: ' + dly.streak + ' day' + (dly.streak > 1 ? 's' : '') : '';
  $('records').innerHTML = stats.botPlayed ? `vs bot: ${stats.botWon}/${stats.botPlayed} saved · best streak ${stats.bestStreak}` : 'No games yet. Pick a mode!';
}

// ---------- snowman art (drawn for this game) ----------
// Each wrong guess is a "stage". Parameters ease toward the stage target so the snowman visibly sags.
type P = number[]; // sb, sm, sh, puddle, hat, arms, nose, face
const STAGES: P[] = [
  [1, 1, 1, .18, 0, 0, 0, 0], [1, 1, 1, .3, 1, 0, 0, 0], [.98, .95, 1, .45, 1, 1, 0, 0],
  [.9, .82, .88, .62, 1, 1, 0, 0], [.75, .62, .7, .78, 1, 1, 0, 0], [.5, .38, .48, .92, 1, 1, 1, 0], [.1, .08, .1, 1, 1, 1, 1, 1],
];
let cur: P = STAGES[0].slice(), target: P = STAGES[0], anim = 0;
const L = (a: number, b: number, t: number) => a + (b - a) * t;
function snowSvg(p: P, stage: number): string {
  const [sb, sm, sh, pud, hat, arms, nose, face] = p;
  const GY = 272;
  const bry = 61 * sb, brx = 62 * (1 + (1 - sb) * .35), bcy = GY - bry, bTop = GY - 2 * bry;
  const mry = 44 * sm, mrx = 46 * (1 + (1 - sm) * .35), mBot = bTop + 12, mcy = mBot - mry, mTop = mBot - 2 * mry;
  const hry = 32 * sh, hrx = 34 * (1 + (1 - sh) * .3), hBot = mTop + 10, hcy = hBot - hry, hTop = hBot - 2 * hry;
  const cx = 150, vis = 1 - face * .9;
  const ball = (cy: number, rx: number, ry: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sn)"/>`;
  const hatX = L(cx, 224, hat), hatY = L(hTop + 5, 256, hat), hatR = L(0, 28, hat);
  const eyeY = hcy - hry * .22, eyeOp = 1 - face;
  const mouthA = stage <= 2 ? 4 : stage <= 4 ? 0 : -4, mouthY = hcy + hry * .42;
  const noseX = L(cx, 96, nose), noseY = L(hcy + hry * .08, 266, nose), noseR = L(0, -12, nose);
  const armEnd = (side: number) => ({ x: L(cx + side * (mrx + 46), cx + side * 112, arms), y: L(mcy - 26 * sm, 264, arms) });
  const aL = armEnd(-1), aR = armEnd(1);
  const aSx = (side: number) => L(cx + side * (mrx - 4), cx + side * 66, arms), aSy = L(mcy - 4, 266, arms);
  let drops = '';
  for (let i = 0; i < Math.max(0, stage - 1); i++) drops += `<ellipse class="drop" style="animation-delay:${-i * .5}s" cx="${cx - 50 + i * 22}" cy="${GY - 18}" rx="3" ry="4.4" fill="#9fd4ff"/>`;
  return `<defs><radialGradient id="sn" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b6d0ee"/></radialGradient>
    <linearGradient id="pd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd4ff" stop-opacity=".85"/><stop offset="1" stop-color="#3a78c4" stop-opacity=".6"/></linearGradient></defs>
    <ellipse cx="${cx}" cy="${GY - 2}" rx="${40 + pud * 105}" ry="${5 + pud * 14}" fill="url(#pd)"/>
    <ellipse cx="${cx - 20 - pud * 20}" cy="${GY - 4}" rx="${14 + pud * 20}" ry="${2 + pud * 3}" fill="#fff" opacity=".25"/>
    <g opacity="${vis}">${ball(bcy, brx, bry)}${ball(mcy, mrx, mry)}${ball(hcy, hrx, hry)}</g>
    <g opacity="${vis}" fill="#1b2442"><circle cx="${cx}" cy="${mcy - 12 * sm}" r="${4 * sm}"/><circle cx="${cx}" cy="${mcy + 10 * sm}" r="${4 * sm}"/></g>
    <g stroke="#7a4a2a" stroke-width="5" stroke-linecap="round" fill="none"><path d="M${aSx(-1)} ${aSy} L${aL.x} ${aL.y} M${aL.x + 4} ${aL.y + 2} l-9 -8"/><path d="M${aSx(1)} ${aSy} L${aR.x} ${aR.y} M${aR.x - 4} ${aR.y + 2} l9 -8"/></g>
    <g opacity="${eyeOp}"><circle cx="${cx - 11 * sh}" cy="${eyeY}" r="${3.6 * sh + .5}" fill="#101a2e"/><circle cx="${cx + 11 * sh}" cy="${eyeY}" r="${3.6 * sh + .5}" fill="#101a2e"/>
      <path d="M${cx - 12 * sh} ${mouthY} Q${cx} ${mouthY + mouthA * 2} ${cx + 12 * sh} ${mouthY}" stroke="#101a2e" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g opacity="${face}"><circle cx="128" cy="${GY - 4}" r="3.6" fill="#101a2e"/><circle cx="176" cy="${GY - 3}" r="3.6" fill="#101a2e"/><circle cx="152" cy="${GY - 1}" r="3" fill="#101a2e"/></g>
    <g opacity="${vis}"><path d="M${cx - hrx * .9} ${hBot - 3} Q${cx} ${hBot + 8} ${cx + hrx * .9} ${hBot - 3}" stroke="#e0457b" stroke-width="${9 * Math.max(.5, sh)}" fill="none" stroke-linecap="round"/><path d="M${cx + hrx * .55} ${hBot + 3} l6 ${22 * sm} l10 -3 l-3 -${22 * sm}z" fill="#e0457b"/></g>
    <g transform="translate(${noseX} ${noseY}) rotate(${noseR})"><path d="M0 -3 L${24 * (1 - nose * .15)} 1 L0 5 Z" fill="#ff8a3d"/></g>
    <g transform="translate(${hatX} ${hatY}) rotate(${hatR})"><rect x="-26" y="-6" width="52" height="9" rx="4.5" fill="#1b2442"/><rect x="-17" y="-34" width="34" height="30" rx="6" fill="#1b2442"/><rect x="-17" y="-14" width="34" height="7" fill="#e0457b"/></g>
    ${drops}`;
}
const snowEl = $('snow') as unknown as SVGSVGElement;
function drawSnow() { snowEl.innerHTML = snowSvg(cur, stageNow); }
let stageNow = 0;
function setStage(n: number, instant = false) {
  stageNow = n; target = STAGES[n];
  $('stage').style.setProperty('--heat', String(n / 6));
  if (instant) { cur = target.slice(); drawSnow(); return; }
  cancelAnimationFrame(anim);
  const step = () => {
    let done = true;
    cur = cur.map((v, i) => { const d = target[i] - v; if (Math.abs(d) > 0.004) { done = false; return v + d * 0.14; } return target[i]; });
    drawSnow();
    if (!done) anim = requestAnimationFrame(step);
  };
  step();
}

// ---------- game ----------
type Mode = 'bot' | 'pass';
let mode: Mode = 'bot';
let g: E.Game = E.newGame('snowman');
let catId = ALL_ID, clue = '';
let streak = 0;
const pass = { setter: 1, scores: [0, 0], secret: '' };
const recentKey = (c: string) => `hangman.seen.${c}`;

function pickWord(c: string): string {
  const pool = c === ALL_ID ? CATEGORIES.flatMap(x => x.words) : CATEGORIES.find(x => x.id === c)!.words;
  let seen: string[] = JSON.parse(localStorage.getItem(recentKey(c)) || '[]');
  let fresh = pool.filter(w => !seen.includes(w));
  if (!fresh.length) { seen = []; fresh = pool; }
  const w = fresh[Math.floor(Math.random() * fresh.length)];
  localStorage.setItem(recentKey(c), JSON.stringify([...seen, w]));
  return w;
}

// ---------- daily word ----------
const dnum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
interface Daily { last: number; streak: number; doneOn: number; won: boolean }
const dly: Daily = { last: 0, streak: 0, doneOn: -1, won: false, ...JSON.parse(localStorage.getItem('hangman.daily') || '{}') };
let isDaily = false;
function dailyWord(): string {
  const pool = CATEGORIES.flatMap(x => x.words); let h = 2166136261 ^ dnum();
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519);
  return pool[(h >>> 0) % pool.length];
}
const dailyLive = () => dly.last === dnum() || dly.last === dnum() - 1;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const kb = $('kb');
for (const r of ROWS) {
  const row = document.createElement('div'); row.className = 'row';
  for (const ch of r) { const b = document.createElement('button'); b.className = 'key'; b.type = 'button'; b.textContent = ch; b.dataset.k = ch; b.setAttribute('aria-label', `Letter ${ch}`); row.appendChild(b); }
  kb.appendChild(row);
}
kb.addEventListener('click', ev => { const k = (ev.target as HTMLElement).closest('.key') as HTMLElement | null; if (k) press(k.dataset.k!); });

function startRound(word: string, label: string, clueText = '') {
  g = E.newGame(word); clue = clueText;
  $('g-cat').textContent = label;
  go('game'); hide('end');
  setStage(0, true);
  renderAll();
  $('g-msg').textContent = '';
}
function renderAll() {
  const w = $('word'); w.innerHTML = '';
  let grp: HTMLElement | null = null;
  E.mask(g, E.isLost(g)).forEach((c, i) => {
    if (c !== ' ' && !grp) { grp = document.createElement('span'); grp.className = 'wg'; w.appendChild(grp); }
    const s = document.createElement('span');
    s.className = 'slot' + (c === ' ' ? ' gap' : '') + (E.isLost(g) && !g.guessed.includes(g.word[i]) && c !== ' ' ? ' lost' : '');
    s.textContent = c === '_' ? '' : c === ' ' ? '' : c;
    (c === ' ' ? w : grp!).appendChild(s);
    if (c === ' ') grp = null;
  });
  document.querySelectorAll<HTMLElement>('.key').forEach(k => {
    const ch = k.dataset.k!, used = g.guessed.includes(ch);
    k.classList.toggle('hit', used && g.word.includes(ch)); k.classList.toggle('miss', used && !g.word.includes(ch));
    (k as HTMLButtonElement).disabled = used || E.isOver(g);
  });
  const m = $('g-melt'); m.innerHTML = '';
  for (let i = 0; i < E.MAX_MISS; i++) { const d = document.createElement('i'); if (i < g.miss) d.className = 'gone'; m.appendChild(d); }
  $('g-info').textContent = (clue ? `Clue: ${clue} · ` : '') + `${E.MAX_MISS - g.miss} melts left`;
  ($('hint-btn') as HTMLButtonElement).disabled = E.isOver(g) || g.miss >= E.MAX_MISS - 1;
}
function press(ch: string) {
  const r = E.guess(g, ch);
  if (r === 'ignored') return;
  if (r === 'hit') {
    A.sfx('hit', g.guessed.length);
    // pop the newly revealed slots
    renderAll();
    [...$('word').children].forEach((el, i) => { if (g.word[i] === ch) { el.classList.add('pop'); } });
  } else { A.sfx('miss'); setStage(g.miss); renderAll(); if (g.miss >= 2) setTimeout(() => A.sfx('drip'), 350); }
  if (E.isOver(g)) setTimeout(finish, E.isWon(g) ? 600 : 1100);
}
$('hint-btn').onclick = () => {
  unlockAudio();
  const l = E.hint(g); if (!l) return;
  A.sfx('hint'); setStage(g.miss); renderAll();
  $('g-msg').textContent = `Hint: there's a "${l.toUpperCase()}" in there. It cost a melt.`;
  if (E.isOver(g)) setTimeout(finish, 600);
};

function finish() {
  const won = E.isWon(g);
  if (isDaily && mode === 'bot' && dly.doneOn !== dnum()) {
    dly.doneOn = dnum(); dly.won = won;
    if (won) { dly.streak = dly.last === dnum() - 1 ? dly.streak + 1 : 1; dly.last = dnum(); } else dly.streak = 0;
    localStorage.setItem('hangman.daily', JSON.stringify(dly));
  }
  A.sfx(won ? 'win' : 'lose');
  renderAll();
  let title = '', text = '';
  if (mode === 'bot') {
    stats.botPlayed++;
    if (won) { stats.botWon++; streak++; stats.bestStreak = Math.max(stats.bestStreak, streak); title = 'Saved!'; text = `${g.miss} melt${g.miss === 1 ? '' : 's'} · streak ${streak}${streak === stats.bestStreak && streak > 1 ? ' (your best!)' : ''}`; }
    else { streak = 0; title = 'Puddle.'; text = 'The snowman melted. The word was:'; }
    saveStats();
    $('end-next').textContent = isDaily ? 'Play a random word' : 'Next word';
  } else {
    stats.passPlayed++; saveStats();
    const guesser = 3 - pass.setter;
    if (won) { pass.scores[guesser - 1]++; title = `Player ${guesser} saved him!`; } else { pass.scores[pass.setter - 1]++; title = `Player ${pass.setter} stumped them!`; }
    text = `Score: P1 ${pass.scores[0]} – P2 ${pass.scores[1]}`;
    $('end-next').textContent = `Swap: Player ${guesser} sets the word`;
  }
  $('end-title').textContent = title; $('end-text').textContent = text;
  $('end-word').textContent = won && mode === 'bot' ? '' : g.word;
  if (won && mode === 'pass') { $('end-text').textContent += ` · word: ${g.word}`; $('end-word').textContent = ''; }
  show('end');
}
$('end-next').onclick = () => {
  hide('end');
  if (mode === 'bot') { isDaily = false; nextBot(); } else { pass.setter = 3 - pass.setter; openSetup(); }
};
$('end-menu').onclick = () => { hide('end'); go('menu'); };

// ---------- menus ----------
function nextBot() {
  const c = CATEGORIES.find(x => x.id === catId);
  startRound(pickWord(catId), c ? `${c.icon} ${c.name}` : '🎲 Mixed bag');
}
$('m-bot').onclick = () => {
  unlockAudio(); A.sfx('click'); mode = 'bot'; isDaily = false;
  const box = $('cats'); box.innerHTML = '';
  const mk = (id: string, icon: string, name: string, n: number) => {
    const b = document.createElement('button'); b.className = 'cat-btn'; b.type = 'button'; b.dataset.cat = id;
    b.innerHTML = `<i>${icon}</i>${name}<small>${n} words</small>`; b.onclick = () => { A.sfx('click'); catId = id; streak = 0; nextBot(); };
    box.appendChild(b);
  };
  mk(ALL_ID, '🎲', 'Mixed bag', CATEGORIES.reduce((a, c) => a + c.words.length, 0));
  CATEGORIES.forEach(c => mk(c.id, c.icon, c.name, c.words.length));
  go('cats');
};
$('m-daily').onclick = () => {
  unlockAudio(); A.sfx('click'); mode = 'bot'; isDaily = true; streak = 0;
  startRound(dailyWord(), '📅 Daily word');
};
$('m-pass').onclick = () => { unlockAudio(); A.sfx('click'); mode = 'pass'; pass.setter = 1; pass.scores = [0, 0]; openSetup(); };
$('m-how').onclick = () => { A.sfx('click'); show('how'); };
document.querySelectorAll<HTMLElement>('[data-back]').forEach(b => (b.onclick = () => go(b.dataset.back!)));
$('g-menu').onclick = () => go('menu');
$('how-close').onclick = () => hide('how');
$('music-btn').onclick = () => { A.setMusic(!A.getPrefs().music); A.unlock(); refreshMenu(); };
$('sfx-btn').onclick = () => { A.setSfx(!A.getPrefs().sfx); refreshMenu(); };

const secret = $<HTMLInputElement>('secret'), clueIn = $<HTMLInputElement>('clue');
function openSetup() {
  secret.value = ''; clueIn.value = ''; secret.type = 'password'; $('peek').classList.remove('on');
  $('setup-err').textContent = '';
  $('setup-who').textContent = `Player ${pass.setter}: type a secret word or phrase for Player ${3 - pass.setter}. Don't let them peek!`;
  go('setup'); setTimeout(() => secret.focus(), 50);
}
$('peek').onclick = () => { const on = secret.type === 'password'; secret.type = on ? 'text' : 'password'; $('peek').classList.toggle('on', on); };
function lockIn() {
  const w = secret.value.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!E.validSecret(w)) { $('setup-err').textContent = 'Use 3 to 28 letters (spaces are fine, no numbers or symbols).'; return; }
  pass.secret = w; clue = clueIn.value.trim();
  secret.value = ''; secret.type = 'password'; secret.blur();
  $('pass-text').textContent = `Player ${3 - pass.setter}, you're up. Player ${pass.setter}, look away!`;
  go('pass');
}
$('setup-go').onclick = lockIn;
[secret, clueIn].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') lockIn(); }));
$('pass-go').onclick = () => { A.sfx('click'); startRound(pass.secret, `Player ${3 - pass.setter} guessing`, clue); };

const show = (id: string) => { $(id).hidden = false; };
const hide = (id: string) => { $(id).hidden = true; };
let audioOn = false;
function unlockAudio() { if (audioOn) return; audioOn = true; A.unlock(); }
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'Escape') { if (!$('how').hidden) hide('how'); else if (!$('end').hidden) { hide('end'); go('menu'); } else go($('s-menu').hidden ? 'menu' : 'menu'); return; }
  if ($('s-game').hidden || !$('end').hidden || !$('how').hidden) return;
  if (/^[a-zA-Z]$/.test(ev.key)) { unlockAudio(); press(ev.key); }
});

// ---------- boot ----------
go('menu'); setStage(0, true);
(window as unknown as Record<string, unknown>).__hm = { get game() { return g; }, peek: () => g.word, press, E };
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
