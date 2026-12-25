import { describe, expect, it } from 'vitest';
import { act, FLASHES, FULL, lit, pull, REST, shortest, START, won, type Pair, type State } from '../src/core/tangle';
describe('rules that change rules', () => {
  it('a row flips the next where it is lit, and doing it twice undoes it', () => {
    expect(act([0b1100, 0b1010, 0, 0], 0)).toEqual([0b1100, 0b0110, 0, 0]); for (let i = 0; i < 4; i++) expect(act(act(START, i), i)).toEqual(START);
    expect(act(START, 3)[0]).toBe(START[0]! ^ START[3]!); expect(lit(0b1001)).toEqual([true, false, false, true]);
  });
  it('can be won, and only by letting the bottom act on the top', () => {
    const path = shortest(START)!; expect(won(path.reduce(act, START))).toBe(true); expect(path).toContain(3); expect(path).toHaveLength(5);
    expect(shortest(START, [0, 1, 2])).toBeNull(); expect(shortest([0, 0, 0, FULL])).toEqual([]); expect(shortest([0, 0, 0, 0])).toBeNull();
  });
  it('no row ever goes dark if the four start out independent', () => { let s: State = START; for (let i = 0; i < 500; i++) { s = act(s, (i * i + (i >> 2)) % 4); expect(s.every(Boolean)).toBe(true); } });
});
describe('the two puppets', () => {
  const run = (p: Pair, seconds: number) => { let far = 0; for (let t = 0; t < seconds; t += 1 / 60) { p = pull(p, 1 / 60); if (t > seconds - 20) far = Math.max(far, Math.abs(p.left)); } return far; };
  it('rest if never touched', () => expect(run(REST, 60)).toBe(0));
  it('go on for ever from one touch, and stay within reach', () => { const a = run({ ...REST, left: 0.05 }, 300); expect(a).toBeGreaterThan(0.4); expect(a).toBeLessThan(1.6); });
});
it('the mirror cannot flash more than three times a second', () => expect(FLASHES).toBeLessThan(3));
