/**
 * An ant colony that shows a sign no ant knows about.
 *
 * What an ant has: a place, a heading, a caste and a small fright timer. What it can sense: the
 * smell at three points a little way ahead, the smell underfoot, and how crowded the next bit of
 * sand is. That is all. It has no target, no map, no number, and no idea that there is a sign.
 *
 * What we do for it, and say so: the shape of a sign is soaked into the sand as a source of scent.
 * That scent spreads and fades by ordinary diffusion. Ants on strong scent lay a second scent of
 * their own, the trail, which other ants also follow.
 */
export const WIDE = 48, DEEP = 30, CELL = 0.25, NX = WIDE / CELL, NZ = DEEP / CELL;
export const STEP = 1 / 30;
export type Point = readonly [number, number];
type Stroke = readonly Point[];

// --- signs -----------------------------------------------------------------------------------
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 20): Stroke =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const; });
/** Letters as pen strokes in a box one wide and one high, y up. */
const LETTERS: Record<string, readonly Stroke[]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.34], [0.8, 0.34]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]], [[0.1, 1], [0.9, 1]], [[0.1, 0], [0.9, 0]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  R: [[[0, 0], [0, 1], [0.55, 1], ...arc(0.55, 0.75, 0.42, 0.25, 90, -90, 10), [0, 0.5]], [[0.5, 0.5], [1, 0]]],
  S: [[...arc(0.5, 0.75, 0.48, 0.25, 30, 270, 14), ...arc(0.5, 0.25, 0.48, 0.25, 90, -150, 14)]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.36], ...arc(0.5, 0.36, 0.5, 0.36, 180, 360, 14), [1, 1]]],
  W: [[[0, 1], [0.05, 0.16], [0.24, 0], [0.43, 0.14], [0.5, 0.66], [0.57, 0.14], [0.76, 0], [0.95, 0.16], [1, 1]]],
  Y: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]],
};
const TALL = 7.8, RING = 3.35;
/** Every word has an O in the middle, and the ant hill stands in it. */
function word(text: string): Stroke[] {
  const mid = text.indexOf('O'), few = text.length < 4, gap = few ? 2.4 : 1.95, out: Stroke[] = [arc(0, 0, RING, TALL / 2 - 0.1, 0, 360, 40)];
  for (const way of [-1, 1]) for (let i = mid + way, edge = RING + gap; text[i]; i += way) {
    const c = text[i]!, wide = few ? 4.8 : c === 'W' ? 4.8 : c === 'M' ? 4 : 'ELT'.includes(c) ? 2.3 : 2.9, left = way > 0 ? edge : -edge - wide;
    for (const s of LETTERS[c]!) out.push(s.map(([x, y]) => [left + x * wide, (y - 0.5) * TALL] as const));
    edge += wide + gap;
  }
  return out;
}
const EYE: Stroke[] = [
  arc(0, -4.6, 13.2, 10.4, 26, 154, 40), arc(0, 4.6, 13.2, 10.4, 206, 334, 40), arc(0, 0, RING, RING, 0, 360, 40),
  ...[-52, -34, -17, 0, 17, 34, 52].map((a): Stroke => { const t = ((90 - a) * Math.PI) / 180, x = 13.2 * Math.cos(t), y = -4.6 + 10.4 * Math.sin(t), l = 2; return [[x * 1.03, y + 0.8], [x * 1.03 + l * Math.sin((a * Math.PI) / 180) * 0.9, y + 0.8 + l * 0.8]]; }),
];
const FACE: Stroke[] = [arc(0, 0, 9.4, 7.6, 0, 360, 60), arc(-4.5, 2.6, 0.75, 0.9, 0, 360, 12), arc(4.5, 2.6, 0.75, 0.9, 0, 360, 12), arc(0, -0.4, 5.9, 4.7, 205, 335, 24)];

/** The signs, as strokes in units of sand, y away from the reader. */
export const SIGNS = { eye: EYE, WHOLE: word('WHOLE'), ATOMS: word('ATOMS'), YOU: word('YOU'), NOW: word('NOW'), face: FACE, IOU: word('IOU') } as const;
export type Sign = keyof typeof SIGNS;
export const SIGN_NAMES = Object.keys(SIGNS) as Sign[];
/** Half the width of a pen stroke. */
export const PEN = 0.38;
const near = (x: number, y: number, [ax, ay]: Point, [bx, by]: Point) => {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const cellX = (i: number) => (i + 0.5) * CELL - WIDE / 2, cellZ = (j: number) => (j + 0.5) * CELL - DEEP / 2;
const masks = new Map<Sign, Float32Array>();
/** Where a sign is soaked into the sand: 1 or 0 for each cell. z runs towards the reader. */
export function mask(sign: Sign): Float32Array {
  let m = masks.get(sign); if (m) return m;
  m = new Float32Array(NX * NZ);
  for (const s of SIGNS[sign]) for (let k = 1; k < s.length; k++) {
    const a = s[k - 1]!, b = s[k]!, c = (v: number, half: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor((v + half) / CELL)));
    for (let j = c(-Math.max(a[1], b[1]) - PEN, DEEP / 2, NZ); j <= c(-Math.min(a[1], b[1]) + PEN, DEEP / 2, NZ); j++)
      for (let i = c(Math.min(a[0], b[0]) - PEN, WIDE / 2, NX); i <= c(Math.max(a[0], b[0]) + PEN, WIDE / 2, NX); i++)
        if (near(cellX(i), -cellZ(j), a, b) <= PEN) m[j * NX + i] = 1;
  }
  masks.set(sign, m); return m;
}

// --- castes ----------------------------------------------------------------------------------
/** The castes differ only in numbers. `heed` is how much they care for smell, `lay` how much trail they leave. */
export const CASTES = [
  { name: 'worker', share: 0.84, size: 1, pace: 1.5, heed: 1, lay: 1, wander: 0.24 },
  { name: 'porter', share: 0.1, size: 1.1, pace: 1.15, heed: 0.8, lay: 0.6, wander: 0.3 },
  { name: 'scout', share: 0.05, size: 0.85, pace: 2.3, heed: 0.12, lay: 0, wander: 0.4 },
  { name: 'soldier', share: 0.01, size: 1.9, pace: 0.9, heed: 0.9, lay: 0.5, wander: 0.2 },
] as const;
/** Smell above this is all one to an ant. It keeps them spread along a stroke and not heaped in its middle. */
const ENOUGH = 0.66;
/** How much each ant in the way puts another one off, for a colony of this size. Bigger colonies put up with more. */
const ELBOW = 0.1, USUAL = 2000;
/** Seconds until an ant on strong scent stops noticing it, on average, and how long that lasts at most. */
const TIRE = 14, AWAY = 3;
/** The mouth of the hill. Ants climb the hill but go round its mouth. */
export const HILL = 1.3;

export interface Reading { sign: Sign | null; score: number; next: number }

export class Colony {
  readonly x: Float32Array; readonly z: Float32Array; readonly heading: Float32Array; readonly caste: Uint8Array;
  readonly fright: Float32Array; readonly bored: Float32Array; readonly alive: Uint8Array; readonly pace: Float32Array;
  signal = new Float32Array(NX * NZ); readonly trail = new Float32Array(NX * NZ);
  private spare = new Float32Array(NX * NZ); private crowd = new Uint8Array((NX * NZ) / 4);
  private elbow: number; private shuffle: Uint32Array | null = null;
  private state: number; private source: Float32Array;
  sign: Sign; steps = 0;

  /** `settled` starts them where they would have wandered to. Without it they start anywhere. */
  constructor(readonly count: number, seed = 1, sign: Sign = 'eye', settled = false) {
    this.state = seed >>> 0 || 1; this.elbow = ELBOW * Math.min(1, USUAL / count); this.sign = sign; this.source = mask(sign);
    this.x = new Float32Array(count); this.z = new Float32Array(count); this.heading = new Float32Array(count); this.pace = new Float32Array(count);
    this.caste = new Uint8Array(count); this.fright = new Float32Array(count); this.bored = new Float32Array(count); this.alive = new Uint8Array(count).fill(1);
    if (settled) for (let k = 0; k < 240; k++) this.spread();
    for (let i = 0; i < count; i++) {
      let r = this.random(); this.caste[i] = Math.max(0, CASTES.findIndex((c) => (r -= c.share) < 0));
      this.heading[i] = this.random() * Math.PI * 2;
      for (let tries = 0; tries < 60; tries++) {
        this.x[i] = (this.random() - 0.5) * (WIDE - 1); this.z[i] = (this.random() - 0.5) * (DEEP - 1);
        if (Math.hypot(this.x[i]!, this.z[i]!) < HILL) continue;
        if (!settled || this.caste[i] === 2 || this.signal[this.cell(this.x[i]!, this.z[i]!)]! > ENOUGH * 0.8) break;
      }
    }
    if (settled) for (let k = 0; k < 45; k++) this.step();
  }
  /** mulberry32 */
  private random() { let t = (this.state = (this.state + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  cell(x: number, z: number) {
    const i = Math.min(NX - 1, Math.max(0, Math.floor((x + WIDE / 2) / CELL))), j = Math.min(NZ - 1, Math.max(0, Math.floor((z + DEEP / 2) / CELL)));
    return j * NX + i;
  }
  /** Crowding is felt over a wider patch, two cells by two. */
  private block(x: number, z: number) { return Math.min(NZ / 2 - 1, Math.max(0, Math.floor((z + DEEP / 2) / CELL / 2))) * NX / 2 + Math.min(NX / 2 - 1, Math.max(0, Math.floor((x + WIDE / 2) / CELL / 2))); }
  get living() { let n = 0; for (const a of this.alive) n += a; return n; }

  /** What an ant smells at a point. */
  private smell(x: number, z: number) {
    let c = this.cell(x, z); if (this.shuffle) c = this.shuffle[c]!;
    const good = Math.min(ENOUGH, this.signal[c]!) + 0.2 * Math.min(ENOUGH, this.trail[c]!);
    return good / (1 + this.elbow * this.crowd[this.block(x, z)]!);
  }
  /** The scent soaks out of the sign and spreads; both scents fade. */
  private spread() {
    const a = this.signal, b = this.spare, src = this.source;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i, l = i ? a[c - 1]! : a[c]!, r = i < NX - 1 ? a[c + 1]! : a[c]!, u = j ? a[c - NX]! : a[c]!, d = j < NZ - 1 ? a[c + NX]! : a[c]!;
      b[c] = (a[c]! + 0.22 * (l + r + u + d - 4 * a[c]!)) * 0.975 + src[c]! * 0.3 * (1 - Math.min(1, a[c]!));
    }
    this.signal = b; this.spare = a;
    for (let c = 0; c < b.length; c++) this.trail[c]! *= 0.985;
  }

  /** One thirtieth of a second for everybody. */
  step() {
    this.steps++; this.spread(); this.crowd.fill(0);
    for (let i = 0; i < this.count; i++) if (this.alive[i]) { const c = this.block(this.x[i]!, this.z[i]!); if (this.crowd[c]! < 255) this.crowd[c]!++; }
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      const k = CASTES[this.caste[i]!]!, x = this.x[i]!, z = this.z[i]!; let h = this.heading[i]!;
      const scared = this.fright[i]! > 0;
      const here = this.smell(x, z);
      if (scared) { this.fright[i]! -= STEP; h += (this.random() - 0.5) * 0.7; }
      else {
        // Three sniffs, compared as shares of one another, so a faint scent steers as well as a strong one.
        // An ant that has smelt a lot for a long time stops noticing, walks off, and recovers.
        const b = this.bored[i]!;
        this.bored[i] = b > 0 ? b - STEP : here > ENOUGH * 0.5 && this.random() < STEP / TIRE ? 0.5 + this.random() * AWAY : 0;
        const at = (turn: number) => this.smell(x + Math.cos(h + turn) * 0.75, z + Math.sin(h + turn) * 0.75);
        const l = at(-0.65), f = at(0), r = at(0.65), most = Math.max(l, f, r, 1e-9);
        if (most > 1e-7 && b <= 0) {
          if (here > most * 1.12 && this.random() < k.heed) h += (this.random() < 0.5 ? -1 : 1) * (0.9 + this.random());
          else if (f < most * 0.995) h += (l > r ? -1 : 1) * Math.min(1, ((most - f) / most) * 6 + 0.12) * 0.42 * k.heed;
        }
        h += (this.random() - 0.5) * 2 * k.wander;
      }
      // Ants on strong scent dawdle, and ants with nothing to smell hurry on.
      const v = k.pace * (scared ? 2.6 : here > ENOUGH * 0.9 ? 0.62 : 1.25);
      let nx = x + Math.cos(h) * v * STEP, nz = z + Math.sin(h) * v * STEP;
      const off = Math.hypot(nx, nz);
      if (off < HILL) { nx *= HILL / off; nz *= HILL / off; h += (this.angle(Math.atan2(nz, nx) + (Math.cos(h) * -nz + Math.sin(h) * nx > 0 ? 1.4 : -1.4) - h)) * 0.4; }
      if (Math.abs(nx) > WIDE / 2 - 0.4 || Math.abs(nz) > DEEP / 2 - 0.4) { nx = Math.min(WIDE / 2 - 0.4, Math.max(0.4 - WIDE / 2, nx)); nz = Math.min(DEEP / 2 - 0.4, Math.max(0.4 - DEEP / 2, nz)); h = Math.atan2(-nz, -nx) + (this.random() - 0.5); }
      this.pace[i] = v; this.x[i] = nx; this.z[i] = nz; this.heading[i] = h;
      if (!scared && here > ENOUGH * 0.8) this.trail[this.cell(nx, nz)] = Math.min(1, this.trail[this.cell(nx, nz)]! + 0.05 * k.lay);
    }
  }
  private angle(a: number) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  run(steps: number) { for (let k = 0; k < steps; k++) this.step(); return this; }

  // --- what a visitor may do -----------------------------------------------------------------
  ask(sign: Sign) { this.sign = sign; this.source = mask(sign); }
  /** Frightens every ant within `r` and wipes the scents there. Returns how many ran. */
  scatter(x: number, z: number, r: number) {
    let n = 0;
    for (let i = 0; i < this.count; i++) if (this.alive[i] && Math.hypot(this.x[i]! - x, this.z[i]! - z) < r) { n++; this.fright[i] = 0.8 + this.random() * 1.2; this.heading[i] = Math.atan2(this.z[i]! - z, this.x[i]! - x) + (this.random() - 0.5); }
    for (let c = 0; c < this.trail.length; c++) if (Math.hypot(cellX(c % NX) - x, cellZ(Math.floor(c / NX)) - z) < r) this.trail[c] = this.signal[c] = 0;
    return n;
  }
  /** Rain over everything: all scent gone, all ants running. */
  rain() { this.signal.fill(0); this.trail.fill(0); for (let i = 0; i < this.count; i++) { this.fright[i] = 1.5 + this.random() * 2; this.heading[i] = this.random() * Math.PI * 2; } }
  /** Takes away this many ants, chosen without looking. */
  remove(n: number) { let left = Math.min(n, this.living); while (left > 0) { const i = Math.floor(this.random() * this.count); if (this.alive[i]) { this.alive[i] = 0; left--; } } }
  /** The missing ants come up out of the hill. */
  restore() { for (let i = 0; i < this.count; i++) if (!this.alive[i]) { const a = this.random() * Math.PI * 2; this.alive[i] = 1; this.x[i] = Math.cos(a) * HILL; this.z[i] = Math.sin(a) * HILL; this.heading[i] = a; this.fright[i] = this.random() * 2.5; } }
  /** Every ant keeps its nose, but patches of sand trade smells, so near no longer means near. */
  scramble(on: boolean) {
    if (!on) { this.shuffle = null; return; }
    const B = 6, bx = NX / B, bz = NZ / B, order = Array.from({ length: bx * bz }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
    this.shuffle = Uint32Array.from({ length: NX * NZ }, (_, c) => { const i = c % NX, j = Math.floor(c / NX), to = order[Math.floor(j / B) * bx + Math.floor(i / B)]!; return (Math.floor(to / bx) * B + (j % B)) * NX + (to % bx) * B + (i % B); });
  }
  get scrambled() { return this.shuffle !== null; }

  // --- what somebody far away sees -------------------------------------------------------------
  /** How thick the ants are, blurred as distance blurs. */
  density(passes = 2): Float32Array {
    const d = new Float32Array(NX * NZ);
    for (let i = 0; i < this.count; i++) if (this.alive[i]) d[this.cell(this.x[i]!, this.z[i]!)]!++;
    return blur(d, passes);
  }
  /** How alike the crowd and a sign are: 1 is a perfect likeness, 0 is none (correlation). */
  likeness(sign: Sign, d = this.density()) { return correlate(d, soft(sign)); }
  /** A reader who knows the signs, sees only where the ants are, and will not guess at a blur. */
  read(): Reading {
    const d = this.density(), all = SIGN_NAMES.map((s) => [s, this.likeness(s, d)] as const).sort((a, b) => b[1] - a[1]);
    const [best, second] = all as [readonly [Sign, number], readonly [Sign, number]];
    return { sign: best[1] > 0.55 && best[1] - second[1] > 0.07 ? best[0] : null, score: best[1], next: second[1] };
  }
  /** The separate shapes in the crowd, found from the ants alone. For each ant, which shape it is in, or 0. */
  shapes(): { of: Uint8Array; count: number } {
    const d = this.density(1), label = new Uint8Array(NX * NZ), sizes: number[] = [0]; let count = 0, felt = 0;
    for (let i = 0; i < this.count; i++) if (this.alive[i]) felt += d[this.cell(this.x[i]!, this.z[i]!)]!;
    const thick = (felt / Math.max(1, this.living)) * 0.68;
    for (let c = 0; c < d.length; c++) {
      if (label[c] || d[c]! < thick || count > 200) continue;
      const todo = [c]; label[c] = ++count; let size = 0;
      while (todo.length) { const p = todo.pop()!, i = p % NX; size++; for (const q of [i ? p - 1 : -1, i < NX - 1 ? p + 1 : -1, p - NX, p + NX]) if (q >= 0 && q < d.length && !label[q] && d[q]! >= thick) { label[q] = count; todo.push(q); } }
      sizes.push(size);
    }
    // Only big shapes count, and they are numbered from left to right as met.
    const big = new Map<number, number>(); sizes.forEach((s, i) => { if (i && s > 50) big.set(i, big.size + 1); });
    return { of: Uint8Array.from({ length: this.count }, (_, i) => (this.alive[i] ? (big.get(label[this.cell(this.x[i]!, this.z[i]!)]!) ?? 0) : 0)), count: big.size };
  }
}
const softs = new Map<Sign, Float32Array>();
const soft = (s: Sign) => { let m = softs.get(s); if (!m) softs.set(s, (m = blur(mask(s)))); return m; };
/** A small box, passed over twice or once. Twice is close to a bell curve. */
function blur(a: Float32Array, passes = 2): Float32Array {
  let from = Float32Array.from(a), to = new Float32Array(a.length);
  for (let pass = 0; pass < passes; pass++) for (const s of [1, NX]) {
    const n = s === 1 ? NX : NZ;
    for (let c = 0; c < a.length; c++) { const i = s === 1 ? c % NX : Math.floor(c / NX); let sum = 0; for (let k = -2; k <= 2; k++) if (i + k >= 0 && i + k < n) sum += from[c + k * s]!; to[c] = sum / 5; }
    [from, to] = [to, from];
  }
  return from;
}
function correlate(a: Float32Array, b: Float32Array) {
  let ma = 0, mb = 0; for (let i = 0; i < a.length; i++) { ma += a[i]!; mb += b[i]!; } ma /= a.length; mb /= a.length;
  let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { const x = a[i]! - ma, y = b[i]! - mb; ab += x * y; aa += x * x; bb += y * y; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}
