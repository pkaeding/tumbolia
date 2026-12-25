import { describe, expect, it } from 'vitest';
import * as R from '../src/core/record';
import chamber from '../src/content/chambers/record';

/** A small generator of random numbers, so that a failure can be repeated. */
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const design = (felt = 0): R.Design => { const f = (k: keyof R.Design) => R.RANGE[k][0] + (R.RANGE[k][1] - R.RANGE[k][0]) * rnd(); return { horn: f('horn'), plate: f('plate'), spring: f('spring'), box: f('box'), felt }; };
const many = (n: number, felt = 0) => Array.from({ length: n }, () => design(felt));
const corners = Array.from({ length: 16 }, (_, i): R.Design => ({ horn: R.RANGE.horn[i & 1]!, plate: R.RANGE.plate[(i >> 1) & 1]!, spring: R.RANGE.spring[(i >> 2) & 1]!, box: R.RANGE.box[(i >> 3) & 1]!, felt: 0 }));

describe('the parts', () => {
  it('have the notes the textbooks give', () => {
    const at = Object.fromEntries(R.parts({ horn: 1, plate: 3, spring: 39.478, box: 50, felt: 0 }).map((a) => [a.name, a.hz]));
    expect(at.horn).toBeCloseTo(85.75); expect(at.spring).toBeCloseTo(100, 2); expect(at.plate).toBeCloseTo(164, 0); expect(at.box).toBeCloseTo(77.2, 1);
  });
  it('swing Q times as far at their own note, and just follow far below it', () => {
    const a = R.parts(design())[1]!; expect(R.gain(a, a.hz)).toBeCloseTo(a.q); expect(R.gain(a, a.hz / 100)).toBeCloseTo(1, 3); expect(R.gain(a, a.hz * 10)).toBeLessThan(0.02);
  });
  it('behave in time as the formula says', () => {
    const p: R.Design = { horn: 1, plate: 3, spring: 20, box: 50, felt: 0 }, hz = 60, out = R.run(p, hz, 14);
    for (const a of R.parts(p)) expect(out.frames[a.name]!.at(-1)! * a.limit).toBeCloseTo(R.gain(a, hz), 0);
  });
});
describe('the Cutter', () => {
  it('breaks every player there is, with its own record', () => {
    for (const p of [...corners, ...many(300)]) { const d = R.cut(R.steady(p)); expect(d.strain).toBeGreaterThan(1.3); expect(R.breaks(R.steady(p), d)).toBe(true); }
  });
  it('and the player really does shake itself to pieces when the record is played', () => {
    for (const p of [...corners.slice(0, 4), ...many(12)]) { const d = R.cut(R.steady(p)), out = R.run(p, d.hz); expect(out.broke?.name).toBe(d.aim); expect(out.broke!.at).toBeLessThan(R.SWELL); expect(out.broke!.at).toBeGreaterThan(2); }
  });
  it('cannot break a player with enough felt, which then cannot play its own record', () => {
    for (const p of many(150, 0.95)) { const d = R.cut(R.steady(p)); expect(d.strain).toBeLessThan(1); const own = R.parts(p)[1]!.hz; expect(R.truth(p, own)).toBeLessThan(0.06); }
    const p = design(0.95); expect(R.run(p, R.cut(R.steady({ ...p, felt: 0 })).hz).broke).toBeNull();
  });
  it('no player is both faithful to everything and safe', () => {
    for (const felt of [0, 0.2, 0.4, 0.6, 0.8, 1]) for (const p of many(25, felt)) expect(R.repertoire(p) === 1 && R.cut(R.steady(p)).strain < 1).toBe(false);
    expect(R.repertoire(design())).toBe(1); expect(R.repertoire(design(0.95))).toBeLessThan(0.8);
  });
});
describe('the escape artist', () => {
  it('slips past the record cut for the player it was', () => {
    for (const p of [...corners, ...many(60)]) expect(R.breaks(R.escapist(p), R.cut(R.steady(p)))).toBe(false);
  });
  it('is broken by a record aimed at the part that rebuilds', () => {
    for (const p of many(12)) { const d = R.cut(R.escapist(p), 300); expect(d.aim).toBe('arm'); expect(d.hz / R.ARM_HZ).toBeCloseTo(1, 1); expect(R.breaks(R.escapist(p), d)).toBe(true); }
  });
});
describe('the list', () => {
  it('has a break in every place of the diagonal, however long it is', () => {
    const t = R.table(Array.from({ length: 24 }, (_, n) => R.listed(n))); t.forEach((row, i) => expect(row[i]).toBe(true));
    expect(t.flat().filter((x) => !x).length).toBeGreaterThan(150);
  });
  it('has a record even for the Cutter', () => expect(R.run(R.CUTTER, R.cut(R.steady(R.CUTTER)).hz).broke).not.toBeNull());
});
it('the dialogue answers its own Maker down the left-hand side', () => {
  expect(chamber.dialogue.lines.map((l) => l.says[0]).join('')).toBe('THISONEBREAKSTOO');
});
