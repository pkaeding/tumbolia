/** Hofstadter's self-referring sequences, and wondrous numbers. Arrays are indexed by n. */
function fill(last: number, start: readonly number[], step: (a: number[], n: number) => number): number[] {
  const a = [...start];
  for (let n = a.length; n <= last; n++) a.push(step(a, n));
  return a.slice(0, last + 1);
}
/** G(n) = n - G(G(n-1)), G(0) = 0. */
export const G = (last: number) => fill(last, [0], (a, n) => n - a[a[n - 1]!]!);
/** H(n) = n - H(H(H(n-1))), H(0) = 0. */
export const H = (last: number) => fill(last, [0], (a, n) => n - a[a[a[n - 1]!]!]!);
/** Q(n) = Q(n - Q(n-1)) + Q(n - Q(n-2)), Q(1) = Q(2) = 1. Entry 0 is a filler. Nobody has shown that it never runs off the end. */
export const Q = (last: number) => fill(last, [0, 1, 1], (a, n) => a[n - a[n - 1]!]! + a[n - a[n - 2]!]!);
/** F(n) = n - M(F(n-1)) and M(n) = n - F(M(n-1)), each defined by the other. F(0) = 1, M(0) = 0. */
export function married(last: number): { F: number[]; M: number[] } {
  const F = [1], M = [0];
  for (let n = 1; n <= last; n++) { M.push(n - F[M[n - 1]!]!); F.push(n - M[F[n - 1]!]!); }
  return { F, M };
}
/** The tree that a sequence draws: n hangs from its value. children[k] lists every n > k with a(n) = k. */
export function tree(a: readonly number[]): number[][] {
  const children: number[][] = a.map(() => []);
  a.forEach((parent, n) => { if (n > parent) children[parent]!.push(n); });
  return children;
}
export const GOLDEN = (1 + Math.sqrt(5)) / 2;

/** From n down to 1 by halving evens and taking odds to 3n + 1. Stops at `most` steps whether or not it has arrived. */
export function wondrous(n: bigint, most = 100_000): { path: bigint[]; arrived: boolean } {
  if (n < 1n) throw new RangeError('start from 1 or more');
  const path = [n];
  while (n !== 1n && path.length <= most) { n = n % 2n ? 3n * n + 1n : n / 2n; path.push(n); }
  return { path, arrived: n === 1n };
}
