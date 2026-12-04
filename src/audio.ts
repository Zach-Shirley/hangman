// All sound is synthesised with Web Audio: no audio files.
// Music: a slow, warm "late night card table" loop (soft electric-piano chords, a sparse melody, brushed pulse), written for this game.
let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode;
const prefs = { music: localStorage.getItem('hangman.music') !== '0', sfx: localStorage.getItem('hangman.sfx') !== '0' };

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = prefs.sfx ? 0.9 : 0; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = prefs.music ? 0.3 : 0; musicBus.connect(master);
  return ctx;
}
export function unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); if (c && !timer) startMusic(); }
export const getPrefs = () => ({ ...prefs });
export function setMusic(on: boolean) { prefs.music = on; localStorage.setItem('hangman.music', on ? '1' : '0'); if (ctx) musicBus.gain.setTargetAtTime(on ? 0.3 : 0, ctx.currentTime, 0.1); }
export function setSfx(on: boolean) { prefs.sfx = on; localStorage.setItem('hangman.sfx', on ? '1' : '0'); if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05); }

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function env(g: GainNode, t: number, peak: number, a: number, d: number) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
// Soft electric-piano note: sine + quiet octave, fast attack, long decay.
function keys(bus: GainNode, t: number, m: number, vol: number, decay = 1.6) {
  const c = ctx!;
  for (const [mult, amp, type] of [[1, 1, 'sine'], [2, 0.3, 'sine'], [4.01, 0.08, 'triangle']] as const) {
    const o = c.createOscillator(); o.type = type; o.frequency.value = mtof(m) * mult;
    const g = c.createGain(); env(g, t, vol * amp, 0.006, decay / (mult ** 0.4));
    o.connect(g).connect(bus); o.start(t); o.stop(t + decay + 0.1);
  }
}
function swish(bus: GainNode, t: number, vol: number, dur: number, f0: number, f1: number) {
  const c = ctx!; const n = c.createBufferSource(); n.buffer = noise(c);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); env(g, t, vol, 0.005, dur);
  n.connect(f).connect(g).connect(bus); n.start(t); n.stop(t + dur + 0.05);
}

export type Sfx = 'key' | 'hit' | 'miss' | 'win' | 'lose' | 'click' | 'hint' | 'drip';
export function sfx(kind: Sfx, n = 0) {
  const c = ctx; if (!c || !prefs.sfx) return; // audio only starts after the first tap or key
  const t = c.currentTime + 0.005;
  switch (kind) {
    case 'key': swish(sfxBus, t, 0.08, 0.04, 3000, 2000); break;
    case 'click': keys(sfxBus, t, 84, 0.07, 0.18); break;
    case 'hit': keys(sfxBus, t, 79 + (n % 5) * 2, 0.15, 0.9); keys(sfxBus, t + 0.06, 86, 0.08, 0.7); break;
    case 'miss': keys(sfxBus, t, 52, 0.16, 0.5); swish(sfxBus, t, 0.14, 0.25, 900, 250); break;
    case 'drip': keys(sfxBus, t, 91, 0.08, 0.25); break;
    case 'hint': [0, 7].forEach((s, i) => keys(sfxBus, t + i * 0.09, 72 + s, 0.11, 0.9)); break;
    case 'win': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => keys(sfxBus, t + i * 0.1, 67 + s, 0.15, 2)); break;
    case 'lose': [0, -3, -7, -12].forEach((s, i) => keys(sfxBus, t + i * 0.24, 62 + s, 0.14, 1.6)); break;
  }
}

let timer = 0, step = 0, nextTime = 0;
const STEP = 60 / 84 / 2;
// "Snow day" loop: soft pads under a music-box melody. Am9 – Fmaj7 – C – G, eight eighth-notes per bar.
const CHORDS = [[45, 57, 64, 71], [41, 53, 60, 69], [48, 55, 64, 67], [43, 55, 62, 69]];
const MEL = [
  [81, -1, 79, -1, 76, -1, 79, -1], [77, -1, 76, -1, 72, -1, -1, -1],
  [76, -1, 79, -1, 84, -1, 83, -1], [79, -1, 74, -1, 71, -1, -1, 74],
];
function scheduleStep(t: number, s: number) {
  const bar = Math.floor(s / 8) % 4, pos = s % 8, ch = CHORDS[bar];
  if (pos === 0) ch.forEach((m, i) => keys(musicBus, t + i * 0.04, m, 0.08, 3.2));
  if (pos === 4) keys(musicBus, t, ch[2] + 12, 0.035, 1.5);
  if (pos % 2 === 1) swish(musicBus, t, 0.01, 0.04, 7000, 6000);
  const n = MEL[bar][pos];
  if (n > 0) keys(musicBus, t, n, Math.floor(s / 32) % 2 ? 0.07 : 0.04, 1.4);
}
function startMusic() {
  const c = ctx!; nextTime = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running') return;
    while (nextTime < c.currentTime + 0.25) { scheduleStep(nextTime, step++); nextTime += STEP; }
  }, 50);
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else { ctx.resume(); nextTime = ctx.currentTime + 0.1; }
});
