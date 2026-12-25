import { describe, expect, it } from 'vitest';
import * as M from '../src/core/miu';
const to = (s: string) => new Set(M.moves(s).map(m => m.result));

describe('the four rules', () => {
  it('rule 1 adds a U after a last I', () => { expect(to('MII')).toContain('MIIU'); expect(to('MIU')).not.toContain('MIUU'); });
  it('rule 2 doubles what follows M', () => { expect(to('MIU')).toContain('MIUIU'); expect(to('MU')).toContain('MUU'); });
  it('rule 3 folds III anywhere', () => {
    expect(to('UMIIIMU')).toEqual(new Set(['UMUMU']));
    expect(to('MIIII')).toEqual(new Set(['MIIIIU', 'MIIIIIIII', 'MIU', 'MUI']));
  });
  it('rule 4 drops UU anywhere', () => { expect(to('UUU')).toEqual(new Set(['U'])); expect(to('MUUUIII')).toContain('MUIII'); });
  it('applies a step by its place', () => {
    expect(M.apply('MIIII', { rule: 3, at: 2 })).toBe('MIU'); expect(M.apply('MIIII', { rule: 3, at: 1 })).toBe('MUI');
    expect(M.apply('MI', { rule: 4, at: 1 })).toBeNull();
  });
  it('has nothing to say about other letters', () => expect(M.moves('MIX')).toEqual([]));
});

describe('theorems', () => {
  const nodes = M.grow(7, 14);
  it('grows from MI with every string once', () => {
    expect(nodes[0]!.text).toBe('MI'); expect(new Set(nodes.map(n => n.text)).size).toBe(nodes.length);
    nodes.slice(1).forEach(n => { expect(M.moves(nodes[n.parent]!.text).some(m => m.rule === n.rule && m.result === n.text)).toBe(true); expect(n.depth).toBe(nodes[n.parent]!.depth + 1); });
    expect(M.grow(1).map(n => n.text)).toEqual(['MI', 'MIU', 'MII']);
  });
  it('never makes a multiple of three I\'s', () => nodes.forEach(n => { expect(M.remainder(n.text)).not.toBe(0); expect(M.isTheorem(n.text)).toBe(true); }));
  it('never makes MU', () => { expect(M.isTheorem('MU')).toBe(false); expect(M.derive('MU')).toBeNull(); });
  it('stops growing when told', () => expect(M.grow(50, 60, 300)).toHaveLength(300));
  it('derives every string the outside test allows', () => {
    let made = 0;
    for (let n = 1; n <= 9; n++) for (let bits = 0; bits < 2 ** n; bits++) {
      const s = 'M' + [...bits.toString(2).padStart(n, '0')].map(b => (b === '1' ? 'I' : 'U')).join('');
      const d = M.derive(s);
      expect(d !== null).toBe(M.countI(s) % 3 !== 0);
      if (d) { made++; expect(M.firstFault(d), s).toBe(-1); expect(d.at(-1)).toBe(s); }
    }
    expect(made).toBe(682);
  });
  it('derives long ones', () => { const s = 'MUUIUUIIUIUUUIUIIU', d = M.derive(s)!; expect(M.firstFault(d)).toBe(-1); expect(d.at(-1)).toBe(s); });
  it('finds the first bad line', () => {
    expect(M.firstFault(['MI', 'MII', 'MIIII', 'MUI'])).toBe(-1);
    expect(M.firstFault(['MI', 'MII', 'MU'])).toBe(2); expect(M.firstFault(['MU'])).toBe(0); expect(M.firstFault([])).toBe(0);
  });
});

describe('the same system as numbers', () => {
  it('numbers and back', () => { expect(M.toNumber('MIU')).toBe(310n); expect(M.fromNumber(3010n)).toBe('MUIU'); expect(M.fromNumber(42n)).toBeNull(); });
  it('arithmetic and typing agree on every theorem', () => {
    for (const { text } of M.grow(6, 14)) expect(new Set(M.numberMoves(M.toNumber(text)))).toEqual(new Set([...to(text)].map(M.toNumber)));
  });
});
