import { describe, expect, it } from 'vitest';
import * as L from '../src/core/loop';

const seeds: L.Similar[] = Array.from({ length: 11 }, (_, i) => ({
  scale: 0.05 + 0.01 * i,
  turn: L.aboutAxis([1, i, 2], 0.3 + i * 0.5),
  shift: [0.4 * Math.sin(i), 0.1, 0.4 * Math.cos(i)] as L.V3,
}));
const near = (a: readonly number[], b: readonly number[], digits = 9) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, digits));
const sameTurn = (a: L.Quat, b: L.Quat) => expect(Math.abs(a.reduce((s, x, i) => s + x * b[i]!, 0))).toBeCloseTo(1, 9);
const p: L.V3 = [0.3, -0.2, 0.7];

describe('similarities', () => {
  it('turns a quarter the right way', () => near(L.turned(L.aboutAxis([0, 1, 0], Math.PI / 2), [0, 0, 1]), [1, 0, 0]));
  it('goes in and out again', () => seeds.forEach(s => near(L.out(s, L.into(s, p)), p)));
  it('has an inverse', () => seeds.forEach(s => { near(L.out(L.inverse(s), p), L.into(s, p)); near(L.compose(s, L.inverse(s)).shift, [0, 0, 0]); }));
  it('composes in the right order', () => near(L.out(L.compose(seeds[1]!, seeds[2]!), p), L.out(seeds[1]!, L.out(seeds[2]!, p))));
  it('accepts good seeds and refuses bad ones', () => {
    seeds.forEach(s => expect(L.faulty(s)).toBeNull());
    expect(L.faulty({ ...L.SAME })).toMatch(/smaller/);
    expect(L.faulty({ ...L.SAME, scale: 0.5, shift: [0.6, 0, 0] })).toMatch(/inside/);
    expect(L.faulty({ scale: 0.1, turn: [0, 0, 0, 2], shift: [0, 0, 0] })).toMatch(/unit/);
  });
});

describe('the spiral', () => {
  it('has an eye that does not move', () => seeds.forEach(s => {
    const c = L.eye(s); near(L.out(s, c), c);
    for (const t of [0.2, 0.7, 3]) near(L.out(L.spiral(s, t), c), c);
  }));
  it('starts still and ends at the seed', () => seeds.forEach(s => {
    near(L.out(L.spiral(s, 0), p), p); near(L.out(L.spiral(s, 1), p), L.out(s, p));
  }));
  it('two halves make a whole', () => seeds.forEach(s => {
    const h = L.spiral(s, 0.5); near(L.out(h, L.out(h, p)), L.out(s, p));
  }));
  it('arrives with the view it left with', () => seeds.forEach(s => {
    const pose: L.Pose = { at: p, turn: L.aboutAxis([1, 2, 3], 1) };
    const end = L.poseInto(s, L.poseOut(L.spiral(s, 1), pose));
    near(end.at, pose.at); sameTurn(end.turn, pose.turn);
  }));
});

describe('the endless nest', () => {
  const start: L.Place = { chamber: 0, depth: 0, pose: { at: [0, 0.2, 0.95], turn: L.STILL } };
  const inward = (from: L.Place) => L.settle({ ...from, pose: L.poseOut(seeds[from.chamber]!, from.pose) }, seeds);
  const outward = (from: L.Place) => L.settle({ ...from, pose: L.poseInto(seeds[L.mod(from.chamber - 1, 11)]!, from.pose) }, seeds);

  it('stays put when nothing is crossed', () => expect(L.settle(start, seeds)).toEqual(start));
  it('eleven steps inward come home', () => {
    let at = start; const seen = [];
    for (let i = 0; i < 11; i++) { seen.push(at.chamber); at = inward(at); }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(at.chamber).toBe(0); expect(at.depth).toBe(11); expect(L.laps(at.depth, 11)).toBe(1);
    near(at.pose.at, start.pose.at);
  });
  it('is as exact after a thousand laps', () => {
    let at = start; for (let i = 0; i < 11000; i++) at = inward(at);
    expect(at.depth).toBe(11000); near(at.pose.at, start.pose.at, 8); sameTurn(at.pose.turn, start.pose.turn);
  });
  it('and a hundred laps outward', () => {
    let at = start; for (let i = 0; i < 1100; i++) at = outward(at);
    expect(at.depth).toBe(-1100); expect(at.chamber).toBe(0); near(at.pose.at, start.pose.at, 8);
  });
  it('does not flicker on the edge', () => {
    for (const r of [0.985, 1, 1.015]) {
      const s = seeds[0]!, at = L.out(s, [0, 0, r]);
      const outside = L.settle({ chamber: 0, depth: 0, pose: { at, turn: L.STILL } }, seeds);
      expect(outside.chamber).toBe(0);
      const inside: L.Place = { chamber: 1, depth: 1, pose: { at: [0, 0, r], turn: L.STILL } };
      expect(L.settle(inside, seeds).chamber).toBe(1);
    }
  });
  it('frames agree with each other', () => {
    const f = L.frames(0, seeds, 2, 2);
    expect(f.map(x => x.chamber)).toEqual([9, 10, 0, 1, 2]);
    expect(f.map(x => x.level)).toEqual([-2, -1, 0, 1, 2]);
    for (let i = 0; i < 4; i++) near(L.out(f[i + 1]!.to, p), L.out(f[i]!.to, L.out(seeds[f[i]!.chamber]!, p)), 6);
  });
  it('counts laps both ways', () => { expect(L.laps(10, 11)).toBe(0); expect(L.laps(-10, 11)).toBe(0); expect(L.laps(-22, 11)).toBe(-2); });
});
