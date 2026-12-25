import * as THREE from 'three';
import { HIGH, LOW, gain, type Part } from '../../core/record';
import type { Kit } from '../../engine/kit';

const R = 14.2, FLOOR = -8;
/** The stage, the shelves of glass, and the endless list of other players. */
export function room(kit: Kit) {
  const { scene, quality } = kit, wood = kit.ink({ color: '#2b1812', density: 5, line: '#7d5a36' }), dark = kit.ink({ color: '#1d110e', density: 3.4, line: '#4f3524', side: THREE.DoubleSide }), gold = kit.ink({ color: '#6d4c28', density: 6, line: '#c39a5e' });
  const stage = [[8.6, -8.6], [8.6, -8.25], [8.1, -8.2], [8.1, -8.0], [0, -8.0]].map(([r, y]) => new THREE.Vector2(r!, y!));
  const boards = kit.mesh(new THREE.LatheGeometry(stage, 56), kit.ink({ color: '#3a2017', density: 5, line: '#8f6a40' })); boards.receiveShadow = true;
  const ground = kit.mesh(new THREE.CircleGeometry(70, 48).rotateX(-Math.PI / 2), dark); ground.position.y = -8.6; ground.castShadow = false;
  for (let k = 0; k < 5; k++) { const g = kit.mesh(new THREE.TorusGeometry(3.4 + k * 1.02, 0.05, 5, 90), gold); g.rotation.x = Math.PI / 2; g.position.y = -7.98; g.castShadow = false; }

  // Two curved bays of shelves. The gap between them is the aisle.
  const TIERS = 6, STEP = 3.35, from = 0.52, to = 1.98, angle = (s: number, u: number) => s * (from + (to - from) * u);
  const arc = (s: number, r0: number, r1: number, y: number, tall: number, ink: THREE.Material) => {
    const n = 40, sh = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = angle(s, i / n); sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r1, Math.cos(a) * r1); } for (let i = n; i >= 0; i--) { const a = angle(s, i / n); sh.lineTo(Math.sin(a) * r0, Math.cos(a) * r0); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: tall, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = kit.mesh(g, ink); m.position.y = y; m.castShadow = false; return m;
  };
  const backs: { s: number; back: THREE.Mesh }[] = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k <= TIERS; k++) arc(s, R - 1.1, R + 0.7, FLOOR + 0.3 + k * STEP, 0.24, wood);
    backs.push({ s, back: arc(s, R + 0.7, R + 0.95, FLOOR - 0.6, TIERS * STEP + 1.2, dark) });
    for (let i = 0; i <= 4; i++) { const a = angle(s, i / 4), post = kit.mesh(new THREE.BoxGeometry(0.34, TIERS * STEP + 1.4, 1.7), wood); post.position.set(Math.sin(a) * (R - 0.25), FLOOR + (TIERS * STEP) / 2 + 0.2, -Math.cos(a) * (R - 0.25)); post.rotation.y = -a; post.castShadow = false;
      const ball = kit.mesh(new THREE.SphereGeometry(0.42, 14, 10), gold); ball.position.set(post.position.x, FLOOR + TIERS * STEP + 1.3, post.position.z); }
  }

  // Glass. Each piece has its own note: big and low on the left, small and high on the right.
  const shapes = [
    [[0, 0], [0.42, 0.02], [0.4, 0.08], [0.07, 0.2], [0.06, 0.85], [0.34, 1.05], [0.52, 1.5], [0.44, 2.0], [0.38, 1.98], [0.44, 1.5], [0, 1.1]],
    [[0, 0], [0.62, 0.02], [0.72, 0.4], [0.6, 0.85], [0.2, 1.25], [0.17, 1.75], [0.27, 1.82], [0.2, 1.9], [0.2, 2.15], [0, 2.28]],
    [[0, 0], [0.4, 0.02], [0.38, 0.08], [0.06, 0.18], [0.06, 1.1], [0.3, 1.25], [0.34, 2.1], [0.29, 2.1], [0, 1.3]],
    [[0, 0], [0.46, 0.02], [0.52, 1.0], [0.47, 1.0], [0, 0.2]],
  ].map((p) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r!, y!)), quality.name === 'low' ? 12 : 18));
  const PER = 13, spots: { m: THREE.Vector3; size: number; kind: number; part: Part; broken: boolean; turn: number }[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < TIERS; k++) for (let i = 0; i < PER; i++) {
    if (i % 3.25 < 0.25 && i) continue;
    const u = (i + 0.5) / PER, a = angle(s, u), pitch = ((s > 0 ? 0.5 + u / 2 : (1 - u) / 2) * 0.9 + (k / TIERS) * 0.1), hz = LOW * 2 * (HIGH / LOW / 2) ** pitch;
    spots.push({ m: new THREE.Vector3(Math.sin(a) * (R - 0.35), FLOOR + 0.54 + k * STEP, -Math.cos(a) * (R - 0.35)), size: 1.18 - 0.42 * pitch, kind: (i * 7 + k * 5 + (s > 0 ? 2 : 0)) % 4, part: { name: 'plate', hz, q: 50, limit: 14 }, broken: false, turn: i * 1.7 });
  }
  const inks = ['#55406e', '#6f4f28', '#6b2f29', '#6d5290'], white = new THREE.Color('#ffffff'), hot = new THREE.Color('#ffb199'), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  const glasses = shapes.map((g, kind) => { const own = spots.filter((x) => x.kind === kind), mesh = new THREE.InstancedMesh(g, kit.ink({ color: inks[kind]!, round: true, density: 11, line: '#c9a066', side: THREE.DoubleSide }), own.length); mesh.frustumCulled = false; own.forEach((_, i) => mesh.setColorAt(i, white)); scene.add(mesh); return { mesh, own }; });

  // Shards, for the glasses that go.
  const many = Math.round(320 * quality.amount), bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.2), kit.ink({ color: '#b79bd0', density: 14 }), many); bits.frustumCulled = false; bits.visible = false; scene.add(bits);

  // The list of players: P1, P2, P3, and so on into the dark.
  const N = 9, bell = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => new THREE.Vector2(0.15 + 0.3 * (i / 15) + 2.1 * (i / 15) ** 4, (i / 15) * 4.6)), 18), far = kit.ink({ color: '#7b3a33', round: true, density: 6, side: THREE.DoubleSide }), farBox = kit.ink({ color: '#3a2017', density: 5 });
  const horns = new THREE.InstancedMesh(bell, far, N * 2), boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 3.4, 2.2), farBox, N * 2), tables = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 26), gold, N * 2);
  for (let i = 0; i < N * 2; i++) {
    const s = i % 2 ? 1 : -1, d = i >> 1, x = s * (4.9 + d * 0.16) - d * 0.9, z = -15 - d * 5.2, big = 1.05 + 0.25 * Math.sin(i * 2.7);
    boxes.setMatrixAt(i, mat.compose(v.set(x, FLOOR + 1.2 * big, z), q.identity(), new THREE.Vector3(big, big, big))); tables.setMatrixAt(i, mat.compose(v.set(x, FLOOR + 3.05 * big, z), q, new THREE.Vector3(big, big, big)));
    horns.setMatrixAt(i, mat.compose(v.set(x, FLOOR + 3.3 * big, z - 0.8), q.setFromEuler(e.set(0.85, 0, 0)), new THREE.Vector3(big, big, big)));
  }
  scene.add(horns, boxes, tables);

  let settled = false;
  return {
    /** From outside, the backs of the shelves are left out, so that one can look in between the glasses. */
    open(eye: THREE.Vector3) { const a = Math.atan2(eye.x, -eye.z), out = Math.hypot(eye.x, eye.z) > R; for (const { s, back } of backs) back.visible = !(out && a * s > from - 0.35 && a * s < to + 0.3); },
    /** The glasses a tone at this depth would break. */
    fragile(hz: number, depth: number) { return spots.filter((s) => depth * gain(s.part, hz) >= s.part.limit); },
    /** Shakes each glass by as much as its own note says. `flown` is 0 whole, up to 1 scattered. */
    glass(hz: number, depth: number, t: number, flown: number) {
      if (depth === 0 && flown === 0 && settled) return; settled = depth === 0 && flown === 0;
      for (const { mesh, own } of glasses) {
        own.forEach((s, i) => { const shake = Math.min(1.2, (depth * gain(s.part, hz)) / s.part.limit); v.copy(s.m); v.x += Math.sin(t * 24 + i) * 0.13 * shake; v.z += Math.cos(t * 21 + i * 2) * 0.13 * shake; const k = s.broken ? Math.max(0.001, 1 - flown * 6) : 1; mat.compose(v, q.setFromEuler(e.set(Math.sin(t * 19 + i) * 0.16 * shake, s.turn, Math.cos(t * 22 + i) * 0.16 * shake)), new THREE.Vector3(s.size * k, s.size * k, s.size * k)); mesh.setMatrixAt(i, mat); mesh.setColorAt(i, white.set('#ffffff').lerp(hot, Math.min(1, shake * 1.4)).multiplyScalar(1 + shake * 1.6)); });
        mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
      }
      const gone = spots.filter((s) => s.broken); bits.visible = flown > 0 && gone.length > 0;
      if (bits.visible) for (let i = 0; i < many; i++) { const s = gone[i % gone.length]!, a = i * 2.4, b = Math.sin(i * 12.9) , f = flown * (2 + 3 * Math.abs(Math.sin(i * 7.7))); mat.compose(v.set(s.m.x * (1 - flown * 0.22) + Math.cos(a) * f * 0.7, s.m.y + 1 + b * f * 0.8 - flown * flown * 2.2, s.m.z * (1 - flown * 0.22) + Math.sin(a) * f * 0.7), q.setFromEuler(e.set(a + flown * 6, b * 5 + flown * 5, 0)), new THREE.Vector3().setScalar(0.4 + 0.9 * Math.abs(b))); bits.setMatrixAt(i, mat); }
      bits.instanceMatrix.needsUpdate = true;
    },
  };
}
