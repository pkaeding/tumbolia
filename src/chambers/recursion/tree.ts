import * as THREE from 'three';
import * as W from '../../core/wood';
import { numbers } from '../figure/shapes';

export const RATIO = 0.8, LEN = 2.75;
const UP = new THREE.Vector3(0, 1, 0);
const turned = (yaw: number, tilt: number) => new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(tilt));
/** One rule places every twig from the one below it. That is all the drawing there is, so a copy of the tree is drawn as a copy. */
const step = (turn: number, of: number) => {
  const tilt = of === 1 ? 0.1 : (turn - (of - 1) / 2) * -1.02, yaw = of === 1 ? 0.5 : 0.62;
  return turned(yaw, tilt).multiply(new THREE.Matrix4().makeTranslation(0, 1, 0)).multiply(new THREE.Matrix4().makeScale(RATIO, RATIO, RATIO));
};
/** The foot of the trunk to the first node. */
const ROOT = new THREE.Matrix4().makeScale(LEN, LEN, LEN).multiply(new THREE.Matrix4().makeTranslation(0, 1, 0)).multiply(new THREE.Matrix4().makeScale(RATIO, RATIO, RATIO));
export interface Node extends W.Twig { m: THREE.Matrix4; label: number; copy: boolean }
/** Every twig with its place. The y axis of `m` carries on along the branch, and one unit is the next twig's length. */
export function lay(a: readonly number[], root: number, levels: number, glass: boolean): Node[] {
  const twigs = W.grow(a, root, levels), at = new Map<number, Node>(), ends: [number, number][] = [];
  for (const t of twigs) { const e = ends[t.level]; if (e) e[1] = t.n; else ends[t.level] = [t.n, t.n]; }
  const kids = new Map<number, number>(); for (const t of twigs) if (t.level) kids.set(t.parent, t.of);
  return twigs.map((t) => {
    const m = t.level ? at.get(t.parent)!.m.clone().multiply(step(t.turn, t.of)) : ROOT.clone(), [lo, hi] = ends[t.level]!;
    const n: Node = { ...t, m, label: glass ? lo + hi - t.n : t.n, copy: (kids.get(t.n) ?? 0) > 1 }; at.set(t.n, n); return n;
  });
}
/** What carries the whole tree onto the branch at a node, part of the way: 0 leaves it alone, 1 is all the way in. */
export function into(m: THREE.Matrix4, t: number): THREE.Matrix4 {
  const x = m.clone().multiply(ROOT.clone().invert()), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); x.decompose(p, q, s);
  const k = s.x ** t, share = s.x > 0.999 ? t : (1 - k) / (1 - s.x);
  return new THREE.Matrix4().compose(p.multiplyScalar(share), new THREE.Quaternion().slerp(q, t), s.setScalar(k)).invert();
}

const segment = new THREE.CylinderGeometry(0.055, 0.078, 1, 7).translate(0, -0.5, 0);
const bead = new THREE.IcosahedronGeometry(0.15, 1);
const leaf = new THREE.ConeGeometry(0.2, 0.75, 4).translate(0, 0.3, 0);

/** A living tree: grows, is stepped into, and answers when touched. */
export class Tree {
  readonly group = new THREE.Group();
  readonly bough = new THREE.Group();
  nodes: Node[] = []; shown = 0;
  private grown = new Float32Array(0);
  private wood!: THREE.InstancedMesh; private beads!: THREE.InstancedMesh; private leaves!: THREE.InstancedMesh; private text: ReturnType<typeof numbers> | null = null; private named: Node[] = [];
  private lit = new Map<number, number>(); private held = new Set<number>(); private shone = true;
  constructor(inks: { wood: THREE.Material; bead: THREE.Material; leaf: THREE.Material }, private colours: { fork: THREE.Color; one: THREE.Color; leaves: THREE.Color[]; ink: string; hot: THREE.Color }, readonly glass: boolean, private levels: number) {
    this.group.add(this.bough); this.bough.matrixAutoUpdate = false; this.group.scale.x = glass ? -1 : 1;
    const make = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.InstancedMesh(g, m, 420); x.count = 0; x.frustumCulled = false; x.castShadow = true; x.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); this.bough.add(x); return x; };
    this.wood = make(segment, inks.wood); this.beads = make(bead, inks.bead); this.leaves = make(leaf, inks.leaf);
  }
  /** Plant the tree of `a` from `root`. Twigs above level `kept` have still to grow. */
  plant(a: readonly number[], root: number, levels: number, kept: number, text: (m: THREE.Mesh | null) => void) {
    this.levels = levels; this.nodes = lay(a, root, levels, this.glass).slice(0, 420); this.shown = this.nodes.length; this.lit.clear(); this.held.clear();
    this.grown = Float32Array.from(this.nodes, (n) => (n.level <= kept ? 1 : 0)); this.bough.matrix.identity();
    this.wood.count = this.beads.count = this.nodes.length; let l = 0;
    this.nodes.forEach((n) => { if (n.level === levels) l++; }); this.leaves.count = l;
    this.named = this.nodes.filter((n) => n.level <= 5);
    if (this.text) { this.text.mesh.geometry.dispose(); this.text.material.map?.dispose(); this.text.material.dispose(); }
    this.text = numbers(this.named.map((n) => n.label), 1); this.text.material.color.set(this.colours.ink); text(this.text.mesh); this.dress();
  }
  /** Light these numbers up, by their places in the real tree, until others are chosen. */
  light(...all: number[]) { this.shone = false; this.held = new Set(all); for (const n of all) this.lit.set(n, 1); }
  private dress() {
    let l = 0; const c = new THREE.Color();
    this.nodes.forEach((n, k) => { this.beads.setColorAt(k, c.copy(n.copy ? this.colours.fork : this.colours.one).lerp(this.colours.hot, this.lit.get(n.n) ?? 0)); if (n.level === this.levels) this.leaves.setColorAt(l++, this.colours.leaves[n.n % this.colours.leaves.length]!); });
    for (const m of [this.beads, this.leaves]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  private still = false;
  update(dt: number, t: number, calm: boolean, camera: THREE.Camera, slow = 1) {
    const M = new THREE.Matrix4(), S = new THREE.Matrix4(), place = new THREE.Matrix4(), at = new THREE.Vector3(), ahead = new THREE.Vector3(), size = new THREE.Vector3(), q = new THREE.Quaternion(); let l = 0, moving = false;
    this.nodes.forEach((n, k) => {
      const want = k < this.shown ? 1 : 0; let g = this.grown[k]!;
      if (g !== want) { moving = true; const ready = want === 0 || k === 0 || this.parentGrown(n) > 0.7; if (ready) g = calm ? want : want ? Math.min(1, g + dt * 3.2 * slow) : Math.max(0, g - dt * 5); this.grown[k] = g; }
      const e = g * g * (3 - 2 * g);
      // The segment hangs back from the node to the one below; `m` is already scaled for the next twig.
      M.copy(n.m).multiply(S.makeTranslation(0, -(1 - e) / RATIO, 0)); this.wood.setMatrixAt(k, place.copy(M).multiply(S.makeScale(1 / RATIO * (0.4 + 0.6 * e), Math.max(0.0001, e) / RATIO, 1 / RATIO * (0.4 + 0.6 * e))));
      const r = e * (n.level <= 5 ? 1.75 : 1); this.beads.setMatrixAt(k, place.copy(M).multiply(S.makeScale(r, r, r)));
      if (n.level === this.levels) { const w = calm ? 0 : Math.sin(t * 1.3 + k) * 0.12; this.leaves.setMatrixAt(l++, place.copy(M).multiply(S.makeRotationZ(w)).multiply(new THREE.Matrix4().makeScale(e * 1.5, e * 1.5, e * 1.5))); }
    });
    for (const m of [this.wood, this.beads, this.leaves]) m.instanceMatrix.needsUpdate = true;
    if ([...this.lit.keys()].some((n) => !this.held.has(n)) || (this.held.size && !this.shone)) { this.shone = true; for (const [n, v] of this.lit) { if (this.held.has(n)) continue; const w = v - dt * 0.35; if (w <= 0) this.lit.delete(n); else this.lit.set(n, w); } this.dress(); }
    this.still = !moving;
    // Numbers face whoever is reading.
    this.group.updateMatrixWorld(); const face = new THREE.Matrix4().extractRotation(camera.matrixWorld); q.setFromRotationMatrix(face);
    this.named.forEach((n, k) => {
      const e = this.grown[k]!; M.copy(this.bough.matrixWorld).multiply(n.m); at.setFromMatrixPosition(M); size.setFromMatrixScale(M); const s = Math.abs(size.y) * e;
      ahead.copy(camera.position).sub(at).normalize(); at.addScaledVector(ahead, 0.29 * s); this.text!.put(k, place.compose(at, q, size.setScalar(Math.max(0.0001, s * 0.62))));
    });
  }
  get settled() { return this.still; }
  private index = new Map<number, number>(); private from: Node[] | null = null;
  private parentGrown(n: Node) { if (this.from !== this.nodes) { this.from = this.nodes; this.index = new Map(this.nodes.map((x, k) => [x.n, k])); } return n.level ? this.grown[this.index.get(n.parent)!]! : 1; }
  /** The meshes to be touched, and which node was. */
  get touchables() { return [this.beads, this.wood]; }
}

/** Trees far off: every one real, all in two meshes. */
export function copse(plan: { a: readonly number[]; deep: number; levels: number; x: number; z: number; y: number; size: number; glass: boolean }[], wood: THREE.Material, leaves: THREE.Material, colours: THREE.Color[]) {
  const all = plan.map((p) => ({ p, nodes: lay(p.a, W.crown(p.deep), p.levels, p.glass) })), n = all.reduce((s, x) => s + x.nodes.length, 0), tips = all.reduce((s, x) => s + x.nodes.filter((t) => t.level === x.p.levels).length, 0);
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 1, 5).translate(0, -0.5, 0), wood, n), tops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42), leaves, tips); let i = 0, j = 0;
  const M = new THREE.Matrix4(), S = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const { p, nodes } of all) {
    const base = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(UP, p.x * 1.7), new THREE.Vector3(p.size, p.size, p.size));
    // A glass tree is turned over by swapping the way its twigs turn, not by the matrix, or its faces would be inside out.
    if (p.glass) base.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    for (const t of nodes) {
      M.copy(base).multiply(t.m); sticks.setMatrixAt(i++, new THREE.Matrix4().copy(M).multiply(S.makeScale(1.4 / RATIO, 1 / RATIO, 1.4 / RATIO)));
      if (t.level === p.levels) { tops.setColorAt(j, colours[(t.n + Math.round(p.x)) % colours.length < 0 ? 0 : Math.abs(t.n + Math.round(p.x)) % colours.length]!); tops.setMatrixAt(j++, M.multiply(S.makeScale(1.5, 1.9, 1.5))); }
    }
  }
  for (const m of [sticks, tops]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; } return [sticks, tops] as const;
}
