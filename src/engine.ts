// Pure Hangman rules (the "melting snowman" version: 6 wrong guesses and the snowman is a puddle).
export const MAX_MISS = 6;
export const norm = (w: string) => w.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
export const HARD_MISS = 4;
/** `max` is the number of melts allowed (6 normally, 4 in hard mode); `noHints` disables hint(). */
export interface Game { word: string; guessed: string[]; miss: number; hintsUsed: number; max: number; noHints: boolean }
export const newGame = (word: string, max = MAX_MISS, noHints = false): Game => ({ word: norm(word), guessed: [], miss: 0, hintsUsed: 0, max, noHints });
/** Which of the 7 snowman art stages (0..6) to show for the current melt count, whatever the melt limit is. */
export const stageFor = (g: Game) => Math.min(MAX_MISS, Math.round(g.miss * MAX_MISS / g.max));
export const letters = (g: Game) => [...new Set(g.word.replace(/ /g, ''))];
export const isWon = (g: Game) => letters(g).every(l => g.guessed.includes(l));
export const isLost = (g: Game) => g.miss >= g.max;
export const isOver = (g: Game) => isWon(g) || isLost(g);
/** Returns 'hit', 'miss' or 'ignored' (already guessed, game over, or not a letter). */
export function guess(g: Game, ch: string): 'hit' | 'miss' | 'ignored' {
  ch = ch.toLowerCase();
  if (isOver(g) || !/^[a-z]$/.test(ch) || g.guessed.includes(ch)) return 'ignored';
  g.guessed.push(ch);
  if (g.word.includes(ch)) return 'hit';
  g.miss++; return 'miss';
}
/** Costs one melt. Reveals the first unguessed letter that appears least often, so it helps without spoiling much. Returns the letter or null. */
export function hint(g: Game): string | null {
  if (g.noHints || isOver(g) || g.miss >= g.max - 1) return null;
  const left = letters(g).filter(l => !g.guessed.includes(l));
  if (!left.length) return null;
  const count = (l: string) => g.word.split(l).length - 1;
  left.sort((a, b) => count(a) - count(b));
  const l = left[0]; g.guessed.push(l); g.miss++; g.hintsUsed++;
  return l;
}
/** The display string, one character per slot: letters or '_' (spaces kept). */
export const mask = (g: Game, reveal = false) => [...g.word].map(c => (c === ' ' ? ' ' : reveal || g.guessed.includes(c) ? c : '_'));
export const validSecret = (w: string) => { const n = norm(w); return n.length >= 3 && n.length <= 28 && /[a-z]/.test(n) && n === w.toLowerCase().replace(/\s+/g, ' ').trim(); };
