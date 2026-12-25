import { describe, expect, it } from 'vitest';
import mu from '../src/content/chambers/mu';
import { Garden, lines, marked, off, ruleFrom, threes, type Bounds } from '../src/core/garden';
import { derive, isTheorem, moves, remainder } from '../src/core/miu';

const bounds: Bounds = { root: [0, -1.5, 0], wide: 9.5, low: -1.5, high: 9.5, eye: [0, 9, 28], seed: [3.4, -1, 9], clear: 2 };
const raise = (n: number) => { const g = new Garden(bounds, n, 34); for (let f = g.ripe(); f && !g.full; f = g.ripe()) for (const m of g.fresh(f.id)) g.bear(f.id, m, false); return g; };

describe('the garden', () => {
  const g = raise(200), all = [...g.fruits.values()];
  it('bears only theorems, each by a rule from its parent, and each once', () => {
    expect(all).toHaveLength(200); expect(new Set(all.map((f) => f.text)).size).toBe(200);
    for (const f of all) { expect(isTheorem(f.text)).toBe(true); if (f.parent >= 0) expect(moves(g.get(f.parent).text).some((m) => m.rule === f.rule && m.result === f.text)).toBe(true); }
    expect(g.byText.has('MU')).toBe(false);
  });
  it('bears two colours and never the third', () => expect(new Set(all.map((f) => remainder(f.text)))).toEqual(new Set([1, 2])));
  it('gives fruit room, and keeps the way in clear', () => {
    let near = 9; for (const a of all) { expect(off(a.p, bounds.eye, bounds.seed)).toBeGreaterThan(1.2); for (const b of all) if (a !== b) near = Math.min(near, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])); }
    expect(near).toBeGreaterThan(1.05);
  });
  it('counts only what is made by hand', () => {
    const h = new Garden(bounds, 9, 34), m = moves('MI')[0]!, r = h.bear(h.byText.get('MI')!, m, true); expect(h.tries).toBe(1);
    expect(h.bear(h.byText.get('MI')!, m, true)).toEqual({ fruit: (r as { fruit: object }).fruit, fresh: false }); expect(h.tries).toBe(1);
  });
  it('cuts leaves but not boughs or the axiom', () => {
    const h = raise(9), root = h.byText.get('MI')!; expect(h.cut(root)).toBeNull(); expect(h.cut(h.byText.get('MII')!)).toBeNull();
    const leaf = [...h.fruits.values()].find((f) => !h.children(f.id).length)!; expect(h.cut(leaf.id)).toEqual(leaf); expect(h.full).toBe(false); expect(h.fresh(leaf.parent).some((m) => m.result === leaf.text)).toBe(true);
  });
  it('says when a string is too long', () => { const h = new Garden(bounds, 9, 3); expect(h.bear(h.byText.get('MI')!, { rule: 2, at: 0, result: 'MIII' }, true)).toBe('too long'); });
});
describe('seeing the threes', () => {
  it('leaves one or two over, or nothing for MU', () => { expect(threes('MIIIIUI')).toEqual([3, 2]); expect(threes('MIII')).toEqual([3]); expect(threes('MU')).toEqual([]); });
  it('breaks strings without losing any', () => { for (const s of ['MI', 'MIUIU', 'MIIIIIIIIIIIIIIIIU']) expect(lines(s).join('')).toBe(s); });
  it('names the rule for every line of a derivation', () => { const d = derive('MUIIU')!; d.slice(1).forEach((l, i) => expect(ruleFrom(d[i]!, l)).not.toBeNull()); expect(ruleFrom('MI', 'MU')).toBeNull(); });
  it('marks what a rule works on', () => { expect(marked('MUIIIU', { rule: 3, at: 2, result: '' })).toEqual(['MU', 'III', 'U']); expect(marked('MIU', { rule: 2, at: 0, result: '' })).toEqual(['M', 'IU', '']); expect(marked('MII', { rule: 1, at: 2, result: '' })).toEqual(['MI', 'I', '']); });
});
describe('the dialogue', () => {
  const word = (s: string, last: boolean) => { const w = s.toLowerCase().match(/[a-z’]+/g)!; return last ? w.at(-1) : w[0]; };
  const L = mu.dialogue.lines, players = L.filter((l) => l.who !== 'Gardener');
  it('has two who begin with the last word said by the other', () => players.slice(1).forEach((l, i) => { expect(word(l.says, false), l.says).toBe(word(players[i]!.says, true)); expect(l.who).not.toBe(players[i]!.who); }));
  it('and one who does not', () => L.forEach((l, i) => { if (l.who === 'Gardener') expect(word(l.says, false)).not.toBe(word(L[i - 1]!.says, true)); }));
});
