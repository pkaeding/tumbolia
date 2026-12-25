import { describe, expect, it } from 'vitest';
import { BACKWARD, FORWARD, LENGTH } from '../src/core/crab';
import * as R from '../src/core/ribbon';
import chamber from '../src/content/chambers/crab';
const tune = (s: R.Strike[], from = 0) => s.map((x) => [x.note.pitch, x.at - from]);
const line = (n: typeof FORWARD) => n.map((x) => [x.pitch, x.at]);

describe('the ribbon', () => {
  it('twisted, takes a crab round both sides, playing the other part on the second lap', () => {
    expect(tune(R.strikes('twist', 'first', 0, LENGTH))).toEqual(line(FORWARD));
    expect(tune(R.strikes('twist', 'first', LENGTH, 2 * LENGTH), LENGTH)).toEqual(line(BACKWARD));
    expect(tune(R.strikes('twist', 'second', 0, LENGTH))).toEqual(line(BACKWARD));
    expect(tune(R.strikes('twist', 'second', LENGTH, 2 * LENGTH), LENGTH)).toEqual(line(FORWARD));
    expect(R.place('twist', 'first', LENGTH + 1)).toEqual({ x: 1, side: 'back', over: false });
    expect(R.place('twist', 'first', R.homeAfter('twist') + 5)).toEqual(R.place('twist', 'first', 5));
  });
  it('joined plainly, keeps each crab to one side and one part', () => {
    for (const lap of [0, 1, 2]) expect(tune(R.strikes('plain', 'first', lap * LENGTH, (lap + 1) * LENGTH), lap * LENGTH)).toEqual(line(FORWARD));
    for (let d = 0; d < 400; d += 7) expect(R.place('plain', 'second', d).side).toBe('front');
  });
  it('cut, runs out', () => { expect(R.strikes('cut', 'first', 0, 999).length).toBe(FORWARD.length); expect(R.place('cut', 'first', 200)).toEqual({ x: LENGTH, side: 'front', over: true }); });
  it('a crab always plays what is printed under it', () => {
    for (const j of ['plain', 'twist'] as const) for (const c of ['first', 'second'] as const) for (const s of R.strikes(j, c, 0, 2 * LENGTH)) {
      const p = R.place(j, c, s.at + s.note.long / 2); expect(p.side).toBe(s.side); expect(R.printed(p.side, p.x)).toBe(s.index);
    }
  });
  it('finds each note once however the time is sliced', () => {
    let n = 0; for (let d = 0; d < 288; d += 0.37) n += R.strikes('twist', 'first', d, Math.min(288, d + 0.37)).length; expect(n).toBe(2 * FORWARD.length);
  });
  it('is one colour all the way round only with the twist', () => { expect(R.clash('twist')).toBeCloseTo(0); expect(R.clash('plain')).toBeCloseTo(1); });
  it('knows a palindrome in DNA', () => { expect(R.partner('GAATTC')).toBe('GAATTC'); expect(R.partner('GATTAC')).toBe('GTAATC'); });
});
describe('the dialogue', () => {
  const { lines } = chamber.dialogue, n = lines.length, who = [...new Set(lines.map((l) => l.who))];
  it('reads the same from either end, with the speakers changed over', () => {
    expect(who).toHaveLength(2); expect(n % 2).toBe(0);
    lines.forEach((l, i) => { const m = lines[n - 1 - i]!; expect(m.says).toBe(l.says); expect(m.who).not.toBe(l.who); });
  });
  it('is spoken by palindromes, turn about', () => {
    for (const w of who) expect([...w.toLowerCase()].reverse().join('')).toBe(w.toLowerCase());
    lines.forEach((l, i) => i && expect(l.who).not.toBe(lines[i - 1]!.who));
  });
});
