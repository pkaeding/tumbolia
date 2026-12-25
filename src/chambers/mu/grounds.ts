import * as THREE from 'three';
import { flat } from '../../engine/ink';
import type { Kit } from '../../engine/kit';

export const FLOOR = -7.2, WALL = 23.5;
/** The middle of each bed, as an angle from the front: the bare one, rose and gold. */
export const BARE = 1.12, THIRD = (2 * Math.PI) / 3;
export const PLINTH: [number, number, number] = [8.9 * Math.sin(BARE), FLOOR, 8.9 * Math.cos(BARE)];
const V = THREE.Vector3;
/** Turns the lathe's own angle into ours, where 0 looks to the front. */
const arc = (points: [number, number][], from: number, width: number) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), Math.max(6, Math.round(width * 22)), from, width);

export function grounds(kit: Kit) {
  const { plate, scene } = kit, ink = new THREE.Color(plate.ink), paper = new THREE.Color(plate.paper), shade = (t: number) => paper.clone().lerp(ink, t);
  const stone = kit.ink({ density: 5, color: '#f4f6e6' }), box = kit.ink({ color: shade(0.3), density: 7 }), wall = kit.ink({ density: 3.4, color: shade(0.04), round: true });
  const at = (a: number, r: number, y = FLOOR) => new V(Math.sin(a) * r, y, Math.cos(a) * r);

  const lawn = kit.mesh(new THREE.CircleGeometry(WALL, 90), kit.ink({ color: shade(0.05), density: 2.2 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = FLOOR - 0.03; lawn.castShadow = false;
  const outer = kit.mesh(new THREE.RingGeometry(WALL, 39, 90, 1), kit.ink({ color: shade(0.12), density: 2.2 })); outer.rotation.x = -Math.PI / 2; outer.position.y = FLOOR - 0.05; outer.castShadow = false;

  // Three beds of the same shape. Two are planted.
  const half = THIRD / 2 - 0.13, inner = 4.6, edge = 20.2;
  const hedge = (r: number, from: number, width: number, w = 0.8, h = 1) => kit.mesh(arc([[r - w / 2, 0], [r - w / 2, h * 0.86], [r - w * 0.36, h], [r + w * 0.36, h], [r + w / 2, h * 0.86], [r + w / 2, 0]].reverse() as [number, number][], from, width), box).position.setY(FLOOR);
  const spot = new THREE.Object3D(), many = Math.round(1500 * kit.quality.amount);
  const petal = new THREE.ConeGeometry(0.3, 0.52, 5, 1, true); petal.rotateX(Math.PI); petal.translate(0, 0.95, 0);
  const stalk = new THREE.ConeGeometry(0.2, 0.8, 4); stalk.translate(0, 0.4, 0);
  for (let b = 0; b < 3; b++) {
    const mid = BARE + b * THIRD, from = mid - half;
    // A low stone kerb all round.
    for (const r of [inner, edge]) kit.mesh(arc([[r + 0.22, 0], [r + 0.22, 0.34], [r - 0.22, 0.34], [r - 0.22, 0]], from, half * 2), stone).position.y = FLOOR;
    for (const a of [from, from + half * 2]) { const k = kit.mesh(new THREE.BoxGeometry(0.44, 0.34, edge - inner), stone); k.position.copy(at(a, (edge + inner) / 2, FLOOR + 0.17)); k.rotation.y = a; }
    if (b === 0) continue;
    hedge(8.6, from + 0.05, half * 2 - 0.1); hedge(12.6, from + 0.035, half * 2 - 0.07); hedge(16.6, from + 0.03, half * 2 - 0.06);
    const flowers = new THREE.InstancedMesh(petal, kit.ink({ color: b === 1 ? plate.accent : plate.second, density: 9, side: THREE.DoubleSide, glow: 0.15 }), many), stalks = new THREE.InstancedMesh(stalk, box, many);
    for (let i = 0; i < many; i++) {
      const bandAt = [5.3, 8, 9.2, 12, 13.2, 16, 17.2, 19.7], w = [0, 1, 2, 2, 3, 3, 3][i % 7]!, lo = bandAt[w * 2]!, hi = bandAt[w * 2 + 1]!, u = (i * 0.754877) % 1, v = (i * 0.56984) % 1;
      spot.position.copy(at(from + 0.05 + u * (half * 2 - 0.1), lo + v * (hi - lo))); spot.rotation.set(Math.sin(i * 3.1) * 0.2, i * 1.3, Math.cos(i * 5.3) * 0.2); spot.scale.setScalar(0.75 + 0.5 * ((i * 0.31) % 1)); spot.updateMatrix(); flowers.setMatrixAt(i, spot.matrix); stalks.setMatrixAt(i, spot.matrix);
    }
    flowers.castShadow = true; scene.add(flowers, stalks);
  }
  // Clipped trees at the corners of the planted beds.
  const ball = new THREE.SphereGeometry(1, 18, 12), cone = new THREE.ConeGeometry(1, 3.4, 16);
  for (let b = 1; b < 3; b++) for (const e of [-1, 1]) for (const [r, g, y, s] of [[6.2, ball, 1.25, 0.95], [18.2, cone, 1.9, 1.05]] as const) { const t = kit.mesh(g, kit.ink({ color: shade(0.36), density: 6, round: true })); t.position.copy(at(BARE + b * THIRD + e * (half - 0.9 / r - 0.05), r, FLOOR + y)); t.scale.setScalar(s); }

  // The third bed: raked gravel that runs in rings round each stone, as in a dry garden.
  kit.mesh(arc([[edge - 0.2, 0], [inner + 0.2, 0]], BARE - half, half * 2), kit.ink({ color: '#f6f7ea', density: 0.01 })).position.y = FLOOR + 0.03;
  const stones: [number, number, number][] = [[PLINTH[0], PLINTH[2], 1.7], [...flatAt(BARE - 0.5, 15.2), 1.2], [...flatAt(BARE + 0.52, 13.4), 1.1], [...flatAt(BARE + 0.1, 17.8), 0.8]];
  function flatAt(a: number, r: number): [number, number] { return [Math.sin(a) * r, Math.cos(a) * r]; }
  stones.slice(1).forEach(([x, z, s], i) => { const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { const w = 1 + 0.16 * Math.sin(p.getX(k) * 3 + i) * Math.cos(p.getZ(k) * 2.4 + p.getY(k) * 2); p.setXYZ(k, p.getX(k) * w, p.getY(k) * w * 0.85, p.getZ(k) * w); } g.computeVertexNormals(); const m = kit.mesh(g, kit.ink({ color: shade(0.22), density: 6 })); m.position.set(x, FLOOR + 0.25, z); m.rotation.y = i; });
  const v: number[] = [], id: number[] = [];
  const within = (x: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(x, z) - BARE; return r > inner + 0.4 && r < edge - 0.4 && Math.abs(a) < half - 0.35 / r; };
  stones.forEach(([sx, sz, s0], who) => {
    for (let r = s0 + 0.3; r < 13; r += 0.46) {
      const n = Math.ceil(r * 18); let open = false;
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = sx + c * r, z = sz + s * r;
        const mine = within(x, z) && stones.every(([ox, oz, os], j) => j === who || Math.hypot(x - ox, z - oz) - os > r - s0);
        if (mine) { const b = v.length / 3; v.push(sx + c * (r - 0.055), FLOOR + 0.05, sz + s * (r - 0.055), sx + c * (r + 0.055), FLOOR + 0.05, sz + s * (r + 0.055)); if (open) id.push(b - 2, b - 1, b, b, b - 1, b + 1); }
        open = mine;
      }
    }
  });
  const rake = new THREE.BufferGeometry(); rake.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); rake.setIndex(id);
  scene.add(new THREE.Mesh(rake, flat(plate.ink, 0.42)));

  // The empty plinth.
  const plinth = new THREE.Group(); plinth.position.set(...PLINTH); plinth.rotation.y = Math.atan2(-PLINTH[0], 28 - PLINTH[2]); scene.add(plinth);
  const slab = (w: number, h: number, y: number) => { const m = kit.mesh(new THREE.BoxGeometry(w, h, w), kit.ink({ color: '#fbfcf3', density: 5 }), plinth); m.position.y = y; return m; };
  slab(2.7, 0.4, 0.2); slab(2.2, 0.35, 0.57); slab(1.7, 1.75, 1.6); slab(2.05, 0.28, 2.6); slab(2.35, 0.3, 2.88);
  const plate2 = document.createElement('canvas'); plate2.width = 256; plate2.height = 192; const tex = new THREE.CanvasTexture(plate2); tex.colorSpace = THREE.SRGBColorSpace;
  void document.fonts.load('120px Gloock').then(() => { const g = plate2.getContext('2d')!; g.fillStyle = plate.ink; g.fillRect(0, 0, 256, 192); g.strokeStyle = plate.second; g.lineWidth = 6; g.strokeRect(12, 12, 232, 168); g.fillStyle = plate.paper; g.font = '118px Gloock'; g.textAlign = 'center'; g.fillText('MU', 128, 136); tex.needsUpdate = true; });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.98), new THREE.MeshBasicMaterial({ map: tex })); plaque.position.set(0, 1.6, 0.88); plinth.add(plaque);

  // The wall, with a round gate at the end of each path.
  const gates = [0, 1, 2].map((k) => BARE + THIRD / 2 + k * THIRD), gate = 0.17;
  for (const g of gates) {
    const from = g + gate, width = THIRD - gate * 2, h = 5.4;
    kit.mesh(arc([[WALL + 0.45, 0], [WALL + 0.45, h], [WALL - 0.45, h], [WALL - 0.45, 0]], from, width), wall).position.y = FLOOR;
    kit.mesh(arc([[WALL + 0.8, h], [WALL + 0.75, h + 0.3], [WALL, h + 0.95], [WALL - 0.75, h + 0.3], [WALL - 0.8, h]], from, width), kit.ink({ color: plate.accent, density: 5, round: true })).position.y = FLOOR;
    const piers = Math.round(width / 0.17); for (let i = 0; i <= piers; i++) { const p = kit.mesh(new THREE.BoxGeometry(0.7, h, 0.5), stone), a = from + (i / piers) * width; p.position.copy(at(a, WALL - 0.5, FLOOR + h / 2)); p.rotation.y = a; }
    const shape = new THREE.Shape(); shape.moveTo(-4.3, 0); shape.lineTo(4.3, 0); shape.lineTo(4.3, 6.6); shape.absarc(0, 6.6, 4.3, 0, Math.PI, false); shape.lineTo(-4.3, 0);
    shape.holes.push(new THREE.Path().absarc(0, 4.2, 3.3, 0, Math.PI * 2, true) as THREE.Path);
    const moon = kit.mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false, curveSegments: 28 }), stone); moon.position.copy(at(g, WALL - 0.75)); moon.rotation.y = g;
    const rim = kit.mesh(new THREE.TorusGeometry(3.42, 0.24, 8, 48), kit.ink({ color: plate.second, density: 7 })); rim.position.copy(at(g, WALL - 0.8, FLOOR + 4.2)); rim.rotation.y = g;
    // Stepping stones down the path.
    for (let i = 0; i < 9; i++) { const s = kit.mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.16, 9), stone); s.position.copy(at(g + Math.sin(i * 2.2) * 0.018, 5 + i * 1.95, FLOOR + 0.05)); s.rotation.y = i; }
  }
  // Dark trees outside, sinking into the page.
  const n = Math.round(110 * kit.quality.amount), tall = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), kit.ink({ color: shade(0.3), density: 5, round: true }), n);
  for (let i = 0, k = 0; k < n; i++) { const a = i * 2.39996, r = 27 + 10 * ((i * 0.618) % 1), off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (off < 0.75) continue; const hgt = 9 + 9 * ((i * 0.37) % 1); spot.rotation.set(0, i, 0); spot.scale.set(1.1 + 0.5 * ((i * 0.71) % 1), hgt, 1.1 + 0.5 * ((i * 0.71) % 1)); spot.position.copy(at(a, r, FLOOR + hgt / 2 - 0.2)); spot.updateMatrix(); tall.setMatrixAt(k++, spot.matrix); }
  scene.add(tall);
}
