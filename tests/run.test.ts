import { describe, it, expect } from 'vitest';
import * as E from '../src/engine';
import * as R from '../src/run';
import { CATEGORIES } from '../src/words';

const solve = (r: R.Run) => E.letters(r.g!).forEach(l => E.guess(r.g!, l));
describe('winter run', () => {
  it('sorts every word into a tier once', () => {
    const all = R.TIERS.flat();
    expect(new Set(all.map(c => c.word)).size).toBe(all.length);
    expect(all.length).toBe(new Set(CATEGORIES.flatMap(c => c.words)).size);
    for (const c of all) expect([0, 1, 2]).toContain(c.tier);
    for (const t of R.TIERS) expect(t.length).toBeGreaterThan(150);
  });
  it('deals three different categories and avoids seen words', () => {
    for (let i = 0; i < 200; i++) {
      const first = R.deal([], 0), d = R.deal(first.map(c => c.word), 3);
      expect(first.map(c => c.tier)).toEqual([0, 0, 1]); expect(d.map(c => c.tier)).toEqual([0, 1, 2]);
      expect(new Set(d.map(c => c.cat)).size).toBe(3);
      for (const c of d) expect(first.some(f => f.word === c.word)).toBe(false);
    }
    expect(R.deal(R.TIERS.flat().map(c => c.word), 3)).toHaveLength(3);
  });
  it('carries melts over, pays by tier and freezes some back', () => {
    const r = R.newRun([]); R.take(r, 2);
    for (const c of 'qwertyuiopasdfghjklzxcvbnm') if (r.g!.miss < 5 && !r.g!.word.includes(c)) E.guess(r.g!, c);
    solve(r); const f = r.flakes; expect(R.bank(r, [])).toBe(R.PAY[1]);
    expect(r.miss).toBe(5 - R.night(1)); expect(r.flakes).toBe(f + R.PAY[1]); expect(r.saved).toBe(1); expect(r.g).toBeNull();
    R.take(r, 0); expect(r.g!.miss).toBe(r.miss); expect(r.g!.max).toBe(R.RUN_MISS);
  });
  it('never melts him fully overnight, and holds only so many snowflakes', () => {
    const r = R.newRun([]); r.saved = 30; r.miss = 7; r.flakes = 14; R.take(r, 2); solve(r); R.bank(r, []);
    expect(r.miss).toBe(R.RUN_MISS - 1); expect(r.flakes).toBe(R.MAX_FLAKES);
  });
  it('refreezing and letters cost snowflakes and refuse when broke', () => {
    const r = R.newRun([]); R.take(r, 0); expect(R.heal(r)).toBe(false);
    r.g!.miss = 3; expect(R.heal(r)).toBe(true); expect(r.g!.miss).toBe(2); expect(r.flakes).toBe(R.START_FLAKES - R.HEAL_COST);
    const l = R.letter(r)!; expect(r.g!.word).toContain(l); expect(r.g!.guessed).toContain(l); expect(r.g!.miss).toBe(2);
    r.flakes = 0; expect(R.letter(r)).toBeNull(); expect(R.heal(r)).toBe(false);
  });
  it('saying it right wins with a bonus, wrong costs two melts', () => {
    const r = R.newRun([]); R.take(r, 0); const g = r.g!; r.flakes = 0;
    expect(R.say(r, 'nope')).toBeNull(); expect(g.miss).toBe(R.WRONG_SAY); expect(E.isWon(g)).toBe(false);
    const b = R.sayBonus(g); expect(R.say(r, g.word.replace(/ /g, ''))).toBe(b); expect(E.isWon(g)).toBe(true); expect(r.flakes).toBe(b);
    const q = R.newRun([]); R.take(q, 0); q.g!.miss = 7; R.say(q, 'nope'); expect(q.g!.miss).toBe(8); expect(E.isLost(q.g!)).toBe(true);
  });
  it('is won at the goal and survives saving', () => {
    const r = R.newRun([]); for (let i = 0; i < R.GOAL; i++) { expect(r.won).toBe(false); R.take(r, 0); solve(r); R.bank(r, []); }
    expect(r.won).toBe(true); expect(R.readRun(JSON.stringify(r))).toEqual(r);
    R.take(r, 1); expect(R.readRun(JSON.stringify(r))).toEqual(r);
    for (const bad of [null, '', '{}', '[]', 'x', '{"saved":1,"flakes":2,"miss":0,"offer":[1,2,3]}']) expect(R.readRun(bad)).toBeNull();
  });
});
