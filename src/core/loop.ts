/**
 * The endless nest of chambers.
 *
 * Every chamber lives in a ball of radius 1 about its own origin. Its `seed` says where the
 * next chamber's ball sits inside it: a turn, a shrink and a shift. Only the current
 * chamber's numbers are ever used, so the thousandth lap is as exact as the first.
 */
export type V3 = readonly [number, number, number];
/** A unit quaternion: x, y, z, w (the order three.js uses). */
export type Quat = readonly [number, number, number, number];
/** Maps a point p of the inner frame to scale * (turn p) + shift in the outer frame. */
export interface Similar { readonly scale: number; readonly turn: Quat; readonly shift: V3 }
/** A camera: where it is and which way it is turned, in some frame. */
export interface Pose { readonly at: V3; readonly turn: Quat }
/** Where the traveller is. `chamber` wraps round; `depth` counts crossings inward and does not. */
export interface Place { readonly chamber: number; readonly depth: number; readonly pose: Pose }

export const STILL: Quat = [0, 0, 0, 1];
export const SAME: Similar = { scale: 1, turn: STILL, shift: [0, 0, 0] };

export const length = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const mod = (a: number, n: number) => ((a % n) + n) % n;

export function normal(q: Quat): Quat {
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
/** The turn that does b first, then a. */
export function times(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}
export const back = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
export function turned(q: Quat, p: V3): V3 {
  const [x, y, z, w] = q;
  const tx = 2 * (y * p[2] - z * p[1]), ty = 2 * (z * p[0] - x * p[2]), tz = 2 * (x * p[1] - y * p[0]);
  return [
    p[0] + w * tx + y * tz - z * ty,
    p[1] + w * ty + z * tx - x * tz,
    p[2] + w * tz + x * ty - y * tx,
  ];
}
export function aboutAxis(axis: V3, angle: number): Quat {
  const s = Math.sin(angle / 2) / length(axis);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}
/** A fraction (or multiple) of a turn, the short way round. */
export function part(q: Quat, t: number): Quat {
  const [x, y, z, w] = q[3] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q;
  const s = Math.hypot(x, y, z);
  if (s < 1e-12) return STILL;
  const half = Math.atan2(s, w) * t, k = Math.sin(half) / s;
  return [x * k, y * k, z * k, Math.cos(half)];
}

/** Inner point to outer point. */
export function out(s: Similar, p: V3): V3 {
  const r = turned(s.turn, p);
  return [r[0] * s.scale + s.shift[0], r[1] * s.scale + s.shift[1], r[2] * s.scale + s.shift[2]];
}
/** Outer point to inner point. */
export function into(s: Similar, p: V3): V3 {
  const r = turned(back(s.turn), [p[0] - s.shift[0], p[1] - s.shift[1], p[2] - s.shift[2]]);
  return [r[0] / s.scale, r[1] / s.scale, r[2] / s.scale];
}
export function inverse(s: Similar): Similar {
  const turn = back(s.turn), r = turned(turn, s.shift);
  return { scale: 1 / s.scale, turn, shift: [-r[0] / s.scale, -r[1] / s.scale, -r[2] / s.scale] };
}
/** b first, then a. */
export const compose = (a: Similar, b: Similar): Similar =>
  ({ scale: a.scale * b.scale, turn: normal(times(a.turn, b.turn)), shift: out(a, b.shift) });

export const poseOut = (s: Similar, p: Pose): Pose => ({ at: out(s, p.at), turn: normal(times(s.turn, p.turn)) });
export const poseInto = (s: Similar, p: Pose): Pose => ({ at: into(s, p.at), turn: normal(times(back(s.turn), p.turn)) });

/** What is wrong with a seed, or null. The inner ball must lie wholly inside the outer one. */
export function faulty(s: Similar): string | null {
  if (!(s.scale > 0 && s.scale < 1)) return 'a seed must be smaller than its chamber';
  if (Math.abs(Math.hypot(...s.turn) - 1) > 1e-6) return 'a turn must be a unit quaternion';
  if (length(s.shift) + s.scale > 1) return 'a seed must lie inside its chamber';
  return null;
}

/** Cross inward this far inside the seed's ball, and outward this far beyond our own, so an idle camera never flickers. */
export const INWARD = 0.98;
export const OUTWARD = 1.02;

/** The same view, written in the frame of whichever chamber now holds the camera. `seeds[i]` sits in chamber i. */
export function settle(place: Place, seeds: readonly Similar[]): Place {
  const n = seeds.length;
  let { chamber, depth, pose } = place;
  for (let guard = 0; guard < 4 * n; guard++) {
    const inner = into(seeds[chamber]!, pose.at);
    if (length(inner) < INWARD) {
      pose = poseInto(seeds[chamber]!, pose); chamber = mod(chamber + 1, n); depth++;
    } else if (length(pose.at) > OUTWARD) {
      chamber = mod(chamber - 1, n); pose = poseOut(seeds[chamber]!, pose); depth--;
    } else break;
  }
  return { chamber, depth, pose };
}

/** Frames to draw about the current chamber: `inward` children and `outward` parents, each mapped to the current frame. */
export function frames(chamber: number, seeds: readonly Similar[], inward = 1, outward = 1): { chamber: number; level: number; to: Similar }[] {
  const n = seeds.length, found = [{ chamber, level: 0, to: SAME }];
  let to = SAME;
  for (let i = 0; i < inward; i++) {
    to = compose(to, seeds[mod(chamber + i, n)]!);
    found.push({ chamber: mod(chamber + i + 1, n), level: i + 1, to });
  }
  to = SAME;
  for (let i = 1; i <= outward; i++) {
    to = compose(to, inverse(seeds[mod(chamber - i, n)]!));
    found.unshift({ chamber: mod(chamber - i, n), level: -i, to });
  }
  return found;
}

/** The one point that a shrinking map leaves alone. */
export function eye(s: Similar): V3 {
  // Solve (I - scale * turn) c = shift by Cramer's rule.
  const ex = turned(s.turn, [1, 0, 0]), ey = turned(s.turn, [0, 1, 0]), ez = turned(s.turn, [0, 0, 1]);
  const a: V3 = [1 - s.scale * ex[0], -s.scale * ex[1], -s.scale * ex[2]];
  const b: V3 = [-s.scale * ey[0], 1 - s.scale * ey[1], -s.scale * ey[2]];
  const c: V3 = [-s.scale * ez[0], -s.scale * ez[1], 1 - s.scale * ez[2]];
  const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const d = dot(a, cross(b, c)), t = s.shift;
  return [dot(t, cross(b, c)) / d, dot(a, cross(t, c)) / d, dot(a, cross(b, t)) / d];
}

/**
 * A fraction of the journey through a seed, as a spiral about its eye. At t = 0 nothing has
 * moved; at t = 1 the camera sees from inside the seed exactly what it first saw from outside.
 */
export function spiral(s: Similar, t: number): Similar {
  const c = eye(s), scale = s.scale ** t, turn = part(s.turn, t), r = turned(turn, c);
  return { scale, turn, shift: [c[0] - scale * r[0], c[1] - scale * r[1], c[2] - scale * r[2]] };
}

/** How many times the whole loop has been gone round. Negative when going outward. */
export const laps = (depth: number, chambers: number) => Math.trunc(depth / chambers) + 0;
