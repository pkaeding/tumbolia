/** Gödel numbering and self-reference, by way of Hofstadter's Typographical Number Theory (TNT). */

/** Three digits for each sign, as in the book. */
export const CODONS: Readonly<Record<string, string>> = {
  '0': '666', S: '123', '=': '111', '+': '112', '·': '236', '(': '362', ')': '323', '<': '212', '>': '213', '[': '312', ']': '313',
  a: '262', '′': '163', '∧': '161', '∨': '616', '⊃': '633', '~': '223', '∃': '333', '∀': '626', ':': '636',
};
/** The mark that separates one line of a derivation from the next. */
export const PUNCTUATION = '611';
const SIGNS = Object.fromEntries(Object.entries(CODONS).map(([k, v]) => [v, k]));

/** Easier typing: * for ·, ' for ′, & | for ∧ ∨, E and V for the quantifiers. Spaces are dropped. */
export const tidy = (s: string) => s.replace(/\s+/g, '').replace(/[*&|'’EV]/g, c => ({ '*': '·', '&': '∧', '|': '∨', "'": '′', '’': '′', E: '∃', V: '∀' })[c]!);

export function toNumber(text: string): bigint {
  const s = tidy(text);
  if (!s) throw new RangeError('nothing to number');
  return BigInt([...s].map(c => { const d = CODONS[c]; if (!d) throw new RangeError(`"${c}" is not a sign of TNT`); return d; }).join(''));
}
/** The string a number stands for, or null when it stands for none. */
export function fromNumber(n: bigint): string | null {
  const d = n.toString();
  if (n < 1n || d.length % 3) return null;
  const signs = d.match(/.../g)!.map(c => SIGNS[c]);
  return signs.every(x => x !== undefined) ? signs.join('') : null;
}

export type Term =
  | { readonly kind: 'zero' } | { readonly kind: 'variable'; readonly name: string } | { /** A run of S's, kept as a count so that long numerals stay cheap. */ readonly kind: 'next'; readonly times: number; readonly of: Term }
  | { readonly kind: 'sum' | 'product'; readonly left: Term; readonly right: Term };
export type Sentence =
  | { readonly kind: 'equal'; readonly left: Term; readonly right: Term }
  | { readonly kind: 'not'; readonly of: Sentence }
  | { readonly kind: 'pair'; readonly joint: string; readonly left: Sentence; readonly right: Sentence }
  | { readonly kind: 'some' | 'all'; readonly variable: string; readonly of: Sentence };

/** Reads a formula of (austere) TNT, or gives null. */
export function parse(text: string): Sentence | null {
  const s = tidy(text);
  let i = 0;
  const eat = (c: string) => s[i] === c && (i++, true);
  const name = () => { let v = 'a'; while (eat('′')) v += '′'; return v; };
  const term = (): Term | null => {
    if (eat('0')) return { kind: 'zero' };
    if (eat('a')) return { kind: 'variable', name: name() };
    if (eat('S')) { let n = 1; while (eat('S')) n++; const of = term(); return of && { kind: 'next', times: n, of }; }
    if (!eat('(')) return null;
    const left = term(), kind = eat('+') ? 'sum' : eat('·') ? 'product' : null, right = kind && term();
    return left && right && eat(')') ? { kind: kind!, left, right } : null;
  };
  const sentence = (): Sentence | null => {
    if (eat('~')) { const of = sentence(); return of && { kind: 'not', of }; }
    if (s[i] === '∃' || s[i] === '∀') {
      const kind = s[i++] === '∃' ? 'some' as const : 'all' as const;
      if (!eat('a')) return null;
      const variable = name();
      if (!eat(':')) return null;
      const of = sentence();
      // The quantified variable must be there and free, so that nothing is quantified twice or in vain.
      return of && free(of).has(variable) ? { kind, variable, of } : null;
    }
    if (eat('<')) {
      const left = sentence(), joint = s[i++];
      const right = joint && '∧∨⊃'.includes(joint) ? sentence() : null;
      if (!left || !right || !eat('>')) return null;
      const lf = free(left), rf = free(right), lb = bound(left), rb = bound(right);
      if ([...lf].some(v => rb.has(v)) || [...rf].some(v => lb.has(v))) return null;
      return { kind: 'pair', joint: joint!, left, right };
    }
    const left = term(), right = left && eat('=') ? term() : null;
    return right ? { kind: 'equal', left: left!, right } : null;
  };
  const f = sentence();
  return f && i === s.length ? f : null;
}
const inTerm = (t: Term): string[] => t.kind === 'zero' ? [] : t.kind === 'variable' ? [t.name] : t.kind === 'next' ? inTerm(t.of) : [...inTerm(t.left), ...inTerm(t.right)];
export function free(f: Sentence): Set<string> {
  if (f.kind === 'equal') return new Set([...inTerm(f.left), ...inTerm(f.right)]);
  if (f.kind === 'pair') return new Set([...free(f.left), ...free(f.right)]);
  const s = free(f.of); if (f.kind !== 'not') s.delete(f.variable);
  return s;
}
export function bound(f: Sentence): Set<string> {
  if (f.kind === 'equal') return new Set();
  if (f.kind === 'pair') return new Set([...bound(f.left), ...bound(f.right)]);
  const s = bound(f.of); if (f.kind !== 'not') s.add(f.variable);
  return s;
}
/** A sentence has no free variables, so it says something true or false. */
export const isClosed = (f: Sentence) => free(f).size === 0;

export const writeTerm = (t: Term): string => t.kind === 'zero' ? '0' : t.kind === 'variable' ? t.name : t.kind === 'next' ? 'S'.repeat(t.times) + writeTerm(t.of) : `(${writeTerm(t.left)}${t.kind === 'sum' ? '+' : '·'}${writeTerm(t.right)})`;
export const write = (f: Sentence): string => f.kind === 'equal' ? `${writeTerm(f.left)}=${writeTerm(f.right)}`
  : f.kind === 'not' ? '~' + write(f.of) : f.kind === 'pair' ? `<${write(f.left)}${f.joint}${write(f.right)}>`
    : `${f.kind === 'some' ? '∃' : '∀'}${f.variable}:${write(f.of)}`;

/** The TNT name of a number: S0, SS0, SSS0 and so on. Only for numbers one could write out. */
export function numeral(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0 || n > 1e6) throw new RangeError('too long to write out');
  return 'S'.repeat(n) + '0';
}
/** Puts a term without variables in place of a free variable. */
export function substitute(f: Sentence, variable: string, by: string): Sentence {
  // Variables never clash here, because `by` has none. Work on the text of each term.
  const t = (x: Term): Term => x.kind === 'variable' ? (x.name === variable ? value : x) : x.kind === 'zero' ? x : x.kind === 'next' ? longer(x.times, t(x.of)) : { ...x, left: t(x.left), right: t(x.right) };
  const whole = parse(`${by}=0`);
  if (whole?.kind !== 'equal' || inTerm(whole.left).length) throw new RangeError('only a term without variables can go in');
  const value = whole.left;
  const longer = (times: number, of: Term): Term => of.kind === 'next' ? { ...of, times: of.times + times } : { kind: 'next', times, of };
  const go = (g: Sentence): Sentence => g.kind === 'equal' ? { ...g, left: t(g.left), right: t(g.right) }
    : g.kind === 'pair' ? { ...g, left: go(g.left), right: go(g.right) }
      : g.kind === 'not' ? { ...g, of: go(g.of) } : g.variable === variable ? g : { ...g, of: go(g.of) };
  return go(f);
}

/**
 * Arithmoquining: a formula with one free variable is given its own Gödel number to talk about.
 * The numeral has as many S's as the number itself, which no universe could hold, so the result is
 * described and not written: `before` + `number` S's + `0` + `after`, at every place in `holes`.
 */
export interface Arithmoquine { readonly formula: string; readonly variable: string; readonly number: bigint; /** The text between the holes: one more piece than there are holes. */ readonly pieces: readonly string[]; /** Signs in the finished sentence. */ readonly length: bigint }
export function arithmoquine(text: string): Arithmoquine | null {
  const f = parse(text);
  if (!f) return null;
  const variables = [...free(f)];
  if (variables.length !== 1) return null;
  const variable = variables[0]!, formula = write(f), number = toNumber(formula);
  // The variable is free, so (by the rules above) every mention of it is the free one.
  const pieces = formula.split(new RegExp(`${variable}(?!′)`));
  const length = pieces.reduce((n, p) => n + BigInt(p.length), 0n) + BigInt(pieces.length - 1) * (number + 1n);
  return { formula, variable, number, pieces, length };
}

/** Quine's trick in words: a phrase, preceded by itself in quotation marks. */
export const quine = (phrase: string) => `“${phrase}” ${phrase}`;
/** Is this sentence a phrase after its own quotation? If so, that phrase. */
export function quined(sentence: string): string | null {
  const m = /^[“"](.+)[”"] (.+)$/su.exec(sentence);
  return m && m[1] === m[2] ? m[1]! : null;
}
/** Does it speak of its own quining? Then what it describes is itself, sign for sign. */
export const describesItself = (sentence: string) => /preceded by its (own )?quotation/.test(quined(sentence) ?? '');

/**
 * The two halves of Gödel's sentence. PROOF and QUINE stand for long TNT formulas that say
 * "a is the number of a proof of the string numbered a′" and "a′ is the number you get by arithmoquining a″".
 * They exist because both checks are the bounded, BlooP kind.
 */
export const UNCLE = '~∃a:∃a′:<PROOF{a,a′}∧QUINE{a″,a′}>';
/** The uncle, given its own number u to talk about. It says: there is no proof of the arithmoquine of u. And that is this. */
export const G = '~∃a:∃a′:<PROOF{a,a′}∧QUINE{u,a′}>';
