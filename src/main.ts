import './style.css';
import * as E from './engine';
import { CATEGORIES, ALL_ID } from './words';
import * as A from './audio';
import * as S from './save';
import * as R from './run';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const screens = ['menu', 'cats', 'setup', 'pass', 'game'];
function go(name: string) {
  for (const s of screens) $('s-' + s).hidden = s !== name;
  if (name !== 'game') { stopSpeed(); saying = null; }
  if (name === 'menu') refreshMenu();
}

// ---------- stats ----------
interface Stats { botPlayed: number; botWon: number; bestStreak: number; passPlayed: number }
const stats: Stats = S.readJson('hangman.stats', { botPlayed: 0, botWon: 0, bestStreak: 0, passPlayed: 0 });
const saveStats = () => S.setItem('hangman.stats', JSON.stringify(stats));
function refreshMenu() {
  const p = A.getPrefs();
  $('music-btn').setAttribute('aria-pressed', String(p.music)); $('sfx-btn').setAttribute('aria-pressed', String(p.sfx));
  const db = $('m-daily'); db.textContent = dly.doneOn === dnum() ? (dly.won ? 'Daily word ✓' : 'Daily word (played)') : 'Daily word';
  $('daily-streak').textContent = dly.streak && dailyLive() ? 'Daily streak: ' + dly.streak + ' day' + (dly.streak > 1 ? 's' : '') : '';
  const saved = R.readRun(S.getItem(RUN));
  $('m-run').innerHTML = saved ? `Carry on <small>word ${saved.saved + 1}</small>` : `Play <small>save ${R.GOAL} words</small>`;
  $('hard-btn').setAttribute('aria-pressed', String(hard));
  $('records').textContent = [extra.runBest ? `Best winter: ${extra.runBest} word${extra.runBest > 1 ? 's' : ''}` : '', stats.botPlayed ? `One word: ${stats.botWon}/${stats.botPlayed} saved · best streak ${stats.bestStreak}` : ''].filter(Boolean).join(' · ');
}

// ---------- per-category wins, hard mode, speed best (extra keys; the old ones are untouched) ----------
const catWins: Record<string, number> = S.readJson('hangman.catwins', {});
const extra = S.readJson('hangman.extra', { hardWins: 0, speedBest: 0, speedRuns: 0, runBest: 0, runs: 0, runWins: 0 });
const saveExtra = () => { S.setItem('hangman.catwins', JSON.stringify(catWins)); S.setItem('hangman.extra', JSON.stringify(extra)); };
let hard = S.getItem('hangman.hard') === '1';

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
    <g transform="translate(${hatX} ${hatY}) rotate(${hatR})"><rect x="-26" y="-6" width="52" height="9" rx="4.5" fill="#3d4b80"/><rect x="-17" y="-34" width="34" height="30" rx="6" fill="#3d4b80"/><rect x="-17" y="-14" width="34" height="7" fill="#e0457b"/></g>
    ${drops}`;
}
const snowEl = $('snow') as unknown as SVGSVGElement;
function drawSnow() { snowEl.innerHTML = snowSvg(cur, stageNow); }
let stageNow = 0;
/** `n` may fall between two stages when only the snowman's size differs between them. */
function setStage(n: number, instant = false) {
  const lo = Math.floor(n); stageNow = Math.round(n); target = n === lo ? STAGES[n] : STAGES[lo].map((v, i) => L(v, STAGES[lo + 1][i], n - lo));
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
type Mode = 'bot' | 'pass' | 'speed' | 'run';
let mode: Mode = 'bot';
let g: E.Game = E.newGame('snowman');
let catId = ALL_ID, clue = '';
let streak = 0;
const pass = { setter: 1, scores: [0, 0], secret: '' };
const recentKey = (c: string) => `hangman.seen.${c}`;

function pickWord(c: string): string {
  const pool = c === ALL_ID ? CATEGORIES.flatMap(x => x.words) : CATEGORIES.find(x => x.id === c)!.words;
  let seen: string[] = [];
  try { seen = JSON.parse(S.getItem(recentKey(c)) || '[]'); } catch { /* start the list again */ }
  let fresh = pool.filter(w => !seen.includes(w));
  if (!fresh.length) { seen = []; fresh = pool; }
  const w = fresh[Math.floor(Math.random() * fresh.length)];
  S.setItem(recentKey(c), JSON.stringify([...seen, w]));
  return w;
}

// ---------- daily word ----------
const dnum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const dly: S.Daily = S.readJson('hangman.daily', { last: 0, streak: 0, doneOn: -1, won: false });
let isDaily = false, day = 0; // day: when this daily was started, which may be before midnight
function dailyWord(): string {
  const pool = CATEGORIES.flatMap(x => x.words); let h = 2166136261 ^ day;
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

const hardNow = () => hard && mode === 'bot';
function startRound(word: string, label: string, clueText = '') {
  g = hardNow() ? E.newGame(word, E.HARD_MISS, true) : E.newGame(word, E.MAX_MISS, mode === 'speed');
  clue = clueText;
  ($('hint-btn').parentElement as HTMLElement).hidden = g.noHints;
  $('g-cat').textContent = label;
  runUi(false); go('game'); hide('end');
  setStage(0, true);
  renderAll();
  $('g-msg').textContent = '';
}
function renderAll() {
  const w = $('word'); w.innerHTML = '';
  let grp: HTMLElement | null = null;
  let gapNo = 0;
  E.mask(g, E.isLost(g)).forEach((c, i) => {
    if (c !== ' ' && !grp) { grp = document.createElement('span'); grp.className = 'wg'; w.appendChild(grp); }
    const s = document.createElement('span');
    s.className = 'slot' + (c === ' ' ? ' gap' : '') + (E.isLost(g) && !g.guessed.includes(g.word[i]) && c !== ' ' ? ' lost' : '');
    s.textContent = c === '_' ? '' : c === ' ' ? '' : c;
    if (c === '_' && saying !== null) { s.textContent = saying[gapNo] || ''; s.classList.add('try'); if (gapNo === saying.length) s.classList.add('at'); gapNo++; }
    (c === ' ' ? w : grp!).appendChild(s);
    if (c === ' ') grp = null;
  });
  document.querySelectorAll<HTMLElement>('.key').forEach(k => {
    const ch = k.dataset.k!, used = g.guessed.includes(ch);
    k.classList.toggle('hit', used && g.word.includes(ch)); k.classList.toggle('miss', used && !g.word.includes(ch));
    (k as HTMLButtonElement).disabled = used || E.isOver(g);
  });
  const m = $('g-melt'); m.innerHTML = '';
  for (let i = 0; i < g.max; i++) { const d = document.createElement('i'); if (i < g.miss) d.className = 'gone'; m.appendChild(d); }
  infoText();
  ($('hint-btn') as HTMLButtonElement).disabled = g.noHints || E.isOver(g) || g.miss >= g.max - 1;
  if (mode === 'run') runTools();
  saveRound();
}
// ---------- the round in progress survives a reload (bot and daily games) ----------
function saveRound() {
  if (mode === 'run') { saveRun(); return; }
  if (mode === 'bot') S.saveRound({ g, catId, isDaily, streak, day, label: $('g-cat').textContent || '' }, E.isOver(g));
  if (mode === 'bot') S.setItem(LAST, 'bot');
}
function resumeRound(r: S.Round) {
  mode = 'bot'; catId = r.catId; isDaily = r.isDaily; day = r.day; streak = r.streak; g = r.g; clue = '';
  ($('hint-btn').parentElement as HTMLElement).hidden = g.noHints;
  $('g-cat').textContent = r.label;
  runUi(false); go('game'); hide('end');
  setStage(E.stageFor(g), true);
  renderAll();
  $('g-msg').textContent = '';
}
function infoText() {
  if (mode === 'run') { const c = CATEGORIES.find(x => x.id === run?.card?.cat); $('g-info').textContent = (c ? `${c.icon} ${c.name} · ` : '') + `${g.max - g.miss} melts left`; return; }
  const melts = `${g.max - g.miss} melts left` + (g.max < E.MAX_MISS && mode === 'bot' ? ' · Hard' : '');
  $('g-info').textContent = mode === 'speed' ? `⏱ ${speed.left}s · solved ${speed.score} · ${melts}` : (clue ? `Clue: ${clue} · ` : '') + melts;
  $('g-info').classList.toggle('timer-low', mode === 'speed' && speed.left <= 10);
}
// ---------- win celebration ----------
function burst(big = true) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'burst';
  const n = big ? 38 : 16, marks = ['❄', '✦', '❅', '✧', '✶'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 130, sp = document.createElement('span');
    sp.textContent = marks[i % marks.length]; if (i % 5 === 3) sp.className = 'gold';
    sp.style.cssText = `--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r - 30}px;--rot:${(Math.random() - .5) * 540}deg;--sz:${12 + Math.random() * 20}px;--dl:${Math.random() * .25}s`;
    box.appendChild(sp);
  }
  $('stage').appendChild(box); setTimeout(() => box.remove(), 2000);
}

// ---------- speed round ----------
const speed = { on: false, end: 0, left: 60, score: 0, tok: 0, timer: 0 };
function stopSpeed() { speed.on = false; speed.tok++; clearInterval(speed.timer); }
function startSpeed() {
  stopSpeed(); mode = 'speed'; isDaily = false; streak = 0;
  speed.on = true; speed.score = 0; speed.left = 60; speed.end = Date.now() + 60000;
  nextSpeedWord();
  speed.timer = window.setInterval(() => {
    speed.left = Math.max(0, Math.ceil((speed.end - Date.now()) / 1000));
    infoText(); if (speed.left <= 0) endSpeed();
  }, 200);
}
function nextSpeedWord() { startRound(pickWord(ALL_ID), '⚡ Speed round'); }
function speedAfter() {
  const won = E.isWon(g), tok = speed.tok;
  if (won) { speed.score++; A.sfx('win'); burst(false); } else A.sfx('lose');
  renderAll();
  setTimeout(() => { if (speed.on && tok === speed.tok) nextSpeedWord(); }, won ? 500 : 900);
}
function endSpeed() {
  if (!speed.on) return;
  stopSpeed(); infoText();
  extra.speedRuns++; const best = speed.score > extra.speedBest; if (best) extra.speedBest = speed.score; saveExtra();
  A.sfx(speed.score ? 'win' : 'lose');
  $('end-title').textContent = "Time's up!";
  $('end-text').textContent = `Score: ${speed.score} word${speed.score === 1 ? '' : 's'} saved` + (best && speed.score ? ' · new best!' : ` · best ${extra.speedBest}`);
  $('end-word').textContent = ''; $('end-next').textContent = 'Go again';
  show('end');
}

function press(ch: string) {
  if (saying !== null) { sayKey(ch); return; }
  if (mode === 'speed' && !speed.on) return;
  const r = E.guess(g, ch);
  if (r === 'ignored') return;
  if (r === 'hit') {
    A.sfx('hit', g.guessed.length);
    // pop the newly revealed slots
    renderAll();
    [...$('word').children].forEach((el, i) => { if (g.word[i] === ch) { el.classList.add('pop'); } });
  } else { A.sfx('miss'); setStage(mode === 'run' ? RUN_STAGE[g.miss] : E.stageFor(g)); renderAll(); if (g.miss >= 2) setTimeout(() => A.sfx('drip'), 350); }
  if (mode === 'run') { if (E.isOver(g)) runAfter(0); return; }
  if (E.isWon(g) && mode !== 'speed') burst();
  if (E.isOver(g)) { if (mode === 'speed') speedAfter(); else finish(E.isWon(g) ? 600 : 1100); }
}
$('hint-btn').onclick = () => {
  unlockAudio();
  const l = E.hint(g); if (!l) return;
  A.sfx('hint'); setStage(E.stageFor(g)); renderAll();
  $('g-msg').textContent = `Hint: there's a "${l.toUpperCase()}" in there. It cost a melt.`;
  if (E.isOver(g)) finish(600);
};
function renderStats() {
  const rows = [['🎲 Mixed bag', catWins[ALL_ID] || 0], ...CATEGORIES.map(c => [`${c.icon} ${c.name}`, catWins[c.id] || 0]), ['📅 Daily word', catWins.daily || 0]];
  const row = (a: string, b: string | number) => `<div class="sr"><span>${a}</span><b>${b}</b></div>`;
  $('stats-body').innerHTML = '<h3>Overall</h3>' + row('One word saved / played', `${stats.botWon} / ${stats.botPlayed}`) + row('Best streak', stats.bestStreak) + row('Hard mode wins', extra.hardWins) + row('Speed round best', extra.speedBest) + row('Best winter run', extra.runBest ? `${extra.runBest} words` : 0) + row('Winters survived', extra.runWins)
    + '<h3>Wins by category</h3>' + rows.map(r => row(String(r[0]), r[1])).join('');
}

// ---------- winter run: one snowman, ten words, three cards to choose from each time ----------
const RUN = 'hangman.run', LAST = 'hangman.last';
// Which art stage to show for each melt of a run (it has 8, the art has 7 stages).
const RUN_STAGE = [0, 1, 2, 2.5, 3, 3.5, 4, 5, 6];
let run: R.Run | null = null;
let saying: string | null = null; // the letters typed so far while saying the whole word
const seenWords = (): string[] => { try { const a = JSON.parse(S.getItem(recentKey(ALL_ID)) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
function saveRun() { if (run && !(run.g && E.isOver(run.g))) { S.setItem(RUN, JSON.stringify(run)); S.setItem(LAST, 'run'); } }
/** Shows the parts of the game screen that only a run uses. */
function runUi(on: boolean, choosing = false) {
  saying = null;
  $('flakes').hidden = $('pips').hidden = !on;
  $('cards').hidden = !choosing;
  $('word').hidden = $('kb').hidden = choosing;
  $('run-acts').hidden = !on || choosing; $('say-acts').hidden = true;
  if (on) ($('hint-btn').parentElement as HTMLElement).hidden = true;
}
function startRun() { mode = 'run'; isDaily = false; run = R.newRun(seenWords()); showCards('Pick a word. Harder ones pay more snowflakes.'); }
function openRun() {
  mode = 'run'; isDaily = false; run = R.readRun(S.getItem(RUN));
  if (!run) startRun(); else if (run.g) showWord(); else showCards();
}
function runTop() {
  const r = run!;
  $('g-cat').textContent = `Word ${r.saved + 1}` + (r.saved < R.GOAL ? `/${R.GOAL}` : '');
  $('flakes').textContent = `❄ ${r.flakes}`; $('flakes').setAttribute('aria-label', `${r.flakes} snowflakes`);
  $('pips').innerHTML = Array.from({ length: R.GOAL }, (_, i) => `<i class="${i < r.saved ? 'on' : i === r.saved ? 'now' : ''}"></i>`).join('');
}
function melts(miss: number, max: number) { $('g-melt').innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < miss ? 'gone' : ''}"></i>`).join(''); }
const TIER = ['Easy', 'Medium', 'Hard'];
function showCards(text = '') {
  const r = run!;
  runUi(true, true); go('game'); hide('end'); runTop(); melts(r.miss, R.RUN_MISS); setStage(RUN_STAGE[r.miss]);
  $('g-info').textContent = `${R.RUN_MISS - r.miss} melts left`; $('g-info').classList.remove('timer-low');
  $('g-msg').textContent = text || 'Pick your next word.';
  const box = $('cards'); box.innerHTML = '';
  r.offer.forEach((c, i) => {
    const cat = CATEGORIES.find(x => x.id === c.cat)!, b = document.createElement('button');
    b.type = 'button'; b.className = 'card t' + c.tier;
    b.setAttribute('aria-label', `${cat.name}, ${TIER[c.tier]}, ${c.word.split(' ').map(w => w.length).join(' and ')} letters, pays ${R.PAY[c.tier]} snowflakes`);
    b.innerHTML = `<em>${TIER[c.tier]}</em><i>${cat.icon}</i><b>${cat.name}</b><span class="shape">${c.word.split(' ').map(w => `<span>${'<u></u>'.repeat(w.length)}</span>`).join('')}</span><strong>+${R.PAY[c.tier]} ❄</strong>`;
    b.onclick = () => pickCard(i);
    box.appendChild(b);
  });
  saveRun();
}
function pickCard(i: number) {
  if (!run || run.g || !run.offer[i]) return;
  A.sfx('click'); R.take(run, i);
  S.setItem(recentKey(ALL_ID), JSON.stringify([...new Set([...seenWords(), run.card!.word])]));
  showWord();
}
function showWord() {
  const r = run!;
  g = r.g!; clue = '';
  runUi(true); go('game'); hide('end'); runTop();
  setStage(RUN_STAGE[g.miss]); renderAll();
  $('g-msg').textContent = '';
}
function runTools() {
  const r = run!, on = saying !== null;
  runTop();
  $('run-acts').hidden = on; $('say-acts').hidden = !on;
  ($('r-heal') as HTMLButtonElement).disabled = !R.canHeal(r);
  $('r-heal').classList.toggle('warn', R.canHeal(r) && g.max - g.miss <= 2);
  ($('r-letter') as HTMLButtonElement).disabled = !R.canLetter(r);
  ($('r-say') as HTMLButtonElement).disabled = E.isOver(g);
  $('r-say-pay').textContent = `+${R.sayBonus(g)} ❄`;
  if (on) ($('say-go') as HTMLButtonElement).disabled = saying!.length < gaps();
}
const gaps = () => E.mask(g).filter(c => c === '_').length;
function sayKey(ch: string) {
  ch = ch.toLowerCase();
  if (saying === null || saying.length >= gaps() || g.guessed.includes(ch)) return;
  saying += ch; A.sfx('click'); renderAll();
}
function sayStart() {
  if (mode !== 'run' || saying !== null || E.isOver(g)) return;
  A.sfx('click'); saying = ''; renderAll();
  $('g-msg').textContent = `Fill in the gaps. Right: +${R.sayBonus(g)} ❄. Wrong: ${R.WRONG_SAY} melts.`;
}
function sayStop() { saying = null; renderAll(); $('g-msg').textContent = ''; }
function sayBack() { if (saying) { saying = saying.slice(0, -1); renderAll(); } }
function sayGo() {
  if (!run || saying === null || saying.length < gaps()) return;
  let i = 0; const typed = saying, text = E.mask(g).map(c => (c === '_' ? typed[i++] : c)).join('');
  saying = null;
  const bonus = R.say(run, text);
  if (bonus === null) { A.sfx('miss'); setStage(RUN_STAGE[g.miss]); $('g-msg').textContent = `Not "${text.toUpperCase()}". That cost ${R.WRONG_SAY} melts.`; }
  renderAll();
  if (E.isOver(g)) runAfter(bonus || 0);
}
/** A word of the run is over: bank it and deal again, or end the run. */
function runAfter(bonus: number) {
  const r = run!, done = g;
  if (E.isLost(g)) {
    S.removeItem(RUN); run = null;
    extra.runs++; const best = r.saved > extra.runBest; if (best) extra.runBest = r.saved; saveExtra();
    $('end-title').textContent = 'Puddle.';
    $('end-text').textContent = `You saved ${r.saved} word${r.saved === 1 ? '' : 's'}${best ? ', your best!' : `. Best: ${extra.runBest}.`} This one was:`;
    $('end-word').textContent = g.word; $('end-next').textContent = 'New snowman';
    setTimeout(() => { if (g === done && mode === 'run' && !$('s-game').hidden) { A.sfx('lose'); show('end'); } }, 1100);
    return;
  }
  const before = g.miss, had = r.won, pay = R.bank(r, seenWords()), back = before - r.miss;
  A.sfx('win'); burst(r.won && !had);
  if (r.saved > extra.runBest) extra.runBest = r.saved;
  if (r.won && !had) extra.runWins++;
  saveExtra(); saveRun();
  $('flakes').textContent = `❄ ${r.flakes}`;
  $('g-msg').textContent = `Saved! +${pay} ❄` + (bonus ? ` and +${bonus} ❄ for saying it early` : '');
  const night = back > 0 ? `A cold night: ${back} melt${back > 1 ? 's' : ''} froze back.` : back < 0 ? `A hot day: the sun melted him ${back < -1 ? -back + ' times' : 'once'}.` : R.night(r.saved) === 0 ? 'A mild night: nothing froze back.' : '';
  setTimeout(() => {
    if (g !== done || mode !== 'run' || $('s-game').hidden) return;
    showCards(night);
    if (r.won && !had) {
      $('end-title').textContent = 'He made it through winter!';
      $('end-text').textContent = `${r.saved} words saved. It only gets hotter from here. How far can he go?`;
      $('end-word').textContent = ''; $('end-next').textContent = 'Keep going'; show('end');
    }
  }, 1300);
}
$('m-run').onclick = () => { unlockAudio(); A.sfx('click'); openRun(); };
$('r-heal').onclick = () => { if (run && R.heal(run)) { A.sfx('hint'); setStage(RUN_STAGE[g.miss]); renderAll(); } };
$('r-letter').onclick = () => {
  const l = run && R.letter(run); if (!l) return;
  A.sfx('hint'); renderAll(); if (E.isOver(g)) runAfter(0);
};
$('r-say').onclick = sayStart; $('say-no').onclick = sayStop; $('say-back').onclick = sayBack; $('say-go').onclick = sayGo;

/** Records the result at once; the card follows after `delay` ms, unless the player has left this round. */
function finish(delay: number) {
  const won = E.isWon(g), done = g, daily = isDaily && mode === 'bot';
  const replay = daily && !S.recordDaily(dly, day, won);
  if (daily && !replay) S.setItem('hangman.daily', JSON.stringify(dly));
  let title = '', text = '';
  if (replay) {
    title = won ? 'Saved!' : 'Puddle.'; text = "You've already played this daily, so it doesn't count again." + (won ? '' : ' The word was:');
    $('end-next').textContent = 'Play a random word';
  } else if (mode === 'bot') {
    stats.botPlayed++;
    if (won) { const k = isDaily ? 'daily' : catId; catWins[k] = (catWins[k] || 0) + 1; if (hardNow()) extra.hardWins++; saveExtra(); stats.botWon++; streak++; stats.bestStreak = Math.max(stats.bestStreak, streak); title = 'Saved!'; text = `${g.miss} melt${g.miss === 1 ? '' : 's'} · streak ${streak}${streak === stats.bestStreak && streak > 1 ? ' (your best!)' : ''}`; }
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
  setTimeout(() => {
    if (g !== done || $('s-game').hidden) return;
    A.sfx(won ? 'win' : 'lose'); show('end');
  }, delay);
}
$('end-next').onclick = () => {
  hide('end');
  if (mode === 'run') { if (run) showCards(); else startRun(); } else if (mode === 'speed') startSpeed(); else if (mode === 'bot') { isDaily = false; nextBot(); } else { pass.setter = 3 - pass.setter; openSetup(); }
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
$('m-speed').onclick = () => { unlockAudio(); A.sfx('click'); startSpeed(); };
$('m-stats').onclick = () => { A.sfx('click'); renderStats(); show('stats'); ($('stats-close') as HTMLElement).focus(); };
$('stats-close').onclick = () => hide('stats');
$('hard-btn').onclick = () => { hard = !hard; S.setItem('hangman.hard', hard ? '1' : '0'); refreshMenu(); };
$('m-daily').onclick = () => {
  unlockAudio(); A.sfx('click');
  const r = S.savedDaily(dnum());
  if (r) { resumeRound(r); return; }
  mode = 'bot'; isDaily = true; day = dnum(); streak = 0;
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
  if (ev.key === 'Escape') { if (saying !== null) sayStop(); else if (!$('how').hidden) hide('how'); else if (!$('stats').hidden) hide('stats'); else if (!$('end').hidden) { hide('end'); go('menu'); } else go($('s-menu').hidden ? 'menu' : 'menu'); return; }
  if ($('s-game').hidden || !$('end').hidden || !$('how').hidden || !$('stats').hidden) return;
  if (mode === 'run') {
    if (run && !run.g && /^[1-3]$/.test(ev.key)) { pickCard(+ev.key - 1); return; }
    if (!$('cards').hidden) return;
    if (ev.key === 'Backspace') { ev.preventDefault(); sayBack(); return; }
    if (ev.key === 'Enter' && !document.activeElement?.matches('.acts button:focus-visible, .pill:focus-visible')) { ev.preventDefault(); if (saying === null) sayStart(); else sayGo(); return; }
  }
  if (/^[a-zA-Z]$/.test(ev.key)) { unlockAudio(); press(ev.key); }
});

// ---------- boot ----------
go('menu'); setStage(0, true);
{ const r = S.savedRound(dnum()); if (S.getItem(LAST) === 'run' && R.readRun(S.getItem(RUN))) openRun(); else if (r) resumeRound(r); }
(window as unknown as Record<string, unknown>).__hm = { get game() { return g; }, get run() { return run; }, peek: () => g.word, press, E };
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
