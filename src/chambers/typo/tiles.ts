import * as THREE from 'three';
import type { Base } from '../../core/typogenetics';

export const BASES: readonly Base[] = ['A', 'C', 'G', 'T'];
/** The middle of a tile's body is at its origin. Its body is 1 high, and its top is cut to fit its partner. */
export const TALL = 1, THICK = 0.5, WIDE = 0.94;
/** From the middle of one tile to the middle of the partner standing on its head above it. */
export const GAP = 1.1;

const BITE = 0.3;
function outline(b: Base): THREE.Shape {
  const s = new THREE.Shape(), w = WIDE / 2, t = TALL / 2, r = BITE;
  s.moveTo(-w, -t); s.lineTo(w, -t); s.lineTo(w, t);
  if (b === 'A') { s.lineTo(r, t); s.lineTo(0, t + r); s.lineTo(-r, t); }
  else if (b === 'T') { s.lineTo(r, t); s.lineTo(0, t - r); s.lineTo(-r, t); }
  else if (b === 'C') { s.lineTo(r, t); s.absarc(0, t, r, 0, Math.PI, false); }
  else { s.lineTo(r, t); s.absarc(0, t, r, 0, Math.PI, true); }
  s.lineTo(-w, t); s.closePath(); return s;
}
/** Letters as solid shapes, in a box about 0.56 wide and 0.6 high about the origin. */
function letter(b: Base): THREE.Shape[] {
  const poly = (...p: [number, number][]) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  if (b === 'A') return [poly([-0.3, -0.3], [-0.17, -0.3], [-0.05, 0.05], [0.05, 0.05], [0.17, -0.3], [0.3, -0.3], [0.08, 0.3], [-0.08, 0.3]), poly([-0.13, -0.14], [0.13, -0.14], [0.1, -0.04], [-0.1, -0.04])];
  if (b === 'T') return [poly([-0.28, 0.3], [-0.28, 0.17], [-0.065, 0.17], [-0.065, -0.3], [0.065, -0.3], [0.065, 0.17], [0.28, 0.17], [0.28, 0.3])];
  const c = new THREE.Shape(), a = 0.78; c.absarc(0.02, 0, 0.31, a, Math.PI * 2 - a, false); c.absarc(0.02, 0, 0.18, Math.PI * 2 - a, a, true); c.closePath();
  return b === 'C' ? [c] : [c, poly([0.04, 0.03], [0.04, -0.07], [0.15, -0.07], [0.15, -0.24], [0.27, -0.24], [0.27, 0.03])];
}

/** The body of a tile, and the letter for both its faces. */
export function tile(b: Base, curve: number): { body: THREE.BufferGeometry; face: THREE.BufferGeometry } {
  const pos: number[] = [], add = (g: THREE.BufferGeometry) => { const p = g.toNonIndexed().getAttribute('position'); for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); };
  for (const s of letter(b)) { const face = new THREE.ShapeGeometry(s, curve).translate(0, -0.1, THICK / 2 + 0.02); add(face); add(face.clone().rotateY(Math.PI)); }
  const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return { body: new THREE.ExtrudeGeometry(outline(b), { depth: THICK, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -THICK / 2), face };
}

/** Four crowds of tiles, one for each base, filled afresh each frame. */
export class Tiles {
  readonly crowds: THREE.InstancedMesh[]; readonly keys: number[][] = [[], [], [], []];
  private faces: THREE.InstancedMesh[] = []; private n = [0, 0, 0, 0];
  constructor(to: THREE.Object3D, shapes: ReturnType<typeof tile>[], material: (b: Base) => THREE.Material, readonly most: number, shadow: boolean) {
    const dark = new THREE.MeshBasicMaterial({ color: '#0f2030' });
    this.crowds = shapes.map(({ body, face }, k) => {
      const m = new THREE.InstancedMesh(body, material(BASES[k]!), most), f = new THREE.InstancedMesh(face, dark, 1); f.instanceMatrix = m.instanceMatrix; f.count = 0; f.frustumCulled = false; to.add(f); this.faces.push(f);
      m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); to.add(m); return m; });
  }
  clear() { this.n = [0, 0, 0, 0]; }
  put(b: Base, m: THREE.Matrix4, shade: THREE.Color, key = 0) { const k = BASES.indexOf(b), i = this.n[k]!; if (i >= this.most) return; this.crowds[k]!.setMatrixAt(i, m); this.crowds[k]!.setColorAt(i, shade); this.keys[k]![i] = key; this.n[k] = i + 1; }
  done() { this.crowds.forEach((c, k) => { c.count = this.faces[k]!.count = this.n[k]!; c.instanceMatrix.needsUpdate = true; c.instanceColor!.needsUpdate = true; c.boundingSphere = null; }); }
}
