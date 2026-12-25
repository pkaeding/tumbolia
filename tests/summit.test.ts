import { describe, expect, it } from 'vitest';
import godel from '../src/content/chambers/godel';
import { arithmoquine, parse, toNumber, write } from '../src/core/godel';
import { AXIOMS, both, fill, gName, HOLES, holds, isProofOf, isSquare, PROOFS, proofNumber, readLines, reason, runSelf, SELF, spoil, system, threes } from '../src/core/summit';

describe('proofs as numbers', () => {
  it('has axioms that parse', () => AXIOMS.forEach((a) => expect(write(parse(a)!)).toBe(a)));
  it('accepts every line of its proofs', () => { for (const [end, lines] of Object.entries(PROOFS)) { lines.forEach((_, i) => expect(reason(lines, i), lines[i]).not.toBeNull()); expect(lines.at(-1)).toBe(end); expect(isProofOf(proofNumber(lines), toNumber(end)).ok).toBe(true); } });
  it('refuses what does not follow', () => { expect(reason(['0=0'], 0)).toBeNull(); expect(reason(['∀a:(a+0)=a', '(0+0)=S0'], 1)).toBeNull(); expect(reason(['∀a:(a+0)=a', '(S0+0)=0'], 1)).toBeNull(); expect(reason(['∀a:(a+0)=a', '(S0+0)=S0'], 1)).not.toBeNull(); });
  it('refuses a proof of something else', () => expect(isProofOf(proofNumber(PROOFS['S0=S0']), toNumber('0=0')).says).toContain('something else'));
  it('comes back from the number', () => expect(readLines(proofNumber(PROOFS['S0=S0']))).toEqual(PROOFS['S0=S0']));
  it('is spoiled by any of the first forty presses, in more than one way', () => {
    const kinds = new Set<string>();
    for (const end of Object.keys(PROOFS) as (keyof typeof PROOFS)[]) for (let k = 0; k < 40; k++) { const v = isProofOf(spoil(proofNumber(PROOFS[end]), k).number, toNumber(end)); expect(v.ok, `${end} ${k}`).toBe(false); kinds.add(v.says.replace(/\d+/, 'n')); }
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  });
});
describe('sentences with a hole', () => {
  const at = (k: number, n: number) => holds(fill(HOLES[k]!.text, HOLES[k]!.hole, n), n);
  it('knows squares', () => { for (let n = 0; n <= 30; n++) expect(at(0, n)).toBe(!Number.isInteger(Math.sqrt(n))); });
  it('knows composites', () => { const c = (n: number) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return true; return false; }; for (let n = 1; n <= 24; n++) expect(at(1, n), String(n)).toBe(!c(n)); });
  it('knows one', () => expect([0, 1, 2].map((n) => at(2, n))).toEqual([false, true, false]));
  it('its own number is not a square, so what it says of itself is true', () => { const q = arithmoquine(HOLES[0].text)!; expect(isSquare(q.number)).toBe(false); expect(isSquare(12345678901234567890n ** 2n)).toBe(true); expect(isSquare(12345678901234567890n ** 2n + 1n)).toBe(false); });
});
it('does the matching sum for whatever is done to a sentence', () => {
  for (const s of ['0=0', '(a+S0)=SS0', '~a=0', '∀a:~Sa=0']) for (const deed of ['not', 'after', 'turn'] as const) { const b = both(s, deed); if (b) expect(toNumber(b.text), `${s} ${deed}`).toBe(b.number); else expect(deed).not.toBe('not'); }
  expect(both('0=0', 'after')!.text).toBe('S0=S0'); expect(both('S0=0', 'turn')!.text).toBe('0=S0'); expect(both('~0=0', 'not')!.text).toBe('0=0'); expect(both('x', 'not')).toBeNull();
});
it('the program prints itself', () => expect(runSelf()).toBe(SELF));
it('names the tower', () => { expect([0, 1, 12].map(gName)).toEqual(['G', 'G₁', 'G₁₂']); expect([0, 1, 2, 5].map(system)).toEqual(['TNT', 'TNT + G', 'TNT + G + G₁', 'TNT + G … G₄']); expect(threes(1234567n)).toBe('1,234,567'); });
describe('the dialogue', () => {
  const says = (n: number) => godel.dialogue.lines[n - 1]!.says;
  it('numbers its own lines truly', () => { expect(says(4)).toContain('this is four'); expect(says(7)).toContain('Line six'); expect(godel.dialogue.lines[5]!.who).toBe('Clerk'); expect(says(11)).toContain('never stamp line eleven'); expect(says(17)).toContain('never stamp line seventeen'); });
});
