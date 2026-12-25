/**
 * Hofstadter's MIU system. One axiom, MI, and four rules:
 *   1  xI   -> xIU
 *   2  Mx   -> Mxx
 *   3  xIIIy -> xUy
 *   4  xUUy  -> xy
 */
export type Rule = 1 | 2 | 3 | 4;
/** `at` is where the rule's pattern begins in the string. Rules 1 and 2 have only one place each. */
export interface Move { readonly rule: Rule; readonly at: number; readonly result: string }
export interface Step { readonly rule: Rule; readonly at: number }

export const AXIOM = 'MI';
export const wellFormed = (s: string) => /^[MIU]+$/.test(s);

/** Every way the rules apply to s. Different places that give the same string are all listed. */
export function moves(s: string): Move[] {
  if (!wellFormed(s)) return [];
  const found: Move[] = [];
  if (s.endsWith('I')) found.push({ rule: 1, at: s.length - 1, result: s + 'U' });
  if (s.startsWith('M')) found.push({ rule: 2, at: 0, result: s + s.slice(1) });
  for (let i = 0; i + 3 <= s.length; i++) if (s.startsWith('III', i)) found.push({ rule: 3, at: i, result: s.slice(0, i) + 'U' + s.slice(i + 3) });
  for (let i = 0; i + 2 <= s.length; i++) if (s.startsWith('UU', i)) found.push({ rule: 4, at: i, result: s.slice(0, i) + s.slice(i + 2) });
  return found;
}
export const apply = (s: string, step: Step): string | null =>
  moves(s).find(m => m.rule === step.rule && m.at === step.at)?.result ?? null;

/** Index of the first line that does not follow from the one before it, or -1 when all is well. Line 0 must be the axiom. */
export function firstFault(lines: readonly string[]): number {
  if (lines[0] !== AXIOM) return 0;
  for (let i = 1; i < lines.length; i++) if (!moves(lines[i - 1]!).some(m => m.result === lines[i])) return i;
  return -1;
}

export const countI = (s: string) => s.split('I').length - 1;
/** The number the rules can never make 0. It is 1 or 2 for every theorem. */
export const remainder = (s: string) => countI(s) % 3;

/** Seen from outside the system: a string is a theorem exactly when it is M, then I's and U's whose I's do not come in threes. */
export const isTheorem = (s: string) => /^M[IU]*$/.test(s) && remainder(s) !== 0;

/** The tree of theorems, breadth first. Each string appears once, under the first parent to reach it. */
export interface Node { readonly text: string; readonly parent: number; readonly rule: Rule | 0; readonly depth: number }
export function grow(depth: number, longest = 32, most = 5000): Node[] {
  const nodes: Node[] = [{ text: AXIOM, parent: -1, rule: 0, depth: 0 }], seen = new Set([AXIOM]);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    if (n.depth >= depth) continue;
    for (const m of moves(n.text)) {
      if (m.result.length > longest || seen.has(m.result)) continue;
      if (nodes.length >= most) return nodes;
      seen.add(m.result); nodes.push({ text: m.result, parent: i, rule: m.rule, depth: n.depth + 1 });
    }
  }
  return nodes;
}

/** A full derivation of any theorem, from MI, or null for a string that has none. Not the shortest. */
export function derive(target: string): string[] | null {
  if (!isTheorem(target)) return null;
  const lines = [AXIOM], last = () => lines[lines.length - 1]!, go = (s: string) => { lines.push(s); };
  // Think of the target with each U written as III. Double MI until there are enough I's of the right remainder.
  const want = countI(target) + 3 * (target.length - 1 - countI(target));
  let have = 1;
  while (have < want || (have - want) % 3) { have *= 2; go('M' + 'I'.repeat(have)); }
  // Shed the extras from the right-hand end.
  if ((have - want) % 2) { // an odd number of threes: make a U on the end to pair with
    go(last() + 'U'); have -= 3;
    go('M' + 'I'.repeat(have) + 'UU'); go('M' + 'I'.repeat(have));
  }
  while (have > want) {
    have -= 6;
    go('M' + 'I'.repeat(have + 3) + 'U'); go('M' + 'I'.repeat(have) + 'UU'); go('M' + 'I'.repeat(have));
  }
  // Fold threes into U's, left to right.
  for (let i = 1; i < target.length; i++) if (target[i] === 'U') go(last().slice(0, i) + 'U' + last().slice(i + 3));
  return lines;
}

/* The same system as arithmetic: M is 3, I is 1, U is 0. */
export const toNumber = (s: string) => BigInt([...s].map(c => ({ M: 3, I: 1, U: 0 })[c as 'M' | 'I' | 'U']).join(''));
export function fromNumber(n: bigint): string | null {
  const s = n.toString();
  return /^[310]+$/.test(s) ? [...s].map(c => ({ 3: 'M', 1: 'I', 0: 'U' })[c]).join('') : null;
}
/** The four rules done purely by arithmetic, with no letters anywhere. */
export function numberMoves(n: bigint): bigint[] {
  const found = new Set<bigint>();
  if (n % 10n === 1n) found.add(n * 10n);
  for (let p = 1n; p <= n; p *= 10n) {
    if (n / p === 3n) found.add(n * p + (n % p));
    if (p * 10n <= n && (n / p) % 1000n === 111n) found.add((n / (p * 1000n)) * p * 10n + (n % p));
    if (n / (p * 100n) > 0n && (n / p) % 100n === 0n) found.add((n / (p * 100n)) * p + (n % p));
  }
  return [...found];
}
