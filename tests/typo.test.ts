import { describe, expect, it } from 'vitest';
import * as T from '../src/core/typogenetics';
import { history, spell } from '../src/core/trace';
import { copiesOf, Jar, JAR, limit, outpaces } from '../src/core/soup';
import typo from '../src/content/chambers/typo';

const [ONE, TWO] = T.SELF_COPIERS;
const lasts = (slip: number, runs = 20, turns = 80) => Array.from({ length: runs }, (_, r) => { const j = new Jar(Array<string>(8).fill(ONE.strand), { ...JAR, slip }, r + 1); while (j.turn < turns && j.strands.length) j.next(); return j.strands.length > 0; }).filter(Boolean).length;

describe('following every letter', () => {
  it('ends with what the interpreter ends with, whatever the strand', () => {
    const j = new Jar([], JAR, 5);
    for (let k = 0; k < 1500; k++) for (const land of ['first', 'last'] as const) { const s = j.scribble(4 + (k % 22)), h = history(s, land); expect(h.pot.map(spell)).toEqual(T.generation(s, T.LAND[land])); }
  });
  it('shows the same rows as the interpreter at every step, and never doubles a tile', () => {
    const j = new Jar([], JAR, 6);
    for (let k = 0; k < 600; k++) for (const a of history(j.scribble(20), 'last').acts) {
      const strand = spell(a.snaps[0]!.own as never), frames: T.Frame[] = []; T.act(a.enzyme, strand, a.start, (f) => frames.push(f));
      a.snaps.forEach((s, i) => { expect(s.own.map((t) => t?.base ?? null)).toEqual(frames[i]!.own); expect(s.other.map((t) => t?.base ?? null)).toEqual(frames[i]!.other); const ids = [...s.own, ...s.other, ...s.shed.flat()].flatMap((t) => (t ? [t.id] : [])); expect(new Set(ids).size).toBe(ids.length); });
    }
  });
  it('keeps the old letters in the old strand when a copier works', () => { const h = history(ONE.strand, ONE.land); expect(h.pot.map(spell)).toEqual([ONE.strand, ONE.strand]); expect(h.pot.some((p) => p.every((t, i) => t.id === h.first[i]!.id))).toBe(true); });
});

describe('the jar', () => {
  it('without slips or losses, a copier doubles', () => { const j = new Jar([TWO.strand], { room: 500, slip: 0, perish: 0, least: 1, land: TWO.land }); for (let k = 1; k <= 6; k++) expect(j.next().strands).toEqual(Array(2 ** k).fill(TWO.strand)); });
  it('knows whose child is whose', () => { const j = new Jar([ONE.strand, 'GATTACAGAT', ONE.strand], { ...JAR, slip: 0, perish: 0 }); j.next(); expect(j.from).toHaveLength(j.strands.length); j.strands.forEach((s, i) => expect(s === ONE.strand).toBe(j.from[i] !== 1)); });
  it('blind strands always die out', () => { for (let r = 1; r <= 40; r++) { const j = new Jar([], JAR, r); j.strands = Array.from({ length: 120 }, () => j.scribble(18)); while (j.strands.length && j.turn < 40) j.next(); expect(j.strands).toHaveLength(0); } });
  it('one copier among them takes over, 32 times in 40', () => { let won = 0; for (let r = 1; r <= 40; r++) { const j = new Jar([], JAR, r); j.strands = [...Array.from({ length: 119 }, () => j.scribble(18)), ONE.strand]; while (j.turn < 60) j.next(); if (j.census()[0]?.[0] === ONE.strand) won++; } expect(won).toBe(32); });
  it('falls off a cliff where the sum says it should', () => { expect(limit(18, 0.25)).toBeCloseTo(0.0223, 4); expect(outpaces(18, { slip: 0.02, perish: 0.25 })).toBe(true); expect(outpaces(18, { slip: 0.025, perish: 0.25 })).toBe(false); expect([0.015, 0.02, 0.025, 0.03].map((x) => lasts(x))).toEqual([20, 15, 1, 0]); });
});

describe('the secret', () => {
  const near = (s: string) => [...s].flatMap((c, i) => [...'ACGT'].filter((b) => b !== c).map((b) => s.slice(0, i) + b + s.slice(i + 1)));
  it.each(T.SELF_COPIERS)('no change of one letter leaves $strand able to copy itself', ({ strand, land }) => near(strand).forEach((m) => expect(copiesOf(m, land)).toBeLessThan(2)));
  it.each(['A', 'C', 'T'])('with %s too many it is no copier, and yet its child is one', (extra) => {
    const s = ONE.strand + extra; expect(copiesOf(s, ONE.land)).toBe(1); expect(T.generation(s, T.LAND[ONE.land])).toEqual([s, ONE.strand]);
  });
});

it('the dialogue copies itself with one letter wrong', () => {
  const say = typo.dialogue.lines.map((l) => `${l.who}: ${l.says}`), half = say.length / 2, a = say.slice(0, half).join('\n'), b = say.slice(half).join('\n');
  expect(a.length).toBe(b.length); expect([...a].filter((c, i) => c !== b[i])).toHaveLength(1);
});
