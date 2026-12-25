import { describe, expect, it } from 'vitest';
import { WHOLE, drawable, inner, innerDrawable, type Window } from '../src/core/spectrum';
describe('going into smaller butterflies', () => {
  it('at any three places, one inside another, there is still a butterfly to see', () => {
    const places = [0.02, 0.3, 0.36, 0.45, 0.4999, 0.55, 0.64, 0.97];
    // The line counts of the lowest and the highest quality.
    for (const rows of [170, 340]) { const into = (w: Window, left: number, path: number[]) => { if (!left) return; for (const x of places) { const n = innerDrawable(w, x, rows); expect(drawable(n, rows), [rows, ...path, x].join(' ')).toBeGreaterThan(0.8); into(n, left - 1, [...path, x]); } }; into(WHOLE, 3, []); }
  });
  it('gives the very one asked for when it can be drawn', () => { for (const x of [0.1, 0.36, 0.7]) expect(innerDrawable(WHOLE, x, 200)).toEqual(inner(WHOLE, x)); });
  it('stays on the side that was touched', () => { let w = WHOLE; for (let i = 0; i < 3; i++) { const n = innerDrawable(w, 0.499, 200), mid = (w.from[0] + w.to[0]) / (w.from[1] + w.to[1]); expect(n.to[0] / n.to[1]).toBeLessThan(mid + 1e-12); w = n; } });
});
