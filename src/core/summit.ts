/** What the Gödel chamber needs beyond numbering: proofs as numbers, properties with a hole, and the endless tower. */
import { CODONS, fromNumber, parse, PUNCTUATION, substitute, toNumber, write, writeTerm, type Sentence, type Term } from './godel';

/** The five axioms of TNT. */
export const AXIOMS = ['∀a:~Sa=0', '∀a:(a+0)=a', '∀a:∀a′:(a+Sa′)=S(a+a′)', '∀a:(a·0)=0', '∀a:∀a′:(a·Sa′)=((a·a′)+a)'] as const;

/** Real proofs in TNT. Each line is an axiom or follows from those before it. */
export const PROOFS = {
  'S0=S0': ['∀a:(a+0)=a', '(0+0)=0', '0=(0+0)', '0=0', 'S0=S0'],
  '(S0+S0)=SS0': ['∀a:∀a′:(a+Sa′)=S(a+a′)', '∀a′:(S0+Sa′)=S(S0+a′)', '(S0+S0)=S(S0+0)', '∀a:(a+0)=a', '(S0+0)=S0', 'S(S0+0)=SS0', '(S0+S0)=SS0'],
} as const;

const terms = (t: Term): Term[] => [t, ...(t.kind === 'next' ? Array.from({ length: t.times }, (_, i) => (i + 1 < t.times ? terms({ ...t, times: t.times - i - 1 })[0]! : t.of)).concat(terms(t.of).slice(1)) : t.kind === 'sum' || t.kind === 'product' ? [...terms(t.left), ...terms(t.right)] : [])];
const inside = (f: Sentence): Term[] => (f.kind === 'equal' ? [...terms(f.left), ...terms(f.right)] : f.kind === 'pair' ? [...inside(f.left), ...inside(f.right)] : inside(f.of));
const closed = (t: Term) => !writeTerm(t).includes('a');

/** Why line i is allowed, or null when it is not. Knows the axioms and five of TNT's rules. */
export function reason(lines: readonly string[], i: number): string | null {
  const f = parse(lines[i] ?? ''); if (!f) return null;
  const text = write(f), n = AXIOMS.indexOf(text as (typeof AXIOMS)[number]); if (n >= 0) return `axiom ${n + 1}`;
  const before = lines.slice(0, i).map((l) => parse(l)).filter((x) => x !== null), same = (a: Term, b: Term) => writeTerm(a) === writeTerm(b);
  for (const g of before) if (g.kind === 'all' && [...new Set(inside(f).filter(closed).map(writeTerm))].some((t) => write(substitute(g.of, g.variable, t)) === text)) return 'putting a number in for a letter';
  if (f.kind !== 'equal') return null;
  const equal = before.filter((x) => x.kind === 'equal'), up = (t: Term) => 'S' + writeTerm(t), l = writeTerm(f.left), r = writeTerm(f.right);
  if (equal.some((g) => same(g.left, f.right) && same(g.right, f.left))) return 'turning an equation round';
  if (equal.some((g) => up(g.left) === l && up(g.right) === r)) return 'S on both sides';
  if (equal.some((g) => writeTerm(g.left) === up(f.left) && writeTerm(g.right) === up(f.right))) return 'taking S from both sides';
  if (equal.some((g) => same(g.left, f.left) && equal.some((k) => same(g.right, k.left) && same(k.right, f.right)))) return 'joining two equations';
  return null;
}
export const proofNumber = (lines: readonly string[]) => BigInt(lines.map((l) => toNumber(l).toString()).join(PUNCTUATION));
/** The lines a number stands for, if it stands for any. */
export function readLines(n: bigint): (string | null)[] | null {
  const d = n.toString(); if (d.length % 3) return null;
  const lines = [''];
  for (const c of d.match(/.../g)!) if (c === PUNCTUATION) lines.push(''); else lines[lines.length - 1] += c;
  return lines.map((l) => (l ? fromNumber(BigInt(l)) : null));
}
export interface Verdict { ok: boolean; /** The first line that fails, or -1. */ fault: number; says: string; lines: (string | null)[] }
/** Is the first number the number of a proof of the string with the second? Arithmetic all the way down. */
export function isProofOf(proof: bigint, of: bigint): Verdict {
  const lines = readLines(proof);
  if (!lines) return { ok: false, fault: 0, says: 'Its digits do not come in threes, so it stands for nothing.', lines: [] };
  const mute = lines.findIndex((l) => l === null); if (mute >= 0) return { ok: false, fault: mute, says: `Line ${mute + 1} holds digits that stand for no sign.`, lines };
  const all = lines as string[], bad = all.findIndex((_, i) => reason(all, i) === null);
  if (bad >= 0) return { ok: false, fault: bad, says: parse(all[bad]!) ? `Line ${bad + 1} is a formula, but it does not follow.` : `Line ${bad + 1} is signs in a jumble, and not a formula.`, lines };
  const last = toNumber(all.at(-1)!); if (last !== of) return { ok: false, fault: all.length - 1, says: 'It is a proof, but of something else.', lines };
  return { ok: true, fault: -1, says: 'Every line is an axiom or follows. The property holds.', lines };
}
/** Spoils a proof's number: one digit, or one whole sign. The same press always does the same harm. */
export function spoil(n: bigint, press: number): { number: bigint; what: string } {
  const d = n.toString();
  if (press % 2 === 0) { const i = (press * 7 + 13) % d.length; return { number: BigInt(d.slice(0, i) + String((Number(d[i]) + 4) % 10 || 5) + d.slice(i + 1)), what: `digit ${i + 1}` }; }
  const swaps: [string, string][] = [['+', '·'], ['0', 'a'], ['=', '+'], ['S', '0']], c = d.match(/.../g)!, [a, b] = swaps[((press - 1) / 2) % swaps.length]!;
  const where = c.flatMap((x, i) => (x === CODONS[a] ? [i] : [])), i = where[(press * 5 + 3) % Math.max(1, where.length)] ?? 0; c[i] = CODONS[b]!;
  return { number: BigInt(c.join('')), what: `sign ${i + 1}` };
}

const value = (t: Term, env: ReadonlyMap<string, number>): number => (t.kind === 'zero' ? 0 : t.kind === 'variable' ? env.get(t.name)! : t.kind === 'next' ? t.times + value(t.of, env) : t.kind === 'sum' ? value(t.left, env) + value(t.right, env) : value(t.left, env) * value(t.right, env));
/** Truth, looking no further than `limit` for each letter. Exact only when that is far enough. */
export function holds(f: Sentence, limit: number, env: ReadonlyMap<string, number> = new Map()): boolean {
  switch (f.kind) {
    case 'equal': return value(f.left, env) === value(f.right, env);
    case 'not': return !holds(f.of, limit, env);
    case 'pair': { const l = holds(f.left, limit, env); return f.joint === '∧' ? l && holds(f.right, limit, env) : f.joint === '∨' ? l || holds(f.right, limit, env) : !l || holds(f.right, limit, env); }
    default: { const want = f.kind === 'some'; for (let n = 0; n <= limit; n++) if (holds(f.of, limit, new Map(env).set(f.variable, n)) === want) return want; return !want; }
  }
}
/** Formulas with one hole. No letter in them need look past the number put in, so `holds` is exact. */
export const HOLES = [
  { text: '~∃a:(a·a)=a′', hole: 'a′', says: 'is not a square number' },
  { text: '~∃a:∃a′′:(SSa·SSa′′)=a′', hole: 'a′', says: 'is not a product of two numbers bigger than one' },
  { text: 'a=S0', hole: 'a', says: 'is one' },
] as const;
export const fill = (text: string, hole: string, n: number) => substitute(parse(text)!, hole, 'S'.repeat(n) + '0');

export function isSquare(n: bigint): boolean {
  if (n < 2n) return n >= 0n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x * x === n; x = y; }
}
/** Signs one by one, a letter keeping its primes to itself or not. */
export const signs = (s: string) => [...s];
export const threes = (n: bigint) => n.toString().replace(/\B(?=(\d{3})+$)/g, ',');

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** The systems you get by adding each new G as an axiom, and the G each one cannot prove. */
export const gName = (k: number) => (k === 0 ? 'G' : 'G' + [...String(k)].map((d) => SUB[Number(d)]).join(''));
export const system = (k: number) => 'TNT' + (k === 0 ? '' : k <= 2 ? Array.from({ length: k }, (_, i) => ` + ${gName(i)}`).join('') : ` + G … ${gName(k - 1)}`);

/** A program whose output is itself: a phrase, and the same phrase quoted. It has the shape of Quine's sentence. */
const PHRASE = "const s = %; print(s.replace('%', JSON.stringify(s)));";
export const SELF = PHRASE.replace('%', JSON.stringify(PHRASE));
/** Runs the program above, and only that one. Nothing a visitor types ever comes here. */
export function runSelf(): string { let out = ''; new Function('print', SELF)((x: string) => { out += x; }); return out; }

const sup = (n: number) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');
export type Deed = 'not' | 'after' | 'turn';
/** One thing done to a sentence, and the sum that does the same to its number. Null when it cannot be done here. */
export function both(text: string, deed: Deed): { text: string; number: bigint; sum: string } | null {
  const f = parse(text); if (!f) return null;
  const s = write(f), n = toNumber(s), ten = (k: number) => 10n ** BigInt(k);
  if (deed === 'not') return s.startsWith('~')
    ? { text: s.slice(1), number: n % ten(3 * s.length - 3), sum: `the remainder after dividing by 10${sup(3 * s.length - 3)}` }
    : { text: '~' + s, number: 223n * ten(3 * s.length) + n, sum: `223 × 10${sup(3 * s.length)} + the old number` };
  if (f.kind !== 'equal') return null;
  const l = writeTerm(f.left), r = writeTerm(f.right), L = toNumber(l), R = toNumber(r), a = 3 * l.length, b = 3 * r.length;
  if (deed === 'turn') return { text: `${r}=${l}`, number: (R * 1000n + 111n) * ten(a) + L, sum: `(${R} × 1000 + 111) × 10${sup(a)} + ${L}` };
  return { text: `S${l}=S${r}`, number: ((123n * ten(a) + L) * 1000000n + 111123n) * ten(b) + R, sum: `((123 × 10${sup(a)} + ${L}) × 10⁶ + 111123) × 10${sup(b)} + ${R}` };
}
