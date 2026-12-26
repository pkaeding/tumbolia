import { describe, expect, it } from 'vitest';
import { isPrime } from '../src/core/primes';
import { spiralAt, struckBy } from '../src/core/spiral';
import { kinds, machine, parse, Runner, sample } from '../src/core/stoppers';
import * as T from '../src/core/tiling';

/** Repeatable chance. */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const HOWS: T.Symmetry[] = ['slide', 'glide', 'turn'];
const designs = [T.JERBOA, T.TWINS, T.PLAIN, ...Array.from({ length: 12 }, (_, k) => T.chance(dice(k + 1), 2 + (k % 4)))];

describe.each(HOWS)('the plane under %s', (how) => {
  it('covers every point exactly once', () => {
    const r = dice(99);
    for (const d0 of designs) {
      const d = T.settle(d0, how), rings: T.P2[][] = [];
      for (let i = -2; i < 6; i++) for (let j = -2; j < 6; j++) rings.push(T.tile(d, how, i, j));
      for (let k = 0; k < 60; k++) { const p: T.P2 = [r() * 4, r() * 4], w = rings.map((x) => T.winding(x, p)); expect(w.every((x) => x === 0 || x === 1)).toBe(true); expect(w.filter(Boolean)).toHaveLength(1); }
    }
  });
  it('keeps the area: figure and ground always make two squares', () => designs.forEach((d0) => {
    const d = T.settle(d0, how), [a, b, c, e] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => T.area(T.tile(d, how, i!, j!)));
    expect(a! + b!).toBeCloseTo(2, 10); expect(c).toBeCloseTo(a!, 10); expect(e).toBeCloseTo(b!, 10);
  }));
  it('gives neighbours the same line, to the last bit', () => {
    const d = T.settle(T.JERBOA, how), a = T.tile(d, how, 0, 0).map(String), b = new Set(T.tile(d, how, 1, 0).map(String));
    expect(a.filter((p) => b.has(p)).length).toBeGreaterThanOrEqual(12);
  });
  it('makes every even row the same as the first', () => { const d = T.settle(T.JERBOA, how); T.tile(d, how, 1, 2).forEach((p, k) => { const q = T.tile(d, how, 1, 0)[k]!; expect(p[0]).toBeCloseTo(q[0]); expect(p[1] - 2).toBeCloseTo(q[1]); }); });
});
it('chance always fits', () => { for (let k = 0; k < 60; k++) for (const how of HOWS) expect(T.fits(T.chance(dice(k + 40), 3), how)).toBe(true); });
it('our own two fit without help', () => { expect(T.fits(T.JERBOA, 'slide')).toBe(true); expect(T.fits(T.JERBOA, 'glide')).toBe(true); expect(T.fits(T.TWINS, 'slide')).toBe(true); });
it('twins are the same shape', () => { const a = T.tile(T.TWINS, 'slide', 0, 0), b = T.tile(T.TWINS, 'slide', 1, 0); a.forEach((p, k) => { expect(b[k]![0] - 1).toBeCloseTo(p[0]); expect(b[k]![1]).toBeCloseTo(p[1]); }); });
it('never lets a pull tear the plane', () => {
  const r = dice(7); let d = T.JERBOA;
  for (let k = 0; k < 150; k++) { const s = T.SIDES[Math.floor(r() * 4)]!; d = T.pull(d, 'glide', s, Math.floor(r() * d[s].length), [r() * 3 - 1, r() * 3 - 1]); expect(T.fits(d, 'glide')).toBe(true); }
  expect(d).not.toEqual(T.JERBOA);
});
it('sees a ring that crosses itself', () => expect(T.isSimple([[0, 0], [1, 1], [1, 0], [0, 1]])).toBe(false));
it('keeps eyes inside', () => { const t = T.tile(T.JERBOA, 'slide', 0, 0); expect(T.winding(t, T.inside(t, [0.5, 0.1]))).toBe(1); expect(T.inside(t, T.JERBOA.figureEye)).toEqual(T.JERBOA.figureEye); });

describe('the spiral', () => {
  it('starts as Ulam drew it', () => expect([[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1]].map(([x, y]) => spiralAt(x!, y!))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  it('uses every number once, and steps to a neighbour each time', () => {
    const where = new Map<number, [number, number]>(); for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) where.set(spiralAt(x, y), [x, y]);
    for (let n = 1; n < 225; n++) { const a = where.get(n)!, b = where.get(n + 1)!; expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBe(1); }
  });
  it('so odd numbers stay on one colour', () => { for (let x = -9; x < 9; x++) for (let y = -9; y < 9; y++) expect(Math.abs(spiralAt(x, y) % 2)).toBe(Math.abs((x + y + 1) % 2)); });
  it('strikes out what is made and leaves the primes', () => { for (let n = 2; n < 900; n++) expect(struckBy(n) === 0).toBe(isPrime(n)); expect(struckBy(91)).toBe(7); expect(struckBy(1)).toBe(1); });
});
describe('little machines', () => {
  it('can be followed step by step, from where the head began', () => {
    const r = new Runner(parse('1RB1LB_1LA1RZ')), seen: number[] = []; while (!r.stopped) { expect(r.next.write).toBe(1); r.run(1); seen.push(r.place); }
    expect(seen).toEqual([1, 0, -1, -2, -1, 0]); expect([-3, -2, -1, 0, 1, 2].map((p) => r.mark(p))).toEqual([0, 1, 1, 1, 1, 0]);
    const far = new Runner(parse('1RA1RA')); far.run(500); expect(far.place).toBe(500); expect(far.mark(0)).toBe(1); expect(far.mark(500)).toBe(0);
  });
  const stops = (t: string) => { const r = new Runner(parse(t)); r.run(5e7); return [r.stopped, r.steps, r.ones]; };
  it('two states: six steps, four ones', () => expect(stops('1RB1LB_1LA1RZ')).toEqual([true, 6, 4]));
  it('four states: 107 steps, thirteen ones', () => expect(stops('1RB1LB_1LA0LC_1RZ1LD_1RD0RA')).toEqual([true, 107, 13]));
  it('five states: 47,176,870 steps, 4098 ones', () => expect(stops('1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA')).toEqual([true, 47_176_870, 4098]), 60_000);
  it('has exact numbers for all of them', () => { expect(kinds(5)).toBe(24 ** 10); expect(Number.isSafeInteger(kinds(5))).toBe(true); expect(machine(0, 2)).toHaveLength(4); for (let k = 0; k < 500; k++) expect(sample(k, 5)).toBeLessThan(kinds(5)); expect(new Set(Array.from({ length: 700 }, (_, k) => sample(k, 5))).size).toBe(700); });
});
