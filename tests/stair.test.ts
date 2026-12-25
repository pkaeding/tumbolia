import { describe, expect, it } from 'vitest';
import { stair, type P } from '../src/core/stair';
const eye: P = [13, 18, 13], s = stair(eye, [-4, -2, -4], 3, 2.4, 0.72);
const sub = (a: P, b: P) => a.map((x, i) => x - b[i]!) as unknown as P, len = (a: P) => Math.hypot(...a);
describe('the stair that only climbs', () => {
  it('climbs at every step', () => { for (let k = 1; k <= s.count; k++) expect(s.at(k).p[1]).toBeGreaterThan(s.at(k - 1).p[1]); });
  it('ends exactly in front of where it began, seen from the eye', () => {
    const a = sub(s.at(0).p, eye), b = sub(s.at(s.count).p, eye);
    a.forEach((x, i) => expect(b[i]).toBeCloseTo(x * s.shrink, 9));
  });
  it('makes the last step the same size to the eye as the first', () => {
    const seen = (k: number) => s.at(k).scale / len(sub(s.at(k).p, eye));
    expect(seen(s.count)).toBeCloseTo(seen(0), 12);
  });
  it('does not really close: the ends are far apart', () => expect(len(sub(s.at(0).p, s.at(s.count).p))).toBeGreaterThan(4));
});
