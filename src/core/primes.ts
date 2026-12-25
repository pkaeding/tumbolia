/** Composites are made; primes are what nobody made. The figure is drawn, and the ground is left. */
export interface Made { readonly n: number; readonly by: readonly [number, number] }
/** Every composite up to `last`, each with the first pair of factors (both 2 or more) that produces it. */
export function composites(last: number): Made[] {
  const by = new Map<number, [number, number]>();
  for (let a = 2; a * a <= last; a++) for (let b = a; a * b <= last; b++) if (!by.has(a * b)) by.set(a * b, [a, b]);
  return [...by].sort((x, y) => x[0] - y[0]).map(([n, b]) => ({ n, by: b }));
}
/** What is left over, from 2 to `last`. */
export function primes(last: number): number[] {
  const made = new Set(composites(last).map(c => c.n));
  return Array.from({ length: Math.max(0, last - 1) }, (_, i) => i + 2).filter(n => !made.has(n));
}
export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
/** Euclid's step: a prime that is not in the list, whatever list of primes you bring. */
export function another(list: readonly number[]): number {
  const n = list.reduce((p, x) => p * x, 1) + 1;
  if (!Number.isSafeInteger(n)) throw new RangeError('too many primes for exact sums');
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
}
