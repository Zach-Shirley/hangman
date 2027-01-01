// Winter run: one snowman for a whole run of words. Melts carry over, so every choice matters:
// which of three words to take, what to spend snowflakes on, and when to say the whole word early.
import * as E from './engine';
import { CATEGORIES } from './words';

/** Save this many words and winter is over: the run is won (and can carry on for a best score). */
export const GOAL = 10;
export const HEAL_COST = 2, LETTER_COST = 3, WRONG_SAY = 2, SAY_CAP = 5;
export const PAY = [1, 4, 7]; // snowflakes for an easy, medium or hard word
export const MAX_FLAKES = 15; // no hoarding: spend them
/** Melts that freeze back overnight, before word number `saved + 1`. The days get warmer, and in the end the sun melts him a little. */
export const night = (saved: number) => (saved <= 3 ? 3 : saved <= 6 ? 2 : saved <= 9 ? 1 : saved <= 12 ? 0 : saved <= 15 ? -1 : saved <= 18 ? -2 : -3);
export const START_FLAKES = 9, RUN_MISS = 8;

export interface Card { word: string; cat: string; tier: number }
export interface Run { saved: number; flakes: number; miss: number; offer: Card[]; card: Card | null; g: E.Game | null; won: boolean }

/** How hard each word is, in the same order as words.ts: 0 easy, 1 medium, 2 hard. Measured with simulated players, so a
 *  word added to words.ts needs a digit here (the tests check the lengths). */
const HARD: Record<string, string> = {
  animals: '122211000121021222020110201121201222202010201',
  food: '1222121101220100101011122212201111012120',
  countries: '1202021002212210201022202110011012100121',
  games: '1201222101122120222221010110212111001201',
  movies: '1000010010112102201100100002201101002222',
  space: '2001111002112120020001100121220020210022',
  sports: '2122200120122212202002012122021011212122',
  everyday: '1202201202202012221222020010110212021022',
  nature: '2100101211200022101222201221120022211011',
  jobs: '0221212002000211000021010221022001020111',
  music: '12101112200212002101211211212221020022010102',
  ocean: '020021100122100100110211111102120200210020',
  myth: '112110122221102012022201110011222211102021',
  tech: '200021010202110000100020222001120012211110',
  idioms: '2211001011000120201002212000102201101010',
};
export const TIERS: Card[][] = [[], [], []];
{
  const seen = new Set<string>();
  for (const c of CATEGORIES) c.words.forEach((word, i) => { const tier = +HARD[c.id][i]; if (!seen.has(word)) { seen.add(word); TIERS[tier].push({ word, cat: c.id, tier }); } });
}

/** An easy, a medium and a hard word (the first time two easy ones and a medium), from three different categories, not seen lately. */
export function deal(seen: string[], saved: number, rnd = Math.random): Card[] {
  const out: Card[] = [];
  for (const tier of (saved ? [0, 1, 2] : [0, 0, 1]).map(t => TIERS[t])) {
    const ok = tier.filter(c => !out.some(o => o.cat === c.cat || o.word === c.word));
    const fresh = ok.filter(c => !seen.includes(c.word)), pool = fresh.length ? fresh : ok;
    out.push(pool[Math.floor(rnd() * pool.length)]);
  }
  return out;
}
export const newRun = (seen: string[], rnd = Math.random): Run => ({ saved: 0, flakes: START_FLAKES, miss: 0, offer: deal(seen, 0, rnd), card: null, g: null, won: false });

export function take(r: Run, i: number) {
  r.card = r.offer[i];
  r.g = E.newGame(r.card.word, RUN_MISS); r.g.miss = r.miss;
}
export const canHeal = (r: Run) => !!r.g && !E.isOver(r.g) && r.g.miss > 0 && r.flakes >= HEAL_COST;
export function heal(r: Run): boolean {
  if (!canHeal(r)) return false;
  r.flakes -= HEAL_COST; r.g!.miss--; return true;
}
export const canLetter = (r: Run) => !!r.g && !E.isOver(r.g) && r.flakes >= LETTER_COST;
/** Shows one hidden letter: the one that fills the most gaps. */
export function letter(r: Run): string | null {
  if (!canLetter(r)) return null;
  const g = r.g!, count = (l: string) => g.word.split(l).length;
  const l = hidden(g).sort((a, b) => count(b) - count(a))[0];
  r.flakes -= LETTER_COST; g.guessed.push(l); g.hintsUsed++;
  return l;
}
export const hidden = (g: E.Game) => E.letters(g).filter(l => !g.guessed.includes(l));
/** Extra snowflakes for saying the whole word now: one for each letter still hidden. */
export const sayBonus = (g: E.Game) => Math.min(SAY_CAP, hidden(g).length);
/** Says the whole word. Right: the word is saved and the bonus is paid. Wrong: two melts. */
export function say(r: Run, text: string): number | null {
  const g = r.g!;
  if (E.norm(text).replace(/ /g, '') !== g.word.replace(/ /g, '')) { g.miss = Math.min(g.max, g.miss + WRONG_SAY); return null; }
  const bonus = sayBonus(g);
  g.guessed.push(...hidden(g)); r.flakes = Math.min(MAX_FLAKES, r.flakes + bonus);
  return bonus;
}
/** After a saved word: pays for it and deals the next three. */
export function bank(r: Run, seen: string[], rnd = Math.random): number {
  const pay = PAY[r.card!.tier];
  r.flakes = Math.min(MAX_FLAKES, r.flakes + pay); r.saved++; r.miss = Math.min(RUN_MISS - 1, Math.max(0, r.g!.miss - night(r.saved))); r.won ||= r.saved >= GOAL;
  r.card = null; r.g = null; r.offer = deal(seen, r.saved, rnd);
  return pay;
}
/** A saved run from storage, or null if there is none or it can't be trusted. */
export function readRun(json: string | null): Run | null {
  try {
    const r = JSON.parse(json || 'null') as Run | null;
    if (!r || !Number.isFinite(r.saved) || !Number.isFinite(r.flakes) || !Number.isFinite(r.miss) || r.offer?.length !== 3 || r.offer.some(c => !c?.word || !(c.tier in PAY))) return null;
    if (r.g && (!r.card || !r.g.word || !Array.isArray(r.g.guessed) || E.isOver(r.g))) return null;
    return r;
  } catch { return null; }
}
