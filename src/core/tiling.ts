/**
 * A plane of two creatures. Take a chessboard. On the light squares stands the figure, and its
 * four sides may be pulled into any shape. The dark squares get no shape of their own: the
 * ground is only what the figures leave. Every line of the board is owned once and used by
 * the two tiles that share it, so there can be no gap.
 * Tiles are given as rings of points, anticlockwise, in units of one square of the board.
 */
export type P2 = readonly [number, number];
/** How each row of figures is made from the row below: moved, flipped over, or turned half round. */
export type Symmetry = 'slide' | 'glide' | 'turn';
/** The figure's four sides, without the corners. Low and high run left to right, left and right run upwards. */
export interface Sides { low: P2[]; right: P2[]; high: P2[]; left: P2[] }
export type Side = keyof Sides;
export interface Design extends Sides {
  /** Eyes, each in its own creature's square. */
  figureEye: P2; groundEye: P2;
}
export const SIDES: readonly Side[] = ['low', 'right', 'high', 'left'];
const ENDS: Record<Side, readonly [P2, P2]> = { low: [[0, 0], [1, 0]], right: [[1, 0], [1, 1]], high: [[0, 1], [1, 1]], left: [[0, 0], [0, 1]] };
const odd = (n: number) => (n & 1) === 1;
export const isFigure = (i: number, j: number) => !odd(i + j);

/** Rounds the corners a little. The same line backwards gives the same curve backwards. */
function soften(line: P2[]): P2[] {
  const out: P2[] = [line[0]!];
  for (let k = 1; k < line.length - 1; k++) {
    const a = line[k - 1]!, b = line[k]!, c = line[k + 1]!, near = (p: P2, t: number): P2 => [b[0] + (p[0] - b[0]) * t, b[1] + (p[1] - b[1]) * t];
    out.push(near(a, 0.22), near(c, 0.22));
  }
  out.push(line[line.length - 1]!);
  return out;
}
/** One side of the figure in the square (i, j), from its low or left end. */
function side(d: Sides, how: Symmetry, i: number, j: number, which: Side): P2[] {
  const mirror = odd(j) && how !== 'slide', flip = odd(j) && how === 'turn';
  let from = which;
  if (mirror && (which === 'left' || which === 'right')) from = which === 'left' ? 'right' : 'left';
  if (flip && (which === 'low' || which === 'high')) from = which === 'low' ? 'high' : 'low';
  const [a, b] = ENDS[from], line = soften([a, ...d[from], b]).map(([x, y]): P2 => [i + (mirror ? 1 - x : x), j + (flip ? 1 - y : y)]);
  const backwards = which === 'low' || which === 'high' ? mirror : flip;
  return backwards ? line.reverse() : line;
}
/** The line of the board from (i, j) to the right. */
const across = (d: Sides, how: Symmetry, i: number, j: number) => (isFigure(i, j) ? side(d, how, i, j, 'low') : side(d, how, i, j - 1, 'high'));
/** The line of the board from (i, j) upwards. */
const upward = (d: Sides, how: Symmetry, i: number, j: number) => (isFigure(i, j) ? side(d, how, i, j, 'left') : side(d, how, i - 1, j, 'right'));

/** The ring of the tile in square (i, j), figure or ground alike. */
export function tile(d: Sides, how: Symmetry, i: number, j: number): P2[] {
  return [
    ...across(d, how, i, j).slice(0, -1), ...upward(d, how, i + 1, j).slice(0, -1),
    ...across(d, how, i, j + 1).reverse().slice(0, -1), ...upward(d, how, i, j).reverse().slice(0, -1),
  ];
}
/** Where a point of the first-row creature is in row j's version of it, inside one square. */
export const inRow = (p: P2, how: Symmetry, j: number): P2 => [odd(j) && how !== 'slide' ? 1 - p[0] : p[0], odd(j) && how === 'turn' ? 1 - p[1] : p[1]];

/** Signed: positive for a ring that runs anticlockwise. */
export const area = (ring: readonly P2[]) => ring.reduce((s, [x, y], k) => { const [u, v] = ring[(k + 1) % ring.length]!; return s + x * v - u * y; }, 0) / 2;
/** How many times the ring winds round a point. */
export function winding(ring: readonly P2[], [x, y]: P2): number {
  let w = 0;
  ring.forEach(([ax, ay], k) => {
    const [bx, by] = ring[(k + 1) % ring.length]!, left = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y && by > y && left > 0) w++; else if (ay > y && by <= y && left < 0) w--;
  });
  return w;
}
/** Does the ring keep clear of itself? */
export function isSimple(ring: readonly P2[]): boolean {
  const n = ring.length, turn = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = ring[i]!, b = ring[i + 1]!, c = ring[j]!, d = ring[(j + 1) % n]!;
    if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0])) continue;
    if (turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0) return false;
  }
  return true;
}
/**
 * Can this design be cut out? If all its tiles are simple rings, they cover each point of the
 * plane exactly once: going round every tile counts each inner line once each way, so the
 * windings of all tiles about any point always add up to one, and a simple ring gives 0 or 1.
 */
export function fits(d: Sides, how: Symmetry): boolean {
  return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => { const t = tile(d, how, i!, j!); return area(t) > 0.05 && isSimple(t); });
}
const swap = (d: Design, which: Side, k: number, p: P2): Design => ({ ...d, [which]: d[which].map((q, i) => (i === k ? p : q)) });
/** Move one point of one side as far towards `to` as the plane allows. */
export function pull(d: Design, how: Symmetry, which: Side, k: number, to: P2): Design {
  const from = d[which][k]; if (!from) return d;
  for (let t = 1; t > 0.04; t *= 0.7) { const next = swap(d, which, k, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]); if (fits(next, how)) return next; }
  return d;
}
/** The design, drawn in towards the plain board only as far as this symmetry needs. */
export function settle(d: Design, how: Symmetry): Design {
  for (let t = 1; t > 0; t -= 0.04) {
    const next = { ...d };
    for (const w of SIDES) { const flat = w === 'low' ? 0 : w === 'high' ? 1 : w === 'left' ? 0 : 1, k = w === 'low' || w === 'high' ? 1 : 0; next[w] = d[w].map((p): P2 => (k ? [p[0], flat + (p[1] - flat) * t] : [flat + (p[0] - flat) * t, p[1]])); }
    if (fits(next, how)) return next;
  }
  return { ...PLAIN };
}
/** The point itself if it is well inside the ring, or else a point that is: the roomiest nearby. */
export function inside(ring: readonly P2[], p: P2, room = 0.07): P2 {
  const clear = (q: P2) => (winding(ring, q) > 0 ? Math.min(...ring.map((a, k) => { const b = ring[(k + 1) % ring.length]!, dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]); })) : -1);
  if (clear(p) >= room) return p;
  let best = p, score = -Infinity;
  for (let x = -0.45; x <= 1.45; x += 0.05) for (let y = -0.45; y <= 1.45; y += 0.05) {
    const c = clear([x, y]); if (c < 0) continue;
    const s = Math.min(c, room) * 20 - Math.hypot(x - p[0], y - p[1]);
    if (s > score) { score = s; best = [x, y]; }
  }
  return best;
}
/** Any numbers from 0 to 1 make a design that fits: each point stays in the diamond round its own line, where no other line comes. */
export function chance(random: () => number, points = 3): Design {
  const line = (which: Side) => Array.from({ length: points }, (_, k): P2 => {
    const t = (k + 0.75 + random() * 0.5) / (points + 0.5), off = (random() * 2 - 1) * Math.min(t, 1 - t) * 0.92;
    return which === 'low' ? [t, off] : which === 'high' ? [t, 1 + off] : which === 'left' ? [off, t] : [1 + off, t];
  });
  return { low: line('low'), right: line('right'), high: line('high'), left: line('left'), figureEye: [0.6, 0.65], groundEye: [0.4, 0.65] };
}

/** Our own two: a jerboa with its tail in the air, and a hooded traveller with a pack, made of whatever the jerboa is not. */
export const JERBOA: Design = {
  low: [[0.05, -0.1], [0.36, -0.1], [0.37, -0.03], [0.24, 0.03], [0.3, 0.2], [0.49, 0.44], [0.66, 0.22], [0.71, 0.03], [0.64, -0.03], [0.66, -0.1], [0.96, -0.1]],
  right: [[0.9, 0.08], [0.82, 0.3], [0.93, 0.48], [1.13, 0.58], [1.15, 0.7], [1.04, 0.85]],
  high: [[0.1, 0.96], [0.15, 0.74], [0.34, 0.64], [0.53, 0.78], [0.47, 1.14], [0.55, 1.38], [0.66, 1.04], [0.74, 1.05], [0.81, 1.38], [0.87, 1.12]],
  left: [[-0.07, 0.12], [0, 0.34], [0.14, 0.48], [0.03, 0.66], [-0.05, 0.86]],
  figureEye: [0.9, 0.78], groundEye: [0.42, 1.1],
};
/** Both creatures the same shape: neither can be called the ground. */
export const TWINS: Design = (() => {
  const low: P2[] = [[0.16, -0.14], [0.28, -0.14], [0.3, 0.06], [0.44, 0.24], [0.58, 0.22], [0.68, 0.04], [0.7, -0.14], [0.92, -0.14]], left: P2[] = [[0, 0.25], [-0.06, 0.44], [0.1, 0.52], [0.26, 0.56], [0.31, 0.7], [0.2, 0.79]];
  return { low, left, high: low.map(([x, y]): P2 => [x, y + 1]), right: left.map(([x, y]): P2 => [x + 1, y]), figureEye: [1.14, 0.72], groundEye: [1.14, 0.72] };
})();
export const PLAIN: Design = {
  low: [[0.25, 0], [0.5, 0], [0.75, 0]], high: [[0.25, 1], [0.5, 1], [0.75, 1]], left: [[0, 0.25], [0, 0.5], [0, 0.75]], right: [[1, 0.25], [1, 0.5], [1, 0.75]],
  figureEye: [0.65, 0.7], groundEye: [0.35, 0.7],
};
