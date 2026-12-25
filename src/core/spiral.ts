/** Stanislaw Ulam's spiral, 1963: 1 in the middle, 2 to its right, and round anticlockwise. */
export function spiralAt(x: number, y: number): number {
  const r = Math.max(Math.abs(x), Math.abs(y)), last = (2 * r + 1) ** 2; // the end of ring r is at (r, -r)
  if (y === -r) return last - (r - x);
  if (x === -r) return last - 2 * r - (y + r);
  if (y === r) return last - 4 * r - (x + r);
  return last - 6 * r - (r - y);
}
/** Which prime first strikes n out, or 0 if none ever does. 1 is neither made nor left: it says 1. */
export function struckBy(n: number): number {
  if (n < 2) return 1;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return 0;
}
