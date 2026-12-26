// Saved data. Browser storage can be blocked or full: then the game still plays, it just doesn't remember.
import type { Game } from './engine';

export function getItem(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
export function setItem(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* not remembered */ } }
export function removeItem(k: string) { try { localStorage.removeItem(k); } catch { /* nothing stored */ } }
export const readJson = <T,>(k: string, d: T): T => { try { return { ...d, ...JSON.parse(getItem(k) || 'null') } as T; } catch { return d; } };

// ---------- daily word ----------
export interface Daily { last: number; streak: number; doneOn: number; won: boolean }
/** Records a finished daily for the day it was started. Returns false, changing nothing, if that day is already done. */
export function recordDaily(d: Daily, day: number, won: boolean): boolean {
  if (d.doneOn === day) return false;
  d.doneOn = day; d.won = won;
  if (won) { d.streak = d.last === day - 1 ? d.streak + 1 : 1; d.last = day; } else d.streak = 0;
  return true;
}

// ---------- the round in progress survives a reload (bot and daily games) ----------
/** `day` is the day the round was started. */
export interface Round { g: Game; catId: string; isDaily: boolean; streak: number; day: number; label: string }
const ROUND = 'hangman.round', DAILY_ROUND = 'hangman.round.daily';
export function saveRound(r: Round, over: boolean) {
  const key = r.isDaily ? DAILY_ROUND : ROUND;
  if (over) removeItem(key); else setItem(key, JSON.stringify(r));
  if (r.isDaily) removeItem(ROUND); // so whatever is under ROUND is always the newer round
}
function readRound(key: string, today: number): Round | null {
  try {
    const r = JSON.parse(getItem(key) || 'null') as Round | null;
    if (!r || !r.g?.word || !Array.isArray(r.g.guessed)) return null;
    r.day ??= today;
    return !r.isDaily || r.day === today ? r : null;
  } catch { return null; }
}
/** The round to reopen on load: the last one played. */
export const savedRound = (today: number) => readRound(ROUND, today) ?? savedDaily(today);
export const savedDaily = (today: number) => readRound(DAILY_ROUND, today);
