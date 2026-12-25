/**
 * Hofstadter's butterfly: which energies an electron on a square lattice may have, when p/q of
 * a flux quantum threads each cell. For p/q in lowest terms there are q bands, from the
 * Harper equation: E u(j) = u(j+1) + u(j-1) + 2 cos(2 pi j p/q + k) u(j).
 */
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Eigenvalues of a real symmetric matrix, smallest first, by Jacobi's method. */
export function eigenvalues(m: number[][]): number[] {
  const n = m.length, a = m.map(r => [...r]);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) off += a[i]![j]! ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const apq = a[p]![q]!;
      if (Math.abs(apq) < 1e-300) continue;
      const th = (a[q]![q]! - a[p]![p]!) / (2 * apq), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k]![p]!, y = a[k]![q]!; a[k]![p] = c * x - s * y; a[k]![q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p]![k]!, y = a[q]![k]!; a[p]![k] = c * x - s * y; a[q]![k] = s * x + c * y; }
    }
  }
  return a.map((r, i) => r[i]!).sort((x, y) => x - y);
}
function harper(p: number, q: number, k: number, wrap: number): number[][] {
  const m = Array.from({ length: q }, () => new Array<number>(q).fill(0));
  for (let j = 0; j < q; j++) {
    m[j]![j]! += 2 * Math.cos(2 * Math.PI * p * j / q + k);
    const n = (j + 1) % q, w = j + 1 === q ? wrap : 1;
    m[j]![n]! += w; m[n]![j]! += w;
  }
  return m;
}
/** The q bands [low, high], lowest first. Their edges are at two opposite corners of the zone. */
export function bands(p: number, q: number): [number, number][] {
  if (q < 1 || gcd(p, q) !== 1) throw new RangeError('p/q must be in lowest terms');
  const a = eigenvalues(harper(p, q, 0, 1)), b = eigenvalues(harper(p, q, Math.PI / q, -1));
  return a.map((x, i) => [Math.min(x, b[i]!), Math.max(x, b[i]!)]);
}
/** Every fraction from 0 to 1 with a denominator up to `most`, in order of size. */
export function fluxes(most: number): [number, number][] {
  const f: [number, number][] = [[0, 1], [1, 1]];
  for (let q = 2; q <= most; q++) for (let p = 1; p < q; p++) if (gcd(p, q) === 1) f.push([p, q]);
  return f.sort((a, b) => a[0] / a[1] - b[0] / b[1]);
}
