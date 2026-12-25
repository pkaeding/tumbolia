import * as THREE from 'three';
import type { P2 } from '../../core/tiling';
import { seeThrough } from '../../engine/ink';

/** A ring cut out of a slab. Its face is at z = 0 with a small chamfer, and its back at -thick. */
export function slab(ring: readonly P2[], size: number, thick: number, whole: boolean): THREE.BufferGeometry {
  const n = ring.length, pts = ring.map(([x, y]) => new THREE.Vector2(x * size, y * size)), pos: number[] = [];
  const inner = pts.map((p, k) => {
    const a = pts[(k + n - 1) % n]!, b = pts[(k + 1) % n]!, u = p.clone().sub(a).normalize(), v = b.clone().sub(p).normalize();
    const m = new THREE.Vector2(-u.y - v.y, u.x + v.x), l = m.length() || 1; m.divideScalar(l);
    return p.clone().addScaledVector(m, Math.min(0.075, 0.05 / Math.max(0.4, l / 2)));
  });
  const put = (p: THREE.Vector2, z: number) => pos.push(p.x, p.y, z);
  const faces = THREE.ShapeUtils.triangulateShape(pts, []);
  for (const f of faces) for (const k of f) put(inner[k!]!, 0);
  for (let k = 0; k < n; k++) {
    const q = (k + 1) % n, wall = (a: THREE.Vector2, b: THREE.Vector2, za: number, c: THREE.Vector2, d: THREE.Vector2, zc: number) => { put(a, za); put(c, zc); put(b, za); put(b, za); put(c, zc); put(d, zc); };
    wall(inner[k]!, inner[q]!, 0, pts[k]!, pts[q]!, -0.07);
    if (whole) wall(pts[k]!, pts[q]!, -0.07, pts[k]!, pts[q]!, -thick);
  }
  if (whole) for (const f of faces) for (const k of [f[0]!, f[2]!, f[1]!]) put(pts[k]!, -thick);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

/** Numbers set in type, one flat card each, in a single mesh. `put` moves card k to a frame. */
export function numbers(list: readonly number[], size: number) {
  const cols = 16, rows = Math.max(1, Math.ceil(list.length / cols)), W = 96, H = 48, c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H;
  const texture = new THREE.CanvasTexture(c); texture.anisotropy = 4;
  const draw = () => {
    const x = c.getContext('2d')!; x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = '700 40px "Courier Prime", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    list.forEach((n, k) => x.fillText(String(n), ((k % cols) + 0.5) * W, (Math.floor(k / cols) + 0.54) * H)); texture.needsUpdate = true;
  };
  draw(); void document.fonts.load('700 40px "Courier Prime"').then(draw);
  const corners = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const, uv: number[] = [], v = new THREE.Vector3();
  list.forEach((_, k) => { for (const [a, b] of corners) uv.push(((k % cols) + a) / cols, 1 - (Math.floor(k / cols) + 1 - b) / rows); });
  const g = new THREE.BufferGeometry(), pos = new THREE.Float32BufferAttribute(new Float32Array(list.length * 18), 3); g.setAttribute('position', pos); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const material = seeThrough(new THREE.MeshBasicMaterial({ map: texture }), 1), mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const put = (k: number, at: THREE.Matrix4) => { corners.forEach(([a, b], q) => { v.set((a - 0.5) * size, (b - 0.5) * size * 0.5, 0).applyMatrix4(at); pos.setXYZ(k * 6 + q, v.x, v.y, v.z); }); pos.needsUpdate = true; };
  return { mesh, material, put };
}
