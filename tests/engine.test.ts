import { describe, it, expect } from 'vitest';
import * as E from '../src/engine';
import { CATEGORIES } from '../src/words';

describe('hangman rules', () => {
  it('hits reveal letters and cost nothing', () => {
    const g = E.newGame('Snow man');
    expect(E.guess(g, 'o')).toBe('hit'); expect(g.miss).toBe(0);
    expect(E.mask(g).join('')).toBe('__o_ ___');
  });
  it('misses melt, repeats and junk are ignored', () => {
    const g = E.newGame('cat');
    expect(E.guess(g, 'z')).toBe('miss'); expect(E.guess(g, 'z')).toBe('ignored'); expect(E.guess(g, '1')).toBe('ignored'); expect(g.miss).toBe(1);
  });
  it('wins when every letter is found, loses at 6 misses', () => {
    const g = E.newGame('dog'); 'dog'.split('').forEach(c => E.guess(g, c)); expect(E.isWon(g)).toBe(true);
    const h = E.newGame('dog'); 'qwxzbk'.split('').forEach(c => E.guess(h, c)); expect(E.isLost(h)).toBe(true);
    expect(E.guess(h, 'd')).toBe('ignored');
  });
  it('spaces are free and phrases win', () => {
    const g = E.newGame('ice cream'); 'icecram'.split('').forEach(c => E.guess(g, c)); expect(E.isWon(g)).toBe(true);
  });
  it('hint costs a melt, reveals a rarer letter, and refuses on the last life', () => {
    const g = E.newGame('banana'); const l = E.hint(g);
    expect(l).toBe('b'); expect(g.miss).toBe(1); expect(g.hintsUsed).toBe(1);
    g.miss = 5; expect(E.hint(g)).toBeNull();
  });
  it('validates secret words', () => {
    expect(E.validSecret('hello world')).toBe(true); expect(E.validSecret('hi')).toBe(false); expect(E.validSecret('h3llo')).toBe(false); expect(E.validSecret('   ')).toBe(false);
  });
});

describe('word lists', () => {
  it('have enough clean unique words', () => {
    for (const c of CATEGORIES) {
      expect(c.words.length).toBeGreaterThanOrEqual(35);
      for (const w of c.words) expect(E.validSecret(w), `${c.id}: ${w}`).toBe(true);
      expect(new Set(c.words).size, c.id).toBe(c.words.length);
    }
  });
});

describe('hard mode', () => {
  it('defaults to 6 melts with hints allowed', () => {
    const g = E.newGame('cat');
    expect(g.max).toBe(6); expect(E.stageFor(g)).toBe(0);
    for (const c of 'zxqjk') E.guess(g, c);
    expect(E.isLost(g)).toBe(false);
    E.guess(g, 'w'); expect(E.isLost(g)).toBe(true);
  });
  it('loses at 4 melts and maps onto the 7 snowman stages', () => {
    const g = E.newGame('cat', E.HARD_MISS, true);
    const stages: number[] = [];
    for (const c of 'zxqj') { E.guess(g, c); stages.push(E.stageFor(g)); }
    expect(E.isLost(g)).toBe(true); expect(stages[3]).toBe(6);
    expect(stages).toEqual([...stages].sort((a, b) => a - b));
    expect(E.guess(g, 'c')).toBe('ignored');
  });
  it('gives no hints in hard mode and keeps the last melt safe otherwise', () => {
    expect(E.hint(E.newGame('cat', 4, true))).toBeNull();
    const g = E.newGame('cat', 4); g.miss = 3;
    expect(E.hint(g)).toBeNull();
    expect(E.hint(E.newGame('cat'))).not.toBeNull();
  });
});
