/**
 * The butterfly at speed, and the smaller butterflies inside it.
 * With hop strength one, the energy bands at flux p/q begin and end where Harper's equation
 * is even or odd about a mirror point. That splits each matrix into two of half the size with
 * nothing but a middle and two neighbours, which can be solved in no time.
 */
export type Flux = readonly [number, number];
/** Eigenvalues of a symmetric matrix that has only a diagonal `d` and neighbours `e` (one shorter), by QL with shifts. */
export function tridiagonal(d: number[], e: number[]): number[] {
  const n = d.length; d = [...d]; e = [...e, 0];
  for (let l = 0; l < n; l++) for (let round = 0; round < 60; round++) {
    let m = l; while (m < n - 1 && Math.abs(e[m]!) > 1e-15 * (Math.abs(d[m]!) + Math.abs(d[m + 1]!) + 1e-3)) m++;
    if (m === l) break;
    let g = (d[l + 1]! - d[l]!) / (2 * e[l]!), r = Math.hypot(g, 1), s = 1, c = 1, p = 0, i = m - 1;
    g = d[m]! - d[l]! + e[l]! / (g + (g < 0 ? -r : r));
    for (; i >= l; i--) {
      let f = s * e[i]!; const b = c * e[i]!; r = Math.hypot(f, g); e[i + 1] = r;
      if (r === 0) { d[i + 1]! -= p; e[m] = 0; break; }
      s = f / r; c = g / r; g = d[i + 1]! - p; r = (d[i]! - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b; f = 0;
    }
    if (r === 0 && i >= l) continue;
    d[l]! -= p; e[l] = g; e[m] = 0;
  }
  return d.sort((x, y) => x - y);
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** x with p x = 1, counting round a clock of q hours. */
export function inverse(p: number, q: number): number {
  let [a, b, x, y] = [mod(p, q), q, 1, 0];
  while (b) { const k = Math.floor(a / b); [a, b, x, y] = [b, a - k * b, y, x - k * y]; }
  return q === 1 ? 0 : mod(x, q);
}
type Chain = [middle: number[], beside: number[]];
/** Harper's matrix at the two opposite corners of the zone, each split into its even and odd halves. */
function corners(p: number, q: number): [Chain[], Chain[]] {
  const wave = (j: number, k: number) => 2 * Math.cos(2 * Math.PI * (mod(p * j, q) / q) + k), flat = (n: number) => new Array<number>(Math.max(0, n)).fill(1), all = (q - 1) >> 1;
  // First corner: mirror about site 0.
  const v = Array.from({ length: Math.floor(q / 2) + 1 }, (_, j) => wave(j, 0)); let a: Chain[];
  if (q % 2) {
    const even = [...v], odd = v.slice(1); even[all]! += 1; odd[all - 1]! -= 1; const hop = flat(all); hop[0] = Math.SQRT2;
    a = [[even, hop], [odd, flat(all - 1)]];
  } else {
    const hop = flat(q / 2); if (q === 2) hop[0] = 2; else { hop[0] = Math.SQRT2; hop[hop.length - 1] = Math.SQRT2; }
    a = [[v, hop]]; if (q > 2) a.push([v.slice(1, -1), flat(q / 2 - 2)]);
  }
  // The opposite corner: the mirror moves, and going once round changes the sign.
  const turn = mod(-inverse(p, q), q);
  if (q % 2) {
    const c = (turn % 2 ? turn + q : turn) / 2, w = Array.from({ length: all + 1 }, (_, n) => wave(c + n, Math.PI / q));
    const even = [...w], odd = w.slice(1); even[all]! -= 1; odd[all - 1]! += 1; const hop = flat(all); hop[0] = Math.SQRT2;
    return [a, [[even, hop], [odd, flat(all - 1)]]];
  }
  const h = q / 2, w = Array.from({ length: h }, (_, n) => wave((turn + 1) / 2 + n, Math.PI / q)), even = [...w], odd = [...w];
  even[0]! += 1; even[h - 1]! -= 1; odd[0]! -= 1; odd[h - 1]! += 1; return [a, [[even, flat(h - 1)], [odd, flat(h - 1)]]];
}
/** The q bands at flux p/q, as low and high edges in turn: 2q numbers, smallest first. */
export function edges(p: number, q: number): Float64Array {
  if (q === 1) return Float64Array.of(-4, 4);
  const [a, b] = corners(p, q).map((c) => c.flatMap(([d, e]) => tridiagonal(d, e)).sort((x, y) => x - y)) as [number[], number[]];
  const out = new Float64Array(2 * q); for (let i = 0; i < q; i++) { out[2 * i] = Math.min(a[i]!, b[i]!); out[2 * i + 1] = Math.max(a[i]!, b[i]!); }
  return out;
}
/** How many eigenvalues lie below x, by counting the changes of sign (Sturm). */
function under(chains: Chain[], x: number): number {
  let c = 0; for (const [d, e] of chains) { let r = 1; for (let k = 0; k < d.length; k++) { const h = k ? e[k - 1]! : 0; r = d[k]! - x - (k ? (h * h) / r : 0); if (r === 0) r = 1e-300; if (r < 0) c++; } } return c;
}
/** Only the bands from a up to b, to `fine` parts of their whole spread. For a small butterfly in a long fraction this is far less work than all of them. */
export function edgesBetween(p: number, q: number, a: number, b: number, fine = 1e-4): Float64Array {
  const at = corners(p, q), find = (c: Chain[], i: number, lo: number, hi: number, near: number) => { while (hi - lo > near) { const m = (lo + hi) / 2; if (under(c, m) > i) hi = m; else lo = m; } return (lo + hi) / 2; };
  // The spectrum is its own mirror image, so the lowest edge gives the highest. Find it roughly, then well.
  let low = -4.01, high = 0.01; while (high - low > 1e-9 && high - low > fine * 0.1 * Math.abs(high)) { const m = (low + high) / 2; if (Math.max(...at.map((c) => under(c, m))) > a) high = m; else low = m; }
  const wide = Math.max(1e-9, -low), out = new Float64Array(2 * (b - a));
  for (let i = a; i < b; i++) { const [x, y] = at.map((c) => find(c, i, -wide, wide, wide * fine)) as [number, number]; out[2 * (i - a)] = Math.min(x, y); out[2 * (i - a) + 1] = Math.max(x, y); }
  return out;
}
/** The whole number that belongs to the gap above band r: the t in r = q s + p t. It stays the same all along a wing. */
export function wing(p: number, q: number, r: number): number { const t = mod(r * inverse(p, q), q); return t > q / 2 ? t - q : t; }
/** Which gap at p/q belongs to wing t: how many bands lie below it. */
export const below = (p: number, q: number, t: number) => mod(p * t, q);

/** The fraction with the smallest denominator strictly between a and b. */
export function simplest(a: number, b: number): Flux {
  let [lp, lq, hp, hq] = [0, 1, 1, 1];
  for (let k = 0; k < 100_000; k++) { const p = lp + hp, q = lq + hq, x = p / q; if (x <= a) { lp = p; lq = q; } else if (x >= b) { hp = p; hq = q; } else return [p, q]; }
  return [lp + hp, lq + hq];
}

/** A butterfly somewhere inside the butterfly: the fluxes it runs between, neighbours in the table of fractions. */
export interface Window { from: Flux; to: Flux; /** The wing that borders it, or 0 for the whole. */ rim: number }
export const WHOLE: Window = { from: [0, 1], to: [1, 1], rim: 0 };
const value = (f: Flux) => f[0] / f[1];
export const middle = (w: Window): Flux => [w.from[0] + w.to[0], w.from[1] + w.to[1]];
/** The smaller butterfly found at x, where 0 to 1 runs across this one. Each is this one again, squeezed. */
export function inner(w: Window, x: number): Window {
  // Inside the whole they run 0 to 1/3, 1/3 to 2/5, 2/5 to 3/7 and so on up to a half, then back.
  const y = Math.min(0.4999, Math.max(1e-9, Math.min(x, 1 - x))), k = Math.min(6, Math.floor(y / (1 - 2 * y)));
  const lo: Flux = [k, 2 * k + 1], hi: Flux = [k + 1, 2 * k + 3], flip = ([p, q]: Flux): Flux => [q - p, q];
  const move = ([p, q]: Flux): Flux => [w.to[0] * p + w.from[0] * (q - p), w.to[1] * p + w.from[1] * (q - p)];
  const [from, to] = x > 0.5 ? [move(flip(hi)), move(flip(lo))] : [move(lo), move(hi)], end = from[1] > to[1] ? from : to;
  return { from, to, rim: wing(end[0], end[1], (end[1] + 1) / 2) };
}
/** Where a flux inside the window would be if the window were the whole: its place in the bigger pattern. */
export const unsqueezed = (w: Window, p: number, q: number): Flux => { const a = p * w.from[1] - q * w.from[0], b = q * w.to[0] - p * w.to[1]; return [a, a + b]; };
/** One line of the picture: the bands of this butterfly at p/q, and the wing each gap belongs to, counted as if this butterfly were the whole. */
export interface Row { flux: number; q: number; edges: Float64Array; wings: Int32Array }
export function row(w: Window, p: number, q: number): Row {
  let a = 0, b = q;
  if (w.rim) { const g = below(p, q, w.rim); a = Math.min(g, q - g); b = q - a; }
  const [lp, lq] = unsqueezed(w, p, q), wings = new Int32Array(Math.max(0, b - a - 1)); for (let r = 1; r < b - a; r++) wings[r - 1] = wing(lp, lq, r);
  return { flux: value([p, q]), q, edges: w.rim ? edgesBetween(p, q, a, b) : edges(p, q), wings };
}
/** Roughly how much work a line is. */
export const work = (w: Window, p: number, q: number) => q * (w.rim ? unsqueezed(w, p, q)[1] : q / 4);
/** Lines that cost more than this are left out. */
export const TOO_MUCH = 120_000;
/** How much of a butterfly can be drawn, from 0 to 1. */
export const drawable = (w: Window, rows: number) => lines(w, rows).filter(([p, q]) => work(w, p, q) < TOO_MUCH).length / rows;
/** The smaller butterfly at x or, if its fractions are too long to solve, the nearest one outwards that will still look like one. */
export function innerDrawable(w: Window, x: number, rows: number, need = 0.95): Window {
  const side = x > 0.5 ? 1 : 0, y = side ? 1 - x : x; let best = inner(w, x), most = drawable(best, rows);
  for (let k = Math.min(6, Math.floor(Math.min(0.4999, y) / (1 - 2 * Math.min(0.4999, y)))) - 1; k >= 0 && most < need; k--) {
    const at = (k + 0.5) / (2 * k + 2), next = inner(w, side ? 1 - at : at), d = drawable(next, rows); if (d > most) { best = next; most = d; }
  }
  return best;
}
/** The fluxes to draw so that `rows` lines cover the window evenly, each the simplest there is in its place. */
export function lines(w: Window, rows: number): Flux[] {
  const a = value(w.from), s = (value(w.to) - a) / rows;
  return Array.from({ length: rows }, (_, k) => simplest(a + s * k, a + s * (k + 1)));
}
