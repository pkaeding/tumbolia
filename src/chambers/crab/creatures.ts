import * as THREE from 'three';
import type { Kit } from '../../engine/kit';

/** A clockwork crab. It faces -z, its back is up, and it walks along x. */
export function crab(kit: Kit, shell: string, trim: string) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const metal = kit.ink({ color: shell, round: true, density: 11 }), rivet = kit.ink({ color: trim, round: true, density: 12 }), eyeInk = kit.ink({ color: kit.plate.ink, glow: 0.7 });
  const dome = kit.mesh(new THREE.SphereGeometry(0.5, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2), metal, body); dome.scale.set(1.3, 0.85, 0.9);
  const belly = kit.mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.16, 20), rivet, body); belly.scale.set(1.3, 1, 0.92); belly.position.y = -0.07;
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, r = kit.mesh(new THREE.SphereGeometry(0.05, 8, 6), rivet, body); r.position.set(Math.sin(a) * 0.46, 0.27, -0.1 + Math.cos(a) * 0.24); }
  // The key that winds it.
  const key = new THREE.Group(); body.add(key); key.position.set(0, 0.42, 0.1);
  const stem = kit.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), rivet, key); stem.position.y = 0.12;
  for (const s of [-1, 1]) { const loop = kit.mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 16), rivet, key); loop.position.set(s * 0.14, 0.38, 0); }
  for (const s of [-1, 1]) {
    const stalk = kit.mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 6), rivet, body); stalk.position.set(s * 0.17, 0.3, -0.38); stalk.rotation.x = -0.25;
    const eye = kit.mesh(new THREE.SphereGeometry(0.095, 12, 8), eyeInk, body); eye.position.set(s * 0.17, 0.47, -0.42);
  }
  const claws = [-1, 1].map((s) => {
    const arm = new THREE.Group(); arm.position.set(s * 0.42, 0.02, -0.32); arm.rotation.y = s * -0.35; body.add(arm);
    const bone = kit.mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), metal, arm); bone.rotation.x = Math.PI / 2; bone.position.z = -0.2;
    const palm = kit.mesh(new THREE.SphereGeometry(0.2, 14, 10), metal, arm); palm.scale.set(0.8, 0.7, 1.15); palm.position.z = -0.52;
    const jaws = [-1, 1].map((k) => { const j = new THREE.Group(); j.position.set(k * 0.07, 0, -0.66); arm.add(j); const c = kit.mesh(new THREE.ConeGeometry(0.075, 0.34, 8), rivet, j); c.rotation.x = -Math.PI / 2; c.position.z = -0.15; return j; });
    return { arm, jaws };
  });
  const legs = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.5, 0, -0.22 + i * 0.19); hip.rotation.y = s * (0.42 - i * 0.3); body.add(hip);
    const thigh = kit.mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.44, 6), metal, hip); thigh.position.set(s * 0.18, 0.09, 0); thigh.rotation.z = s * -1.05;
    const shin = kit.mesh(new THREE.ConeGeometry(0.055, 0.5, 6), rivet, hip); shin.position.set(s * 0.45, -0.03, 0); shin.rotation.z = Math.PI + s * 0.42;
    return { hip, s, i };
  }));
  return {
    g,
    /** `walk` is how far it has gone, `snap` how hard it is pinching, 0 to 1. */
    pose(walk: number, snap: number, moving: boolean) {
      for (const l of legs) { const a = walk * 3.4 + l.i * Math.PI + (l.s > 0 ? 1.4 : 0); l.hip.rotation.z = moving ? Math.max(0, Math.sin(a)) * 0.34 * l.s : 0; l.hip.rotation.y = l.s * (0.42 - l.i * 0.3) + (moving ? Math.cos(a) * 0.16 : 0); }
      body.position.y = 0.33 + (moving ? Math.abs(Math.sin(walk * 3.4)) * 0.05 : 0); body.rotation.x = -snap * 0.1; key.rotation.y = walk * 0.35;
      claws.forEach((c, k) => { c.arm.rotation.x = 0.1 - snap * (k ? 0.5 : 0.35); c.jaws.forEach((j, q) => { j.rotation.y = (q ? -1 : 1) * (0.12 + 0.55 * (1 - snap)); }); });
    },
  };
}

/** The sea: everything has a mirror image across x = 0. On the right things rise. On the left they do the same backwards. */
export function sea(kit: Kit) {
  const { scene, quality } = kit;
  const deep = kit.ink({ color: '#0f3640', density: 3.4, line: '#3d6f70' }), stone = kit.ink({ color: '#1c4a52', density: 5, line: '#7fa79b' }), pale = kit.ink({ color: '#c9b78f', round: true, density: 7 });
  const rust = kit.ink({ color: '#8f3f2a', round: true, density: 6, line: '#d9a27a', side: THREE.DoubleSide }), green = kit.ink({ color: '#2f716d', round: true, density: 6, line: '#9cc9b6', side: THREE.DoubleSide }), hole = kit.ink({ color: '#071a20', round: true, density: 6 });
  // The floor, in long ripples.
  const floor = new THREE.PlaneGeometry(130, 130, 90, 90); floor.rotateX(-Math.PI / 2);
  const f = floor.getAttribute('position');
  for (let i = 0; i < f.count; i++) { const x = Math.abs(f.getX(i)), z = f.getZ(i), r = Math.hypot(x, z); f.setY(i, -8.6 + 0.35 * Math.sin(z * 0.9 + 1.4 * Math.sin(x * 0.22)) + 2.6 * Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) * Math.min(1, r / 24) + Math.max(0, r - 24) * 0.12); }
  floor.computeVertexNormals(); kit.mesh(floor, deep).castShadow = false;
  const both = (put: (sign: 1 | -1) => void) => { put(1); put(-1); };

  // Tube sponges, standing in ranks like the pipes of an organ.
  const tube = new THREE.CylinderGeometry(0.5, 0.36, 1, 12, 1, true), lip = new THREE.TorusGeometry(0.5, 0.09, 6, 16), inside = new THREE.CircleGeometry(0.5, 14); lip.rotateX(Math.PI / 2); inside.rotateX(-Math.PI / 2);
  const ranks: [number, number, number, number, THREE.Material][] = [[13.5, -10, 1.5, 9, rust], [20, -4, 1.25, 7, green], [18, -19, 1.7, 9, green], [27, -13, 1.6, 7, rust], [8, -25, 1.8, 9, rust], [15, 7.5, 0.8, 5, rust]];
  for (const [x, z, w, n, ink] of ranks) both((s) => {
    for (let k = 0; k < n; k++) {
      const c = k - (n - 1) / 2, tall = w * (8.4 - Math.abs(c) * 1.35 + (k % 2) * 0.7), px = s * (x + c * w * 1.02), pz = z + Math.abs(c) * w * 0.28;
      const t = kit.mesh(tube, ink); t.scale.set(w, tall, w); t.position.set(px, -9.4 + tall / 2, pz); t.rotation.z = -s * c * 0.018;
      const l = kit.mesh(lip, ink); l.scale.set(w, w, w); l.position.set(px - s * c * -0.009 * tall, -9.4 + tall, pz);
      const o = new THREE.Mesh(inside, hole); o.scale.setScalar(w * 0.98); o.position.set(l.position.x, -9.45 + tall, pz); scene.add(o);
    }
  });
  // Boulders, and the rock the clam sits on.
  const rock = (x: number, y: number, z: number, r: number, h: number, seed: number) => {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const q = 1 + 0.24 * Math.sin(p.getX(i) * 5 + seed) * Math.cos(p.getY(i) * 4 + p.getZ(i) * 3 + seed); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); }
    g.computeVertexNormals(); const m = kit.mesh(g, stone); m.scale.set(r, h, r); m.position.set(x, y, z); return m;
  };
  both((s) => { rock(s * 6.5, -8.3, 5, 2.2, 1.3, 1); rock(s * 10.5, -8.2, -3, 2.8, 2, 2.2); rock(s * 17, -8, 3, 3, 2.4, 3.1); rock(s * 4.5, -8.5, -7, 1.8, 1.4, 4.4); }); 
  const pillar = [[2.7, -9.6], [2.2, -7.6], [1.45, -6.2], [1.25, -4.4], [1.5, -2.6], [1.15, -1.9]].map(([r, y]) => new THREE.Vector2(r!, y!));
  kit.mesh(new THREE.LatheGeometry(pillar, 9), kit.ink({ color: '#1c4a52', round: true, density: 5, line: '#7fa79b' }));

  // The giant clam that holds the seed.
  const valve = (() => {
    const U = 56, V = 10, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const a = (i / U) * Math.PI * 2, t = j / V, fold = Math.cos(a * 11), front = 0.5 + 0.5 * Math.sin(a), r = 2.25 * t * (1 + 0.075 * fold * t * front);
      pos.push(Math.cos(a) * r * 1.12, -0.95 * Math.sqrt(Math.max(0, 1 - t * t * 0.97)) + 0.26 * fold * t * t * front, Math.sin(a) * r);
      if (j < V && i < U) { const q = j * (U + 1) + i; idx.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const shell = kit.ink({ color: '#d9c08e', density: 8, round: true, side: THREE.DoubleSide }), flesh = kit.ink({ color: '#c65a3c', density: 8, round: true, side: THREE.DoubleSide });
  const lower = kit.mesh(valve, shell); lower.position.set(0, -0.55, 0);
  const mantle = kit.mesh(valve, flesh); mantle.scale.set(0.86, 0.72, 0.86); mantle.position.set(0, -0.5, 0);
  const hinge = new THREE.Group(); hinge.position.set(0, -0.45, -1.95); scene.add(hinge);
  const upper = kit.mesh(valve, shell, hinge); upper.scale.y = -1; upper.position.set(0, 0, 1.95); 
  const lining = kit.mesh(valve, flesh, hinge); lining.scale.set(0.9, -0.82, 0.9); lining.position.set(0, -0.02, 1.95);

  // Kelp.
  const kelp: THREE.Group[] = [];
  const leaf = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 26), p = g.getAttribute('position'); g.translate(0, 0.5, 0); for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * (0.75 + 0.25 * Math.sin(y * 40)) * (1 - y * 0.75) + 0.6 * Math.sin(y * 7), y, 0.5 * Math.cos(y * 9) + x * 0.5 * Math.sin(y * 14)); } g.computeVertexNormals(); return g; })();
  const plots: [number, number, number][] = [[11.5, 1, 11], [12.6, 0.2, 14], [16, -8, 17], [22, 2, 16], [23, 0.8, 20], [24, -8, 21], [12, -16, 18], [6, -18, 14], [30, -4, 24], [10.4, 9.5, 8]];
  for (const [x, z, tall] of plots) both((s) => { const g = new THREE.Group(); g.position.set(s * x, -9, z); g.scale.set(s, 1, 1); const m = kit.mesh(leaf, green, g); m.scale.set(1.5, tall, 1.5); m.rotation.y = 0.6; scene.add(g); kelp.push(g); });

  // Jellyfish.
  const bell = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), skirt = new THREE.TorusGeometry(0.98, 0.07, 6, 24); skirt.rotateX(Math.PI / 2);
  const arm = (() => { const g = new THREE.PlaneGeometry(0.16, 3, 1, 14), p = g.getAttribute('position'); g.translate(0, -1.5, 0); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.16 * Math.sin(p.getY(i) * 4)); return g; })();
  const jelly = Array.from({ length: 5 }, (_, i) => [1, -1].map((s) => {
    const g = new THREE.Group(), ink = i % 2 ? pale : rust; kit.mesh(bell, ink, g); kit.mesh(skirt, ink, g).position.y = -0.1;
    for (let k = 0; k < 6; k++) { const m = kit.mesh(arm, ink, g); m.position.set(Math.cos(k * 1.047) * 0.55, 0, Math.sin(k * 1.047) * 0.55); m.rotation.y = -k * 1.047; }
    scene.add(g); return { g, s, i };
  })).flat();

  // Bubbles.
  const many = Math.round(90 * quality.amount), bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), kit.ink({ color: '#8fd0c6', round: true, density: 10 }), many * 2), m = new THREE.Matrix4();
  bubbles.frustumCulled = false; scene.add(bubbles);
  return (t: number) => {
    kelp.forEach((g, i) => { const s = i % 2 ? -1 : 1; g.rotation.z = 0.07 * Math.sin(t * 0.55 * s + (i >> 1)) * s; });
    for (const { g, s, i } of jelly) {
      // One clock for the right, the same clock running backwards for the left.
      const u = (((s * t * 0.018 + i * 0.23 + 0.31) % 1) + 1) % 1, beat = s * t * 1.5 + i, r = 0.75 + 0.2 * (i % 3), k = 1 + 0.12 * Math.sin(beat);
      g.position.set(s * (8.5 + i * 3.4 + 0.8 * Math.sin(u * 9 + i)), -8 + u * 26, -4 - ((i * 5) % 13)); g.scale.set(r * k, r / k, r * k);
    }
    for (let i = 0; i < many; i++) for (const s of [1, -1]) {
      const h1 = (i * 0.618034) % 1, h2 = (i * 0.754878) % 1, h3 = (i * 0.56984) % 1, u = (((s * t * (0.03 + 0.05 * h3) + h2) % 1) + 1) % 1, z = 0.05 + 0.13 * h3 * h3;
      m.makeScale(z, z, z).setPosition(s * (4 + h1 * 19 + 0.3 * Math.sin(u * 40 + i)), -8 + u * 24, -16 + h3 * 28 * h1); bubbles.setMatrixAt(i * 2 + (s > 0 ? 0 : 1), m);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    hinge.rotation.x = -1.12 - 0.05 * Math.sin(t * 0.6);
  };
}
