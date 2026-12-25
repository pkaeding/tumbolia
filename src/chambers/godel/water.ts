import * as THREE from 'three';
import { flat } from '../../engine/ink';
import type { Kit } from '../../engine/kit';

/** The still black water, and what stands in it far off: two avenues of stones, each with a reflection of its own. */
export function water(kit: Kit) {
  const { plate, scene } = kit, P = new THREE.Color(plate.paper), sheet = new THREE.Mesh(new THREE.CircleGeometry(39.6, 80), flat(P.clone().lerp(new THREE.Color('#000000'), 0.35), 0.5)); sheet.rotation.x = -Math.PI / 2; sheet.renderOrder = 1; scene.add(sheet);
  const rings: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; born: number; size: number }[] = [];
  for (let i = 0; i < 14; i++) { const mat = flat(plate.ink, 0), m = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 2; m.visible = false; scene.add(m); rings.push({ m, mat, born: -99, size: 1 }); }
  let next = 0, now = 0;
  const ripple = (x: number, z: number, size = 5) => { if (kit.calm) return; const r = rings[next++ % rings.length]!; r.born = now; r.size = size; r.m.position.x = x; r.m.position.z = z; };

  const n = 13, pairs: [number, number, number][] = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const row of [0, 1]) pairs.push([s * (15.5 + row * 4.6 + Math.max(0, i - 5) * 0.2), 14 - i * 3.9 - row * 1.6, 3.4 + 2.2 * Math.abs(Math.sin(i * 2.3 + row * 1.7 + s))]);
  const near = pairs.filter(([x, z]) => Math.hypot(x, z) < 37), stone = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1, 0.5), kit.ink({ color: P.clone().lerp(new THREE.Color(plate.ink), 0.12), line: P.clone().lerp(new THREE.Color(plate.ink), 0.42), density: 5 }), near.length), low = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1, 0.5), kit.ink({ color: P.clone().lerp(new THREE.Color(plate.accent), 0.14), line: P.clone().lerp(new THREE.Color(plate.accent), 0.4), density: 5 }), near.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  near.forEach(([x, z, h], i) => { q.setFromAxisAngle(up, -Math.sign(x) * 0.7); stone.setMatrixAt(i, m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(1, h, 1))); low.setMatrixAt(i, m.compose(new THREE.Vector3(x, -h / 2, z), q, new THREE.Vector3(1, h, 1))); });
  scene.add(stone, low);

  // Someone has come out in a boat to look.
  const boat = (s: number) => {
    const g = new THREE.Group(), tint = (c: string, t: number) => P.clone().lerp(new THREE.Color(c), s > 0 ? t : t * 0.3), hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hull.scale(1.7, 0.55, 0.42);
    const h = kit.mesh(hull, kit.ink({ color: tint(plate.second, 0.75), line: tint(plate.ink, 0.8), density: 8, side: THREE.DoubleSide }), g); h.position.y = 0.3;
    const robe = kit.mesh(new THREE.ConeGeometry(0.3, 1.05, 12), kit.ink({ color: tint(plate.ink, 0.9), line: tint('#8a7a4d', 1), density: 9, round: true }), g); robe.position.set(-0.25, 0.7, 0);
    const head = kit.mesh(new THREE.SphereGeometry(0.17, 12, 10), kit.ink({ color: tint(plate.ink, 1), density: 9, round: true }), g); head.position.set(-0.25, 1.36, 0);
    const pole = kit.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), kit.ink({ color: tint(plate.ink, 0.6) }), g); pole.position.set(0.85, 0.95, 0); const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.19), flat(s > 0 ? plate.second : tint(plate.second, 1))); lamp.position.set(0.85, 1.75, 0); g.add(lamp);
    g.scale.set(1.15, 1.15 * s, 1.15); scene.add(g); return g;
  };
  const boats = [boat(1), boat(-1)];
  return {
    ripple,
    update(dt: number, t: number) {
      now += dt; for (const r of rings) { const k = (now - r.born) / 3.2; r.m.visible = k < 1; if (k < 1) { r.m.scale.setScalar(0.3 + r.size * (1 - (1 - k) ** 2)); r.mat.opacity = 0.5 * (1 - k); } }
      const a = kit.calm ? 0 : t; for (const [i, b] of boats.entries()) { b.position.set(8.6 + Math.sin(a * 0.07) * 0.7, (i ? -1 : 1) * Math.sin(a * 0.8) * 0.03, 9.2 + Math.sin(a * 0.05) * 0.5); b.rotation.y = 2.5 + Math.sin(a * 0.11) * 0.12; }
    },
  };
}
