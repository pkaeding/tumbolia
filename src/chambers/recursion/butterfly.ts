import * as THREE from 'three';
import * as B from '../../core/spectrum';
import { flat } from '../../engine/ink';

/** The wings are cut from real gaps in a real spectrum. It is worked out a few lines a frame, so nothing stalls. */
export class Butterfly {
  readonly group = new THREE.Group();
  readonly halves = [new THREE.Group(), new THREE.Group()] as const;
  window = B.WHOLE; rows = 0; bands = 0; longest = 0;
  private meshes: THREE.Mesh[]; private list: { r: B.Row; k: number }[] = []; private todo: B.Flux[] = []; private at = 0; private order: number[] = [];
  private spread = 0; private goal = 1; private after: (() => void) | null = null;
  private wide = 4;
  readonly proxy: THREE.Mesh[];
  constructor(readonly width: number, readonly height: number, private lines: number, private hues: { up: THREE.Color[]; down: THREE.Color[]; bone: THREE.Color }) {
    const m = flat('#ffffff') as THREE.MeshBasicMaterial; m.vertexColors = true; m.fog = false;
    this.meshes = this.halves.map((h) => { const x = new THREE.Mesh(new THREE.BufferGeometry(), m); x.frustumCulled = false; h.add(x); this.group.add(h); return x; });
    this.proxy = this.halves.map((h, s) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(width / 2, height).translate((s ? 1 : -1) * width / 4, 0, 0), flat('#000')); p.visible = false; h.add(p); return p; });
    // Touch the plain card behind each wing, not its thousands of pieces.
    this.meshes.forEach((x, s) => { x.raycast = (ray, hits) => { const own: THREE.Intersection[] = []; this.proxy[s]!.raycast(ray, own); for (const h of own) { h.object = x; hits.push(h); } }; });
    this.open(B.WHOLE);
  }
  get touchables() { return this.meshes; }
  /** The butterfly to go into at x across this one. */
  within(x: number) { return B.innerDrawable(this.window, x, this.lines); }
  get done() { return this.at >= this.todo.length; }
  private open(w: B.Window) {
    this.window = w; this.todo = B.lines(w, this.lines); this.list = []; this.at = 0; this.bands = this.longest = 0; this.goal = 1;
    // From the middle outwards, so the body comes first and the wings spread from it.
    this.order = this.todo.map((_, k) => k).sort((a, b) => Math.abs(a - this.lines / 2) - Math.abs(b - this.lines / 2)); this.dirty = true;
  }
  /** Fold the wings, become another butterfly, and open them again. */
  become(w: B.Window, now: boolean) { this.goal = 0; this.after = () => this.open(w); if (now) { this.spread = 0; } }
  private dirty = false; private built = -1;
  update(dt: number, t: number, calm: boolean, budget = 5) {
    if (this.after && this.spread < 0.02) { const f = this.after; this.after = null; f(); }
    if (!this.done && !this.after) {
      const end = performance.now() + budget;
      do { const k = this.order[this.at++]!, [p, q] = this.todo[k]!; if (B.work(this.window, p, q) < B.TOO_MUCH) { const r = B.row(this.window, p, q); this.list.push({ r, k }); this.bands += r.edges.length / 2; this.longest = Math.max(this.longest, q); } } while (!this.done && performance.now() < end);
      this.dirty = true;
    }
    if (this.dirty && (this.done || this.list.length > this.built * 1.25 + 12 || this.list.length < this.built)) { this.draw(); this.dirty = false; this.built = this.done ? -1 : this.list.length; }
    const go = this.goal - this.spread; this.spread = calm ? this.goal : this.spread + Math.sign(go) * Math.min(Math.abs(go), dt * (this.goal ? 0.7 : 1.5));
    const e = this.spread * this.spread * (3 - 2 * this.spread), beat = calm ? 0.16 : 0.16 + 0.12 * Math.sin(t * 0.55);
    this.halves[0].rotation.y = beat * e + (1 - e) * 1.5; this.halves[1].rotation.y = -this.halves[0].rotation.y;
  }
  private draw() {
    const pos: number[][] = [[], []], col: number[][] = [[], []], H = this.height / this.lines, { up, down, bone } = this.hues;
    this.wide = Math.max(...this.list.map(({ r }) => Math.max(-r.edges[0]!, r.edges[r.edges.length - 1]!))); const sx = this.width / 2 / this.wide, thin = 0.03, hair = 0.05 / sx, tint = new THREE.Color();
    let tall = 1; const quad = (a: number, b: number, k: number, c: THREE.Color) => {
      const y0 = (k - this.lines / 2) * H, y1 = y0 + H * (tall + 0.15);
      for (const s of [0, 1] as const) {
        const u = s ? Math.max(0, a) : a, v = s ? b : Math.min(0, b); if (v - u <= 0) continue;
        const x0 = u * sx, x1 = v * sx;
        pos[s]!.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0); for (let i = 0; i < 6; i++) col[s]!.push(c.r, c.g, c.b);
      }
    };
    // A line too long to work out is covered by the one below it.
    const have = new Set(this.list.map((x) => x.k)), missing = (k: number) => this.done && k < this.lines && !have.has(k);
    for (const { r, k } of this.list) {
      tall = 1; while (missing(k + tall)) tall++;
      // Bands are pale. Gaps too narrow to see are left in with the bands beside them.
      let from = r.edges[0]!;
      r.wings.forEach((w, i) => {
        const a = r.edges[2 * i + 1]!, b = r.edges[2 * i + 2]!; if ((b - a) * sx < thin) return; const set = w > 0 ? up : down;
        quad(from, Math.max(a, from + hair), k, bone); const far = Math.min(0.72, Math.max(0, Math.abs(w) - 2) * 0.055); quad(a, b, k, far ? tint.copy(set[(Math.abs(w) - 1) % set.length]!).lerp(bone, far) : set[Math.abs(w) - 1]!); from = b;
      });
      quad(from, Math.max(r.edges[r.edges.length - 1]!, from + hair), k, bone);
    }
    this.meshes.forEach((m, s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos[s]!, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col[s]!, 3)); m.geometry.dispose(); m.geometry = g; });
    this.rows = this.list.length;
  }
  /** How far up the picture a touch was, 0 to 1. */
  height01(p: THREE.Vector3) { return Math.min(1, Math.max(0, this.group.worldToLocal(p.clone()).y / this.height + 0.5)); }
}
