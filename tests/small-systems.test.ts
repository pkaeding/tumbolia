import { describe, expect, it } from 'vitest';
import * as B from '../src/core/butterfly';
import { differsAt, escape } from '../src/core/diagonal';
import * as PQ from '../src/core/pq';
import * as P from '../src/core/primes';
import * as S from '../src/core/sequences';
import * as T from '../src/core/shepard';

describe('pq', () => {
  const s = (x: number, y: number, z: number) => PQ.write({ x, y, z });
  it('knows its axioms', () => { expect(PQ.isAxiom('--p-q---')).toBe(true); expect(PQ.isAxiom('--p--q----')).toBe(false); expect(PQ.isAxiom('p-q-')).toBe(false); });
  it('proves exactly the true sums', () => { for (let x = 1; x < 7; x++) for (let y = 1; y < 7; y++) for (let z = 1; z < 14; z++) expect(PQ.isTheorem(s(x, y, z))).toBe(x + y === z); });
  it('the modified system also proves sums that are one short', () => { for (let x = 1; x < 6; x++) for (let y = 1; y < 6; y++) for (let z = 1; z < 12; z++) expect(PQ.isTheorem(s(x, y, z), 'modified')).toBe(z === x + y || z === x + y - 1); });
  it('shows its work', () => {
    const d = PQ.derive('--p---q-----')!;
    expect(d).toEqual(['--p-q---', '--p--q----', '--p---q-----']);
    d.slice(1).forEach((l, i) => expect(PQ.next(d[i]!)).toBe(l));
  });
  it('refuses nonsense', () => { for (const x of ['', 'pq', '-p-p-q-', '-q-p--']) { expect(PQ.parse(x)).toBeNull(); expect(PQ.isTheorem(x)).toBe(false); } });
  it('reads both ways', () => { const c = PQ.parse('--p---q-----')!; expect(PQ.READINGS.plus.say(c)).toBe('2 plus 3 equals 5'); expect(PQ.READINGS.taken.say(c)).toBe('2 equals 3 taken from 5'); });
});

describe('sequences, against the OEIS', () => {
  it('G, A005206', () => expect(S.G(20)).toEqual([0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 9, 10, 11, 11, 12, 12]));
  it('G is the golden ratio in disguise', () => S.G(3000).forEach((g, n) => expect(g).toBe(Math.floor((n + 1) / S.GOLDEN))));
  it('H, A005374', () => expect(S.H(20)).toEqual([0, 1, 1, 2, 3, 4, 4, 5, 5, 6, 7, 7, 8, 9, 10, 10, 11, 12, 13, 13, 14]));
  it('Q, A005185', () => { const q = S.Q(1000); expect(q.slice(1, 21)).toEqual([1, 1, 2, 3, 3, 4, 5, 5, 6, 6, 6, 8, 8, 8, 10, 9, 10, 11, 11, 12]); expect(q[1000]).toBe(502); });
  it('F and M, A005378 and A005379', () => {
    const { F, M } = S.married(20);
    expect(F).toEqual([1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 8, 8, 9, 9, 10, 11, 11, 12, 13]);
    expect(M).toEqual([0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 12]);
  });
  it('the tree of G holds every number once and forks in one or two', () => {
    const t = S.tree(S.G(500));
    expect(t.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 499 }, (_, i) => i + 2)); // 0 and 1 are roots or loops
    t.slice(2, 300).forEach(c => expect([1, 2]).toContain(c.length));
  });
  it('short calls stay short', () => { expect(S.Q(1)).toEqual([0, 1]); expect(S.G(0)).toEqual([0]); });
  it('27 takes 111 steps and climbs to 9232', () => { const { path, arrived } = S.wondrous(27n); expect(arrived).toBe(true); expect(path).toHaveLength(112); expect(path.reduce((a, b) => (a > b ? a : b))).toBe(9232n); });
  it('gives up when told, and says so', () => { expect(S.wondrous(27n, 10).arrived).toBe(false); expect(S.wondrous(1n).path).toEqual([1n]); expect(() => S.wondrous(0n)).toThrow(); });
});

describe('primes as ground', () => {
  it('are what the composites leave', () => { expect(P.primes(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]); expect(P.primes(1)).toEqual([]); expect(P.primes(10_000)).toHaveLength(1229); });
  it('every composite shows its factors', () => P.composites(500).forEach(c => { expect(c.by[0] * c.by[1]).toBe(c.n); expect(P.isPrime(c.n)).toBe(false); }));
  it('figure and ground share nothing and miss nothing', () => expect([...P.primes(200), ...P.composites(200).map(c => c.n)].sort((a, b) => a - b)).toEqual(Array.from({ length: 199 }, (_, i) => i + 2)));
  it('there is always another', () => { const l = [2, 3, 5, 7, 11, 13]; expect(P.another(l)).toBe(59); expect(P.another([])).toBe(2); expect(P.isPrime(P.another([3, 7]))).toBe(true); });
});

describe('the diagonal', () => {
  it('escapes every row', () => {
    const rows = Array.from({ length: 40 }, (_, r) => (i: number) => (i * i + r) % 10), made = escape(rows, x => (x + 1) % 10);
    rows.forEach((_, i) => expect(differsAt(rows, made, i)).toBe(i));
  });
  it('even when the escape is added to the list', () => {
    const rows: ((i: number) => boolean)[] = [() => false];
    for (let k = 0; k < 20; k++) { const m = escape(rows, x => !x); expect(rows.some(r => m.every((x, i) => r(i) === x))).toBe(false); rows.push(i => m[i] ?? false); }
  });
});

describe('the butterfly', () => {
  it('has one band with no field, from -4 to 4', () => { const [[a, b]] = B.bands(0, 1) as [[number, number]]; expect(a).toBeCloseTo(-4); expect(b).toBeCloseTo(4); });
  it('touches in the middle at one half', () => { const e = B.bands(1, 2).flat(); [-2 * Math.SQRT2, 0, 0, 2 * Math.SQRT2].forEach((x, i) => expect(e[i]).toBeCloseTo(x)); });
  it('has the known edges at one third', () => { const r = Math.sqrt(3); [-1 - r, -2, 1 - r, r - 1, 2, 1 + r].forEach((x, i) => expect(B.bands(1, 3).flat()[i]).toBeCloseTo(x)); });
  it('is symmetric, in order, and without overlaps', () => {
    for (const [p, q] of B.fluxes(12)) {
      const b = B.bands(p, q), mirror = B.bands(q - p, q);
      expect(b).toHaveLength(q);
      b.forEach(([lo, hi], i) => {
        expect(hi).toBeGreaterThanOrEqual(lo); if (i) expect(lo).toBeGreaterThanOrEqual(b[i - 1]![1] - 1e-9);
        expect(lo).toBeCloseTo(-b[q - 1 - i]![1], 8); expect(lo).toBeCloseTo(mirror[i]![0], 8); expect(Math.abs(hi)).toBeLessThanOrEqual(4 + 1e-9);
      });
    }
  });
  it('lists fractions once, in order', () => { expect(B.fluxes(4)).toEqual([[0, 1], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [1, 1]]); expect(() => B.bands(2, 4)).toThrow(); });
});

describe('Shepard tones', () => {
  it('an octave up is the same tone', () => { for (const h of [0, 0.25, 0.875]) expect(T.tone(h + 1)).toEqual(T.tone(h + 2)); });
  it('has no seam where it wraps', () => {
    const before = T.tone(1 - 1e-7), after = T.tone(1);
    // One partial slips off the top as another enters at the bottom, both silent.
    for (const p of before) { const twin = after.find(q => Math.abs(q.hz / p.hz - 1) < 1e-6); if (twin) expect(twin.gain).toBeCloseTo(p.gain, 6); else expect(p.gain).toBeCloseTo(0, 6); }
  });
  it('is always equally loud', () => { for (let h = 0; h < 1; h += 0.07) expect(T.tone(h).reduce((a, p) => a + p.gain, 0)).toBeCloseTo(1, 10); });
  it('is silent at the ends', () => { expect(T.loudness(0)).toBe(0); expect(T.loudness(1)).toBe(0); expect(T.loudness(0.5)).toBe(1); });
  it('climbs by twelve small steps and arrives where it began', () => { for (let i = 0; i < 12; i++) expect(T.heardStep(i, i + 1)).toBe(1); expect(T.heardStep(0, 12)).toBe(0); expect(T.heardStep(0, 11)).toBe(-1); expect(T.heardStep(0, 6)).toBe(6); });
});
