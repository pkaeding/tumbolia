/**
 * The way through the nest, as one number. `depth` = chamber + u, where u runs from 0 (just
 * inside a chamber's ball) through `home` (the good place to stand) to 1 (at the skin of the
 * next one). Scrolling moves depth. It has no end in either direction.
 *
 * A camera is a focus, a direction from it, and a distance. At u = 1 it stands on the seed's
 * skin looking at its centre; at u = 0 on the ball's skin looking at its centre. Those are
 * the same picture, so the crossing cannot be seen.
 */
export type P3 = readonly [number, number, number];
export interface View { focus: P3; yaw: number; pitch: number; dist: number }
export interface Rail { seed: P3; seedRadius: number; radius: number; home: View }

export const HOME = 0.45;
/** The camera stops this much outside a skin, as a share of the radius. */
export const SKIN = 1.012;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
export const wrap = (a: number, n: number) => ((a % n) + n) % n;
/** The nearest angle to `from` that points the same way as `a`. */
export const nearest = (a: number, from: number) => a + Math.round((from - a) / (2 * Math.PI)) * 2 * Math.PI;

export const split = (depth: number, n: number) => {
  const whole = Math.floor(depth);
  return { chamber: wrap(whole, n), u: depth - whole, lap: Math.floor(depth / n) };
};

/**
 * Where the camera is at u. `enter` is the direction we came in by, so that crossing never
 * turns the head: the parent leaves by its own home direction and the child takes it up.
 */
export function rail(r: Rail, u: number, enter: { yaw: number; pitch: number }): View {
  const h = r.home, at = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  if (u <= HOME) {
    const t = ease(clamp(u / HOME));
    return {
      focus: at([0, 0, 0], h.focus, t),
      yaw: mix(nearest(enter.yaw, h.yaw), h.yaw, t), pitch: mix(enter.pitch, h.pitch, t),
      dist: Math.exp(mix(Math.log(r.radius * SKIN), Math.log(h.dist), t)),
    };
  }
  const t = clamp((u - HOME) / (1 - HOME)), k = ease(clamp(t * 1.6));
  return {
    focus: at(h.focus, r.seed, k), yaw: h.yaw, pitch: h.pitch,
    dist: Math.exp(mix(Math.log(h.dist), Math.log(r.seedRadius * SKIN), ease(t))),
  };
}

export function eye(v: View): P3 {
  const c = Math.cos(v.pitch);
  return [v.focus[0] + v.dist * c * Math.sin(v.yaw), v.focus[1] + v.dist * Math.sin(v.pitch), v.focus[2] + v.dist * c * Math.cos(v.yaw)];
}

/** The view a direction and a point make: for chambers that need the eye in one exact place. */
export function viewFrom(from: P3, focus: P3): View {
  const d = [from[0] - focus[0], from[1] - focus[1], from[2] - focus[2]] as const, dist = Math.hypot(...d);
  return { focus, dist, yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / dist) };
}

/** The depth to travel to for a chamber's home, by the shorter way round. */
export function towards(depth: number, chamber: number, n: number): number {
  const base = Math.floor(depth / n) * n + chamber + HOME;
  return [base - n, base, base + n].reduce((a, b) => (Math.abs(b - depth) < Math.abs(a - depth) ? b : a));
}
