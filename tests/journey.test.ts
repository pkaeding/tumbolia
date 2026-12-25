import { describe, expect, it } from 'vitest';
import { eye, HOME, rail, SKIN, split, towards, viewFrom, type Rail } from '../src/engine/journey';

const a: Rail = { seed: [3, 2, -1], seedRadius: 0.8, radius: 40, home: { focus: [0, 1, 0], yaw: 0.7, pitch: 0.4, dist: 18 } };
const b: Rail = { seed: [-2, 1, 4], seedRadius: 1.1, radius: 40, home: { focus: [1, 0, 0], yaw: -2.6, pitch: 0.1, dist: 22 } };
const from = { yaw: 0.2, pitch: 0 };

describe('the way through the nest', () => {
  it('crosses a skin without moving the eye or turning the head', () => {
    const out = rail(a, 1, from), e = eye(out), scale = a.seedRadius / b.radius;
    const inn = rail(b, 0, a.home), i = eye(inn);
    for (const k of [0, 1, 2] as const) expect(i[k] * scale + a.seed[k]).toBeCloseTo(e[k], 9);
    expect(Math.cos(inn.yaw - out.yaw)).toBeCloseTo(1, 12);
    expect(inn.pitch).toBeCloseTo(out.pitch, 12);
  });
  it('stands at home at HOME', () => expect(rail(a, HOME, from)).toEqual({ ...a.home, dist: expect.closeTo(18, 9) }));
  it('never jumps', () => {
    let last = eye(rail(a, 0, from));
    for (let u = 0.001; u <= 1; u += 0.001) {
      const e = eye(rail(a, u, from));
      expect(Math.hypot(e[0] - last[0], e[1] - last[1], e[2] - last[2])).toBeLessThan(0.4);
      last = e;
    }
  });
  it('stays outside the seed', () => {
    for (let u = HOME; u <= 1; u += 0.01) {
      const e = eye(rail(a, u, from));
      expect(Math.hypot(e[0] - 3, e[1] - 2, e[2] + 1)).toBeGreaterThanOrEqual(a.seedRadius * SKIN - 1e-9);
    }
  });
  it('wraps for ever, both ways', () => {
    expect(split(11.25, 11)).toEqual({ chamber: 0, u: 0.25, lap: 1 });
    expect(split(-0.25, 11)).toEqual({ chamber: 10, u: 0.75, lap: -1 });
  });
  it('takes the short way round', () => {
    expect(towards(0.45, 10, 11)).toBeCloseTo(-0.55);
    expect(towards(10.45, 0, 11)).toBeCloseTo(11.45);
    expect(towards(24, 3, 11)).toBeCloseTo(25.45);
  });
  it('turns an eye and a focus into a view and back', () => {
    const e = eye(viewFrom([4, 9, -7], [1, 2, 3]));
    [4, 9, -7].forEach((x, k) => expect(e[k as 0]).toBeCloseTo(x, 9));
  });
});
