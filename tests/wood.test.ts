import { CHAMBERS } from '../src/content/order';
import { describe, expect, it } from 'vitest';
import { bands, fluxes } from '../src/core/butterfly';
import * as S from '../src/core/sequences';
import * as W from '../src/core/spectrum';
import * as T from '../src/core/wood';

describe('trees', () => {
  it('nesting twice is G, three times is H, once is halving', () => { expect(T.nest(2, 400)).toEqual(S.G(400)); expect(T.nest(3, 400)).toEqual(S.H(400)); T.nest(1, 400).forEach((x, n) => expect(x).toBe(Math.ceil(n / 2))); });
  it('is what the words under Dig say it is', () => {
    const g = S.G(400), q = S.Q(12), dig = CHAMBERS.find((c) => c.id === 'recursion')!.dig.join('\n');
    expect([g[7], g[4], g[8]]).toEqual([4, 3, 5]); expect(dig).toContain('7 hangs from 4'); for (let n = 1; n <= 400; n++) expect(g[n]).toBe(Math.floor((n + 1) / 1.618034));
    const storeys = [3]; for (const size of [2, 3, 5, 8]) { const from = storeys.at(-1)! + 1, next = g.map((v, n) => [v, n]).filter(([v, n]) => n! >= from && storeys.slice(-({ 2: 1, 3: 2, 5: 3, 8: 5 }[size]!)).includes(v!)).map(([, n]) => n!); expect(next).toHaveLength(size); storeys.push(...next); }
    expect(q.slice(1, 8)).toEqual([1, 1, 2, 3, 3, 4, 5]); expect(q[7 - q[5]!]! + q[7 - q[6]!]!).toBe(5); expect([q[7 - 3], q[7 - 4]]).toEqual([3, 2]);
  });
  it('says its working in words', () => { expect(T.inWords(S.G(20), 2, 14)).toBe('Where does 14 hang? One less is 13. 13 hangs from 8. 8 hangs from 5. Take 5 from 14 and you get 9. So 14 hangs from 9.'); expect(T.inWords(S.G(20), 2, 2)).toContain('1 hangs from itself.'); expect(T.inWords(S.G(20), 2, 1)).toContain('begins'); });
  it('shows its working', () => { expect(T.working(S.G(20), 2, 'G', 14)).toBe('G(14) = 14 - G(G(13)) = 14 - G(8) = 14 - 5 = 9'); expect(T.lookups(S.G(20), 2, 14)).toEqual([13, 8, 5]); });
  it('grows Fibonacci levels from 3', () => { const t = T.grow(S.G(700), 3, 8); expect(Array.from({ length: 9 }, (_, l) => t.filter((x) => x.level === l).length)).toEqual([1, 2, 3, 5, 8, 13, 21, 34, 55]); });
  it('has a branch that is the whole tree again', () => {
    for (const d of [1, 2, 3, 4]) { const a = T.nest(d, 6000), c = T.crown(d), all = T.grow(a, c, 9), copy = all.filter((t) => t.level > 0 && T.shape(a, t.n, 6) === T.shape(a, c, 6)); expect(copy.length, `deep ${d}`).toBeGreaterThan(3); expect(T.shape(a, c, 1)).toBe('(..)'); }
  });
  it('any fork is the whole tree again', () => { for (const d of [1, 2, 3, 4]) { const a = T.nest(d, 9000), whole = T.shape(a, T.crown(d), 6); for (let n = T.crown(d); n < 40; n++) { const c = T.copyAt(a, n); expect(c).toBeGreaterThanOrEqual(n); expect(T.shape(a, c, 6), `deep ${d}, ${n}`).toBe(whole); } } });
  it('mirrors: twice in the glass is where we began, near enough to the foot', () => { const g = S.G(2000), m = T.mirrored(g, 200); expect(m.slice(1, 15)).toEqual([1, 1, 2, 3, 3, 4, 5, 5, 6, 6, 7, 8, 8, 9]); expect(T.mirrored(T.mirrored(g, 987), 200)).toEqual(g.slice(0, 201).map((x, i) => (i === 1 ? 1 : x))); });
});
describe('the stack', () => {
  it('gives back the last in first, and tells when it is home', () => {
    const s = new T.Stack(); s.push('a'); s.push('b'); expect(s.key).toBe(2); expect(s.pop()).toEqual({ frame: { kind: 'b', key: 2 }, home: null }); s.push('c');
    expect(s.pop()!.frame.kind).toBe('c'); expect(s.pop()!.home).toEqual(['a', 'b']); expect(s.pop()).toBeNull(); expect(s.key).toBe(0);
  });
});
describe('the fast butterfly', () => {
  it('agrees with the slow one', () => { for (const [p, q] of fluxes(17)) bands(p, q).forEach(([a, b], i) => { const e = W.edges(p, q); expect(e[2 * i], `${p}/${q}`).toBeCloseTo(a, 7); expect(e[2 * i + 1]).toBeCloseTo(b, 7); }); });
  it('finds a few bands without finding all of them', () => { for (const [p, q, a, b] of [[3, 8, 2, 6], [5, 13, 3, 10], [47, 128, 40, 88], [89, 243, 100, 143]] as const) { const all = W.edges(p, q); W.edgesBetween(p, q, a, b, 1e-9).forEach((x, k) => expect(x).toBeCloseTo(all[2 * a + k]!, 7)); } });
  it('knows one half and one third', () => { expect(W.edges(1, 2)[0]).toBeCloseTo(-2 * Math.SQRT2); expect(W.edges(1, 3)[5]).toBeCloseTo(1 + Math.sqrt(3)); });
  it('stays in order for long fractions', () => { const e = W.edges(233, 610); for (let i = 1; i < e.length; i++) expect(e[i]! - e[i - 1]!).toBeGreaterThan(-1e-9); });
  it('numbers its wings', () => {
    expect([W.wing(1, 3, 1), W.wing(1, 3, 2)]).toEqual([1, -1]); expect([1, 2, 3, 4].map((r) => W.wing(2, 5, r))).toEqual([-2, 1, -1, 2]);
    for (const [p, q] of fluxes(20)) for (let r = 1; r < q; r++) expect(W.below(p, q, W.wing(p, q, r))).toBe(r);
  });
  it('finds the simplest fraction', () => { expect(W.simplest(0.3, 0.34)).toEqual([1, 3]); expect(W.simplest(0.34, 0.39)).toEqual([3, 8]); expect(W.simplest(0.14159, 0.1416)).toEqual([16, 113]); });
  it('finds butterflies inside, squeezed the way the whole is', () => {
    const w = W.inner(W.WHOLE, 0.36); expect([w.from, w.to, W.middle(w)]).toEqual([[1, 3], [2, 5], [3, 8]]); expect(w.rim).toBe(-1);
    const v = W.inner(w, 0.36); expect([v.from, v.to, W.middle(v)]).toEqual([[4, 11], [7, 19], [11, 30]]); expect(v.rim).toBe(-4);
    expect(W.inner(W.WHOLE, 0.1).to).toEqual([1, 3]); expect(W.inner(W.WHOLE, 0.9)).toMatchObject({ from: [2, 3], to: [1, 1] });
  });
  it('and each has the same wings about its middle, one pair above and one below', () => {
    let w = W.WHOLE; const sizes: number[] = [];
    for (let k = 0; k < 3; k++) {
      const [p, q] = W.middle(w), r = W.row(w, p, q); expect(q % 2).toBe(0); expect(r.edges.length % 4).toBe(0); // bands touch in the middle, at zero
      expect(r.edges[r.edges.length / 2]!).toBeCloseTo(0, 3); sizes.push(r.edges.at(-1)!); w = W.inner(w, 0.36);
    }
    expect(sizes[0]).toBeGreaterThan(sizes[1]! * 2); expect(sizes[1]).toBeGreaterThan(sizes[2]! * 2);
  });
  it('has the same number of bands inside as the whole has at the same place', () => {
    for (const x of [0.1, 0.36, 0.41, 0.64, 0.9]) { const w = W.inner(W.WHOLE, x); for (const [p, q] of W.lines(w, 25)) { const [lp, lq] = W.unsqueezed(w, p, q), r = W.row(w, p, q); expect(r.edges.length / 2, `${p}/${q}`).toBe(lq); expect(lp / lq).toBeGreaterThan(0); expect(lp / lq).toBeLessThan(1); } }
  });
  it('covers a window with one line in each place', () => { const l = W.lines(W.WHOLE, 90); l.forEach(([p, q], k) => { expect(p / q).toBeGreaterThan(k / 90 - 1e-12); expect(p / q).toBeLessThan((k + 1) / 90 + 1e-12); }); });
});
