import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as E from '../src/engine';
import * as S from '../src/save';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
afterEach(() => vi.unstubAllGlobals());
const round = (word: string, isDaily: boolean, day = 100): S.Round => ({ g: E.newGame(word), catId: 'all', isDaily, streak: 0, day, label: '' });

describe('daily word', () => {
  it('counts for the day it was started, so finishing after midnight keeps the streak', () => {
    const d: S.Daily = { last: 99, streak: 4, doneOn: 99, won: true };
    expect(S.recordDaily(d, 100, true)).toBe(true);
    expect(d).toEqual({ last: 100, streak: 5, doneOn: 100, won: true });
    expect(S.recordDaily(d, 101, true)).toBe(true); expect(d.streak).toBe(6);
  });
  it('counts once a day', () => {
    const d: S.Daily = { last: 100, streak: 5, doneOn: 100, won: true };
    expect(S.recordDaily(d, 100, false)).toBe(false); expect(d.streak).toBe(5);
  });
});

describe('saved rounds', () => {
  it('another word does not wipe the daily', () => {
    S.saveRound(round('daily', true), false); S.saveRound(round('other', false), false);
    expect(S.savedDaily(100)?.g.word).toBe('daily'); expect(S.savedRound(100)?.g.word).toBe('other');
    S.saveRound(round('other', false), true);
    expect(S.savedRound(100)?.g.word).toBe('daily');
  });
  it('reopens the daily when it was played last, and drops it the next day', () => {
    S.saveRound(round('other', false), false); S.saveRound(round('daily', true), false);
    expect(S.savedRound(100)?.g.word).toBe('daily'); expect(S.savedRound(101)).toBeNull();
  });
  it('loads rounds saved by older versions, with or without a day', () => {
    store.set('hangman.round', JSON.stringify(round('daily', true)));
    expect(S.savedRound(100)?.isDaily).toBe(true);
    store.set('hangman.round', JSON.stringify({ ...round('daily', true), day: undefined }));
    expect(S.savedRound(100)?.day).toBe(100);
  });
});

it('blocked storage and damaged data do not stop the game', () => {
  store.set('x', '{oops'); expect(S.readJson('x', { a: 1 })).toEqual({ a: 1 });
  const no = () => { throw new Error('blocked'); };
  vi.stubGlobal('localStorage', { getItem: no, setItem: no, removeItem: no });
  expect(S.readJson('x', { a: 1 })).toEqual({ a: 1 }); expect(S.savedRound(100)).toBeNull();
  expect(() => S.saveRound(round('cat', true), false)).not.toThrow();
});
