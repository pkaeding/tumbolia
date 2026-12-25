/**
 * A stair that truly climbs, and looks from one point as if it had closed on itself.
 *
 * Seen from an eye E, a point may slide along its own line of sight without the picture
 * changing. So after one lap the stair need only arrive somewhere on the line from E to where
 * it began. Its steps shrink evenly on the way, by `shrink` in all, so the step after the
 * last is an exact small copy of the first, and hides it perfectly.
 */
export type P = readonly [number, number, number];
export interface Stair { eye: P; shrink: number; rise: number; width: number; count: number; perSide: number; at(k: number): { p: P; scale: number; heading: number } }

/** Sides run +x, +z, -x, -z. The eye should stand over the +x +z corner, so that the join runs away from it. */
export function stair(eye: P, start: P, perSide: number, width: number, shrink: number): Stair {
  const count = perSide * 4, size = (k: number) => shrink ** (k / count);
  const sum = [0, 0, 0, 0];
  for (let k = 0; k < count; k++) sum[Math.floor(k / perSide)]! += size(k);
  const total = sum.reduce((a, b) => a + b, 0), gap = (i: 0 | 1 | 2) => (1 - shrink) * (eye[i] - start[i]);
  const rise = gap(1) / total;
  // Opposite sides are lengthened and shortened by the same amount to meet the line of sight.
  const lean = (a: number, b: number, want: number) => (want - width * (a - b)) / (a + b);
  const dx = lean(sum[0]!, sum[2]!, gap(0)), dz = lean(sum[1]!, sum[3]!, gap(2));
  const stride = [width + dx, width + dz, width - dx, width - dz];
  const spots: P[] = [start];
  for (let k = 0; k < count; k++) {
    const s = Math.floor(k / perSide), q = spots[k]!, w = size(k), a = stride[s]! * w;
    spots.push([q[0] + (s === 0 ? a : s === 2 ? -a : 0), q[1] + rise * w, q[2] + (s === 1 ? a : s === 3 ? -a : 0)]);
  }
  return {
    eye, shrink, rise, width, count, perSide,
    at(k) {
      const i = Math.min(count - 1, Math.max(0, Math.floor(k))), t = k - i, a = spots[i]!, b = spots[i + 1]!;
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], scale: size(k), heading: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][Math.floor(i / perSide)]! };
    },
  };
}
