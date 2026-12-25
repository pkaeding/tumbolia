import * as THREE from 'three';
import { BAR, BARS, FORWARD, LENGTH } from '../../core/crab';
import { dye, type Side } from '../../core/ribbon';

/** The ribbon's shape: how far it is bent into a ring, and how much of the half twist is in it. */
export interface Shape { curl: number; twist: number }
export interface Frame { p: THREE.Vector3; t: THREE.Vector3; w: THREE.Vector3; n: THREE.Vector3; scale: number }
const R = 7.7, LONG = 2 * Math.PI * R, STATIONS = LENGTH * 2;
export const HALF = 2.45, LANE = 1.85;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => t * t * (3 - 2 * t);

/** The middle line. `s` runs from 0 to 1 along the strip; its middle faces the visitor. */
function spine(s: number, { curl }: Shape, out: THREE.Vector3) {
  const a = (s - 0.5) * 2 * Math.PI, k = mix(0.45, 1, soft(curl));
  if (curl < 1e-3) out.set((s - 0.5) * LONG, 0, 0);
  else out.set((Math.sin(a * curl) * R) / curl, 0, ((Math.cos(a * curl) - 1) * R) / curl + R * curl);
  out.multiplyScalar(k);
  out.z += (1 - soft(curl)) * 6; out.y = mix(5.4, -0.2, soft(curl)) + curl * (1.5 * Math.sin(a) + 0.9 * Math.cos(a) * -1);
  return out;
}
const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), out = new THREE.Vector3(), up = new THREE.Vector3();
export function frameAt(s: number, shape: Shape, f: Frame = { p: new THREE.Vector3(), t: new THREE.Vector3(), w: new THREE.Vector3(), n: new THREE.Vector3(), scale: 1 }): Frame {
  spine(s, shape, f.p); spine(s + 1e-3, shape, a); spine(s - 1e-3, shape, b);
  f.t.copy(a).sub(b).normalize(); out.copy(f.t).cross(UP).normalize(); up.copy(out).cross(f.t);
  // The half turn is all put in on the right, where it can be watched. The rest leans so that it can be read from above.
  const phi = Math.PI * shape.twist * soft(Math.min(1, Math.max(0, (s - 0.52) / 0.44))) - 0.4 * shape.curl * Math.cos((s - 0.5) * 2 * Math.PI), c = Math.cos(phi), d = Math.sin(phi);
  f.w.copy(up).multiplyScalar(c).addScaledVector(out, d); f.n.copy(out).multiplyScalar(c).addScaledVector(up, -d);
  f.scale = mix(0.45, 1, soft(shape.curl)); return f;
}

/** Where a note's middle stands across the ribbon: treble stave places, flats a little low, sharps a little high. */
const place = (name: string) => 'CDEFGAB'.indexOf(name[0]!) + 7 * Number(name.at(-1));
export const across = (name: string) => (place(name) - 31.5) * 0.18 + (name.includes('b') ? -0.05 : name.includes('#') ? 0.05 : 0);
const LINES = ['E4', 'G4', 'B4', 'D5', 'F5'].map(across);

/** Boxes that lie along the ribbon and bend with it. Each corner remembers its place along, across and above. */
export class Sweep {
  readonly geometry = new THREE.BufferGeometry();
  private at: number[] = []; private v: number[] = []; private h: number[] = []; private face: number[] = []; private col: number[] = []; private who: number[] = []; private index: number[] = [];
  /** 0 to 1 for each named piece: stands up and shines. */
  lift: Float32Array = new Float32Array(0);
  private glow!: THREE.BufferAttribute;
  private corner(at: number, v: number, h: number, n: readonly [number, number, number], c: THREE.Color, who: number) {
    this.at.push(at); this.v.push(v); this.h.push(h); this.face.push(...n); this.col.push(c.r, c.g, c.b); this.who.push(who);
  }
  private quad(p: readonly (readonly [number, number, number])[], n: readonly [number, number, number], c: readonly THREE.Color[], who: number) {
    const i = this.at.length; p.forEach((q, k) => this.corner(q[0], q[1], q[2], n, c[k % c.length]!, who)); this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** From station `s0` to `s1`, `v0` to `v1` across, `h0` to `h1` above the paper's middle. */
  box(s0: number, s1: number, v0: number, v1: number, h0: number, h1: number, colour: (at: number, face: number) => THREE.Color, who = -1, step = 1, wide = 1) {
    for (let s = s0; s < s1; s += step) {
      const e = Math.min(s1, s + step);
      for (let k = 0; k < wide; k++) {
        const x = mix(v0, v1, k / wide), y = mix(v0, v1, (k + 1) / wide);
        this.quad([[s, x, h1], [e, x, h1], [e, y, h1], [s, y, h1]], [0, 0, 1], [colour(s, 1), colour(e, 1), colour(e, 1), colour(s, 1)], who);
        this.quad([[e, x, h0], [s, x, h0], [s, y, h0], [e, y, h0]], [0, 0, -1], [colour(e, -1), colour(s, -1), colour(s, -1), colour(e, -1)], who);
      }
      this.quad([[s, v0, h0], [e, v0, h0], [e, v0, h1], [s, v0, h1]], [0, -1, 0], [colour(s, 0), colour(e, 0), colour(e, 0), colour(s, 0)], who);
      this.quad([[e, v1, h0], [s, v1, h0], [s, v1, h1], [e, v1, h1]], [0, 1, 0], [colour(e, 0), colour(s, 0), colour(s, 0), colour(e, 0)], who);
    }
    this.quad([[s1, v0, h0], [s1, v1, h0], [s1, v1, h1], [s1, v0, h1]], [1, 0, 0], [colour(s1, 0)], who);
    this.quad([[s0, v1, h0], [s0, v0, h0], [s0, v0, h1], [s0, v1, h1]], [-1, 0, 0], [colour(s0, 0)], who);
  }
  done(pieces = 0) {
    const n = this.at.length; this.lift = new Float32Array(pieces);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    this.glow = new THREE.BufferAttribute(new Float32Array(n), 1); this.geometry.setAttribute('aGlow', this.glow);
    this.geometry.setIndex(this.index); this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); return this;
  }
  shape(frames: readonly Frame[]) {
    const P = this.geometry.getAttribute('position').array as Float32Array, N = this.geometry.getAttribute('normal').array as Float32Array, G = this.glow.array as Float32Array;
    for (let i = 0; i < this.at.length; i++) {
      const at = this.at[i]!, f = frames[Math.floor(at)]!, along = (at % 1) * (LONG / STATIONS) * f.scale, j = i * 3, who = this.who[i]!, up = who < 0 ? 0 : this.lift[who]!, h0 = this.h[i]!, h = (h0 + (Math.abs(h0) > 0.12 ? Math.sign(h0) * up * 0.42 : 0)) * f.scale, v = this.v[i]! * f.scale;
      const nt = this.face[j]!, nv = this.face[j + 1]!, nn = this.face[j + 2]!; G[i] = up;
      P[j] = f.p.x + f.t.x * along + f.w.x * v + f.n.x * h; P[j + 1] = f.p.y + f.t.y * along + f.w.y * v + f.n.y * h; P[j + 2] = f.p.z + f.t.z * along + f.w.z * v + f.n.z * h;
      N[j] = f.t.x * nt + f.w.x * nv + f.n.x * nn; N[j + 1] = f.t.y * nt + f.w.y * nv + f.n.y * nn; N[j + 2] = f.t.z * nt + f.w.z * nv + f.n.z * nn;
    }
    for (const k of ['position', 'normal', 'aGlow']) (this.geometry.getAttribute(k) as THREE.BufferAttribute).needsUpdate = true;
  }
}

/** The paper, its stave and rim, and the notes on both sides. Notes on the back are pieces COUNT and up. */
export const COUNT = FORWARD.length;
export function strip(colours: { low: string; high: string; rim: string; note: string; stave: string }) {
  const low = new THREE.Color(colours.low), high = new THREE.Color(colours.high), rim = new THREE.Color(colours.rim), note = new THREE.Color(colours.note), stave = new THREE.Color(colours.stave);
  const middle = new THREE.Color('#75591f'), dyed = (s: number, face: number) => { const d = dye(face < 0 ? 'back' : 'front', s / 2) * 2; return d < 1 ? low.clone().lerp(middle, d) : middle.clone().lerp(high, d - 1); };
  const paper = new Sweep(), notes = new Sweep(), T = 0.06;
  paper.box(0, STATIONS, -HALF, HALF, -T, T, dyed, -1, 2, 6);
  for (const s of [-1, 1]) paper.box(0, STATIONS, s * HALF - 0.09, s * HALF + 0.09, -0.15, 0.15, () => rim, -1, 2);
  for (const side of [1, -1]) {
    const h: [number, number] = side > 0 ? [T, T + 0.03] : [-T - 0.03, -T];
    for (const v of LINES) paper.box(0, STATIONS, side * v - 0.022, side * v + 0.022, ...h, () => stave, -1, 4);
    for (let k = 0; k <= BARS; k++) { const end = k === 0 || k === BARS, s = Math.min(STATIONS - 1, k * BAR * 2), lo = Math.min(side * LINES[0]!, side * LINES[4]!), hi = Math.max(side * LINES[0]!, side * LINES[4]!); paper.box(s, s + (end ? 1 : 0.3), lo, hi, ...h, () => stave, -1, 1); }
    FORWARD.forEach((x, i) => {
      // On the back the ends change over and the stave is upside down: the paper has been given half a turn.
      const s = side > 0 ? x.at * 2 : (LENGTH - x.at - x.long) * 2, v = side * across(x.name);
      const from = s + (side > 0 ? 0 : 1), to = s + x.long * 2 - (side > 0 ? 1 : 0);
      notes.box(from, to, v - 0.12, v + 0.12, ...(side > 0 ? [T, T + 0.24] : [-T - 0.24, -T]) as [number, number], () => note, i + (side > 0 ? 0 : COUNT));
    });
  }
  paper.done(); notes.done(COUNT * 2);
  const frames = Array.from({ length: STATIONS + 1 }, () => frameAt(0, { curl: 1, twist: 1 }));
  return {
    paper, notes, frames,
    lay(shape: Shape) { frames.forEach((f, i) => frameAt(i / STATIONS, shape, f)); paper.shape(frames); notes.shape(frames); },
    /** Only the notes moved. */
    ring() { notes.shape(frames); },
  };
}
/** Which printed note is nearest to a point of the scene. */
export function nearestNote(p: THREE.Vector3, shape: Shape): { index: number; side: Side } {
  let best = Infinity, found = { index: 0, side: 'front' as Side }; const q = new THREE.Vector3(), f = frameAt(0, shape);
  for (const side of ['front', 'back'] as const) FORWARD.forEach((n, index) => {
    const sign = side === 'front' ? 1 : -1;
    for (let k = 0.25; k < n.long; k += 0.5) {
      const x = side === 'front' ? n.at + k : LENGTH - n.at - k; frameAt(x / LENGTH, shape, f);
      q.copy(f.p).addScaledVector(f.w, sign * across(n.name) * f.scale).addScaledVector(f.n, sign * 0.2 * f.scale);
      const d = q.distanceTo(p); if (d < best) { best = d; found = { index, side }; }
    }
  });
  return found;
}
