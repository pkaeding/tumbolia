import { DEEP, HILL, WIDE } from '../../core/colony';
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The lie of the land: a hill with a mouth, a quiet plain round it, and great dunes beyond. */
export function height(x: number, z: number): number {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  const cone = r < HILL ? 1.9 - 1.6 * smooth(HILL, 0.2, r) : 1.9 * (1 - smooth(HILL * 0.75, 3.5, r)) ** 1.2 + 0.16 * smooth(3.4, 1.6, r) * Math.sin(a * 7 + r * 2.2);
  const quiet = 0.2 * Math.sin(x * 0.42 + Math.sin(z * 0.35) * 1.4) * smooth(3, 7, r) + 0.12 * Math.sin(z * 0.8 + x * 0.21) * smooth(3, 7, r);
  const out = smooth(0.95, 1.9, Math.hypot(x / 17, z / 10.5));
  // Long crescents: a slow windward slope, then a sharp fall.
  const w = z * 0.105 + 0.55 * Math.sin(x * 0.085 + 0.6) + 0.18 * Math.sin(x * 0.21 + z * 0.06) + 0.35, f = w - Math.floor(w), peak = f < 0.7 ? f / 0.7 : (1 - f) / 0.3, ridge = Math.max(0, 1.06 - Math.hypot(1 - peak, 0.13));
  return cone + quiet + out * (ridge ** 1.3 * 6.6 - 0.8);
}

const FINE = 0.25, W = WIDE / FINE + 1, D = DEEP / FINE + 1;
let grid: Float32Array | undefined;
/** The same, looked up: ants ask thousands of times a frame. Only inside the ants' sand. */
export function footing(x: number, z: number): number {
  grid ??= Float32Array.from({ length: W * D }, (_, c) => height((c % W) * FINE - WIDE / 2, Math.floor(c / W) * FINE - DEEP / 2));
  const u = Math.min(W - 1.001, Math.max(0, (x + WIDE / 2) / FINE)), v = Math.min(D - 1.001, Math.max(0, (z + DEEP / 2) / FINE)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, c = j * W + i;
  return (grid[c]! * (1 - a) + grid[c + 1]! * a) * (1 - b) + (grid[c + W]! * (1 - a) + grid[c + W + 1]! * a) * b;
}
