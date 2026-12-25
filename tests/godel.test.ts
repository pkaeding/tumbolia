import { describe, expect, it } from 'vitest';
import * as G from '../src/core/godel';
const f = (s: string) => G.parse(s)!;

describe('numbering', () => {
  it('has a different three digits for every sign', () => { const v = Object.values(G.CODONS); expect(new Set(v).size).toBe(v.length); expect(v.every(c => /^[1236]{3}$/.test(c))).toBe(true); expect(v).not.toContain(G.PUNCTUATION); });
  it('gives the book\'s number for "0 is no number\'s successor"', () => expect(G.toNumber('∀a:~Sa=0')).toBe(626262636223123262111666n));
  it('comes back again', () => { for (const s of ['0=0', '~∃a:(a·a)=SS0', '<0=0⊃∀a′:a′=a′>']) expect(G.fromNumber(G.toNumber(s))).toBe(s); });
  it('most numbers are nothing', () => { for (const n of [0n, 5n, 1234n, 666612n, 666999n]) expect(G.fromNumber(n)).toBeNull(); expect(() => G.toNumber('x')).toThrow(); expect(() => G.toNumber('')).toThrow(); });
  it('lets you type easily', () => expect(G.tidy("Va: ~ Ea':<a=a' & (a*a)=0>")).toBe('∀a:~∃a′:<a=a′∧(a·a)=0>'));
});

describe('TNT formulas', () => {
  it('reads and writes', () => { for (const s of ['0=0', '~S0=0', '∀a:∃a′:(a+a′)=SSa', '<0=0∧a=a>']) expect(G.write(f(s))).toBe(s); });
  it('refuses the ill-formed', () => { for (const s of ['', '0', 'a+0=a', '(a+0=a', '∀0:0=0', '∀a:0=0', '∀a:∀a:a=a', '<a=0∧∃a:a=0>', '0=0=0', '<0=0>']) expect(G.parse(s), s).toBeNull(); });
  it('knows free from bound', () => { expect([...G.free(f('∃a:(a+a′)=0'))]).toEqual(['a′']); expect(G.isClosed(f('∀a:~Sa=0'))).toBe(true); expect(G.isClosed(f('a=0'))).toBe(false); });
  it('puts a number in', () => {
    expect(G.write(G.substitute(f('~∃a:(a·a)=a′'), 'a′', G.numeral(2)))).toBe('~∃a:(a·a)=SS0');
    expect(G.write(G.substitute(f('∃a:a=a'), 'a', '0'))).toBe('∃a:a=a');
    expect(() => G.substitute(f('a=0'), 'a', 'Sa')).toThrow(); expect(G.numeral(0)).toBe('0'); expect(() => G.numeral(1e9)).toThrow();
  });
  it('copes with very long numerals', () => expect(G.write(G.substitute(f('a=0'), 'a', G.numeral(200_000)))).toHaveLength(200_003));
});

describe('talking about yourself', () => {
  it('arithmoquines: a=S0 gets its own number', () => {
    const q = G.arithmoquine('a=S0')!;
    expect(q.number).toBe(262111123666n); expect(q.pieces).toEqual(['', '=S0']); expect(q.length).toBe(262111123666n + 1n + 3n);
  });
  it('fills every hole, and does not mistake a′ for a', () => {
    expect(G.arithmoquine('(a+a)=0')!.pieces).toEqual(['(', '+', ')=0']);
    expect(G.arithmoquine('∃a′:a=Sa′')!.pieces).toEqual(['∃a′:', '=Sa′']);
    expect(G.arithmoquine('0=0')).toBeNull(); expect(G.arithmoquine('a=a′')).toBeNull();
  });
  it('agrees with really writing it out, on a number small enough to pretend', () => {
    const q = G.arithmoquine('(a+a)=0')!, n = 5;
    expect(q.pieces.join(G.numeral(n))).toBe(G.write(G.substitute(f('(a+a)=0'), 'a', G.numeral(n))));
  });
  it('quines in words', () => {
    const s = G.quine('yields falsehood when preceded by its quotation');
    expect(s).toBe('“yields falsehood when preceded by its quotation” yields falsehood when preceded by its quotation');
    expect(G.quined(s)).toBe('yields falsehood when preceded by its quotation'); expect(G.describesItself(s)).toBe(true);
    expect(G.quined('“a” b')).toBeNull(); expect(G.describesItself(G.quine('is short'))).toBe(false);
  });
  it('G is its uncle with one name filled in', () => { expect(G.UNCLE.replace('a″', 'u')).toBe(G.G); });
});
