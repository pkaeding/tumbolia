import { describe, expect, it } from 'vitest';
import * as L from '../src/core/logic';
const ok = (...lines: L.Line[]) => { const v = L.check(lines); expect(v.why).toBe(''); expect(v.ok).toBe(true); return v.theorems; };
const open = { open: true } as const, close = { close: true } as const;
const l = (text: string, rule: L.RuleName, ...from: number[]): L.Line => ({ text, rule, from });

describe('formulas', () => {
  it('reads and writes', () => { for (const s of ['P', '~P', "Q'", '<P∧~Q>', '~<P∨<Q⊃R′′>>']) expect(L.write(L.parse(s)!)).toBe(s.replace("'", '′')); expect(L.write(L.parse('< P & <Q > R> >')!)).toBe('<P∧<Q⊃R>>'); });
  it('refuses what is not well formed', () => { for (const s of ['', 'S', 'PQ', '<P>', '<P∧Q', 'P∧Q', '~', '<P∧Q∧R>', '<P∧Q>>']) expect(L.parse(s)).toBeNull(); });
  it('knows a tautology', () => { expect(L.alwaysTrue(L.parse('<P∨~P>')!)).toBe(true); expect(L.alwaysTrue(L.parse('<<P⊃Q>⊃<Q⊃P>>')!)).toBe(false); });
});

describe('derivations', () => {
  it('the smallest fantasy: P implies P', () => expect(ok(open, l('P', 'premise'), close, l('<P⊃P>', 'fantasy'))).toEqual(['<P⊃P>']));
  it('a fantasy inside a fantasy', () => expect(ok(
    open, l('P', 'premise'), open, l('Q', 'premise'), l('P', 'carry', 1), l('<P∧Q>', 'joining', 4, 3), close, l('<Q⊃<P∧Q>>', 'fantasy'), close, l('<P⊃<Q⊃<P∧Q>>>', 'fantasy'),
  )).toEqual(['<P⊃<Q⊃<P∧Q>>>']));
  it('the excluded middle', () => expect(ok(open, l('~P', 'premise'), close, l('<~P⊃~P>', 'fantasy'), l('<P∨~P>', 'switcheroo', 3)).at(-1)).toBe('<P∨~P>'));
  it('from a contradiction, anything', () => expect(ok(
    open, l('<P∧~P>', 'premise'), l('P', 'separation', 1), l('~P', 'separation', 1),
    open, l('~Q', 'premise'), l('P', 'carry', 2), l('~~P', 'double-tilde', 6), close,
    l('<~Q⊃~~P>', 'fantasy'), l('<~P⊃Q>', 'contrapositive', 9), l('Q', 'detachment', 3, 10), close, l('<<P∧~P>⊃Q>', 'fantasy'),
  )).toEqual(['<<P∧~P>⊃Q>']));
  it('De Morgan works both ways, and inside', () => ok(open, l('<R∧<~P∧~Q>>', 'premise'), l('<R∧~<P∨Q>>', 'de-morgan', 1), l('<R∧<~P∧~Q>>', 'de-morgan', 2), close, l('<<R∧<~P∧~Q>>⊃<R∧<~P∧~Q>>>', 'fantasy')));

  const fails = (at: number, ...lines: L.Line[]) => { const v = L.check(lines); expect(v.ok).toBe(false); expect(v.line).toBe(at); expect(v.why).not.toBe(''); };
  it('says where it goes wrong', () => {
    fails(0, l('P', 'premise'));
    fails(0, close);
    fails(1, open, close);
    fails(1, open, l('<P∧', 'premise'));
    fails(2, open, l('P', 'premise'));
    fails(3, open, l('P', 'premise'), close);
    fails(3, open, l('P', 'premise'), close, l('<P⊃Q>', 'fantasy'));
    fails(2, open, l('P', 'premise'), l('Q', 'premise'));
    fails(2, open, l('<P∨Q>', 'premise'), l('P', 'separation', 1));
    fails(4, open, l('P', 'premise'), close, l('<P⊃P>', 'fantasy'), l('P', 'detachment', 1, 3)); // smuggled out of a fantasy
    fails(3, open, l('P', 'premise'), open, l('P', 'carry', 1));
    fails(4, open, l('P', 'premise'), open, l('Q', 'premise'), l('<P∧Q>', 'joining', 1, 3)); // reached outside without carrying
  });
  it('every swap keeps the truth', () => {
    const all = ['<P⊃Q>', '<~P⊃~Q>', '<P∨Q>', '~<P∨Q>', '<~P∧~Q>', '~~<P⊃~~Q>', '<<~P∨Q>⊃<P∧~<Q∨R>>>'].map(s => L.parse(s)!);
    for (const f of all) for (const rule of ['double-tilde', 'contrapositive', 'de-morgan', 'switcheroo'] as const) for (const g of L.swaps(f, rule)) {
      expect(L.alwaysTrue(L.pair(f, '⊃', g)) && L.alwaysTrue(L.pair(g, '⊃', f)), `${L.write(f)} ${rule} ${L.write(g)}`).toBe(true);
      expect(L.swaps(g, rule).map(L.write)).toContain(L.write(f)); // and can be undone
    }
  });
});
