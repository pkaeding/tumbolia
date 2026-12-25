/**
 * The propositional calculus in the form GEB gives it: no axioms, and a "fantasy" rule.
 * Formulas: P, Q, R with any number of primes, ~x, <x∧y>, <x∨y>, <x⊃y>.
 * For typing, & | > also work inside brackets: <P&Q>, <P|Q>, <P>Q>.
 */
export type Joint = '∧' | '∨' | '⊃';
export type Formula =
  | { readonly kind: 'atom'; readonly name: string }
  | { readonly kind: 'not'; readonly of: Formula }
  | { readonly kind: 'pair'; readonly joint: Joint; readonly left: Formula; readonly right: Formula };

const JOINTS: Record<string, Joint> = { '∧': '∧', '&': '∧', '∨': '∨', '|': '∨', '⊃': '⊃', '>': '⊃' };

export function parse(text: string): Formula | null {
  const s = text.replace(/\s+/g, '').replace(/['’]/g, '′');
  let i = 0;
  const one = (): Formula | null => {
    const c = s[i];
    if (c === '~') { i++; const of = one(); return of && { kind: 'not', of }; }
    if (c && 'PQR'.includes(c)) {
      let name = c; i++;
      while (s[i] === '′') { name += '′'; i++; }
      return { kind: 'atom', name };
    }
    if (c !== '<') return null;
    i++;
    const left = one(), joint = JOINTS[s[i] ?? ''];
    if (!left || !joint) return null;
    i++;
    const right = one();
    if (!right || s[i] !== '>') return null;
    i++;
    return { kind: 'pair', joint, left, right };
  };
  const f = one();
  return f && i === s.length ? f : null;
}
export const write = (f: Formula): string =>
  f.kind === 'atom' ? f.name : f.kind === 'not' ? `~${write(f.of)}` : `<${write(f.left)}${f.joint}${write(f.right)}>`;

export const not = (of: Formula): Formula => ({ kind: 'not', of });
export const pair = (left: Formula, joint: Joint, right: Formula): Formula => ({ kind: 'pair', joint, left, right });
const same = (a: Formula, b: Formula) => write(a) === write(b);

/** Rules that need whole lines, and rules that swap a part of a line for its equal. */
export type RuleName = 'premise' | 'carry' | 'joining' | 'separation' | 'detachment' | 'fantasy' | 'double-tilde' | 'contrapositive' | 'de-morgan' | 'switcheroo';
export type Line =
  | { readonly open: true }
  | { readonly close: true }
  | { readonly text: string; readonly rule: RuleName; readonly from?: readonly number[] };

type Swap = (f: Formula) => Formula[];
const SWAPS: Partial<Record<RuleName, Swap>> = {
  'double-tilde': f => [not(not(f)), ...(f.kind === 'not' && f.of.kind === 'not' ? [f.of.of] : [])],
  contrapositive: f => f.kind === 'pair' && f.joint === '⊃'
    ? [pair(not(f.right), '⊃', not(f.left)), ...(f.left.kind === 'not' && f.right.kind === 'not' ? [pair(f.right.of, '⊃', f.left.of)] : [])] : [],
  'de-morgan': f => [
    ...(f.kind === 'pair' && f.joint === '∧' && f.left.kind === 'not' && f.right.kind === 'not' ? [not(pair(f.left.of, '∨', f.right.of))] : []),
    ...(f.kind === 'not' && f.of.kind === 'pair' && f.of.joint === '∨' ? [pair(not(f.of.left), '∧', not(f.of.right))] : []),
  ],
  switcheroo: f => f.kind !== 'pair' ? []
    : f.joint === '∨' ? [pair(not(f.left), '⊃', f.right)]
      : f.joint === '⊃' && f.left.kind === 'not' ? [pair(f.left.of, '∨', f.right)] : [],
};
/** Every result of making one swap somewhere in f. */
export function swaps(f: Formula, rule: RuleName): Formula[] {
  const here = SWAPS[rule]?.(f) ?? [];
  if (f.kind === 'not') return [...here, ...swaps(f.of, rule).map(not)];
  if (f.kind === 'pair') return [...here, ...swaps(f.left, rule).map(x => pair(x, f.joint, f.right)), ...swaps(f.right, rule).map(x => pair(f.left, f.joint, x))];
  return here;
}

export interface Verdict { readonly ok: boolean; readonly line: number; readonly why: string; readonly theorems: string[] }
/**
 * Checks a derivation line by line. `from` gives earlier line numbers (from 0, counting brackets).
 * A line may only lean on lines of its own fantasy; 'carry' copies one in from any fantasy around it.
 */
export function check(lines: readonly Line[]): Verdict {
  interface Level { readonly own: Set<number>; first: number; last: number }
  const levels: Level[] = [{ own: new Set(), first: -1, last: -1 }];
  const known = new Map<number, Formula>();
  let closed: { premise: Formula; outcome: Formula } | null = null;
  const theorems: string[] = [];
  const bad = (line: number, why: string): Verdict => ({ ok: false, line, why, theorems });

  for (let n = 0; n < lines.length; n++) {
    const line = lines[n]!, level = levels[levels.length - 1]!;
    if (closed && !('rule' in line && line.rule === 'fantasy')) return bad(n, 'After a fantasy closes, the next line must say what it showed.');
    if ('open' in line) { levels.push({ own: new Set(), first: -1, last: -1 }); continue; }
    if (level.first < 0 && levels.length > 1 && !('rule' in line && line.rule === 'premise')) return bad(n, 'A fantasy must begin with a premise.');
    if ('close' in line) {
      if (levels.length === 1) return bad(n, 'There is no fantasy to close.');
      closed = { premise: known.get(level.first)!, outcome: known.get(level.last)! };
      levels.pop(); continue;
    }
    const f = parse(line.text);
    if (!f) return bad(n, 'This is not a well-formed string.');
    const from = line.from ?? [];
    const around = levels.slice(0, -1).some(l => from.length === 1 && l.own.has(from[0]!));
    if (line.rule !== 'carry' && from.some(i => !level.own.has(i))) return bad(n, 'It leans on a line that is not in this fantasy.');
    const [a, b] = from.map(i => known.get(i)!);
    let why = '';
    switch (line.rule) {
      case 'premise':
        if (levels.length === 1) why = 'A premise needs a fantasy to live in.';
        else if (level.first >= 0) why = 'This fantasy already has its premise.';
        break;
      case 'carry':
        if (!around || !same(a!, f)) why = 'Carry-over copies a line from a fantasy around this one.';
        break;
      case 'joining':
        if (!a || !b || !same(f, pair(a, '∧', b))) why = 'Joining x and y gives <x∧y>.';
        break;
      case 'separation':
        if (!(a?.kind === 'pair' && a.joint === '∧' && (same(a.left, f) || same(a.right, f)))) why = 'Separation takes x or y out of <x∧y>.';
        break;
      case 'detachment': {
        const uses = (x?: Formula, i?: Formula) => !!x && i?.kind === 'pair' && i.joint === '⊃' && same(i.left, x) && same(i.right, f);
        if (!uses(a, b) && !uses(b, a)) why = 'Detachment needs both x and <x⊃y>, and gives y.';
        break;
      }
      case 'fantasy':
        if (!closed) why = 'No fantasy has just closed.';
        else if (!same(f, pair(closed.premise, '⊃', closed.outcome))) why = `The fantasy showed ${write(pair(closed.premise, '⊃', closed.outcome))}.`;
        closed = null;
        break;
      default:
        if (!a || !swaps(a, line.rule).some(x => same(x, f))) why = `The ${line.rule} rule does not turn that line into this one.`;
    }
    if (why) return bad(n, why);
    known.set(n, f); level.own.add(n); level.last = n;
    if (level.first < 0) level.first = n;
    if (levels.length === 1) theorems.push(write(f));
  }
  if (levels.length > 1) return bad(lines.length, 'A fantasy is still open.');
  if (closed) return bad(lines.length, 'After a fantasy closes, the next line must say what it showed.');
  return { ok: true, line: -1, why: '', theorems };
}

export function atoms(f: Formula): string[] {
  const s = new Set<string>();
  const go = (x: Formula): void => { if (x.kind === 'atom') s.add(x.name); else if (x.kind === 'not') go(x.of); else { go(x.left); go(x.right); } };
  go(f); return [...s].sort();
}
export function value(f: Formula, facts: Readonly<Record<string, boolean>>): boolean {
  if (f.kind === 'atom') return !!facts[f.name];
  if (f.kind === 'not') return !value(f.of, facts);
  const l = value(f.left, facts), r = value(f.right, facts);
  return f.joint === '∧' ? l && r : f.joint === '∨' ? l || r : !l || r;
}
/** The decision procedure: true in every possible world? */
export function alwaysTrue(f: Formula): boolean {
  const names = atoms(f);
  for (let i = 0; i < 2 ** names.length; i++) if (!value(f, Object.fromEntries(names.map((n, k) => [n, !!(i >> k & 1)])))) return false;
  return true;
}
