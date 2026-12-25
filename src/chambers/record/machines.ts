import * as THREE from 'three';
import type { Design } from '../../core/record';
import type { Kit } from '../../engine/kit';
import { BrittleInk, Pieces, brittle, put, type Force } from './burst';

const HEART = new THREE.Vector3(0.4, -0.5, 0), TOP = -3.3, FLOOR = -8;
export const MOUTH = new THREE.Vector3(0.8, 4.15, 2.4), PLATTER = new THREE.Vector3(1.1, TOP + 0.34, 0.9), RIM = 4.4;
const PLATE = new THREE.Vector3(-2.3, -1.25, -1.5), FACING = new THREE.Vector3(0.33, 0.12, 0.935).normalize();
/** Which number each part shakes under. */
export const PART = { horn: 0, plate: 1, spring: 2, box: 3, arm: 4, rest: 5 } as const;
const GOLD = '#c8964f', DARK = '#4a2a1e';

function hornShape(L: number) {
  // The narrow end leaves the plate, goes back, climbs, and comes forward to the mouth.
  const path = new THREE.CubicBezierCurve3(PLATE.clone().add(new THREE.Vector3(0, 0, -0.15)), PLATE.clone().add(new THREE.Vector3(-1.2, 0.4 - L * 0.5, -3 - L * 3.2)), MOUTH.clone().addScaledVector(FACING, -5.5 - L * 3.4).add(new THREE.Vector3(-0.6, 0.6 + L * 2.1, 0)), MOUTH);
  const S = 46, A = 96, pos: number[] = [], idx: number[] = [], c = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= S; i++) {
    const s = 1 - (1 - i / S) ** 1.5; path.getPoint(s, c); path.getTangent(s, t); side.set(0, 1, 0).cross(t).normalize(); up.copy(t).cross(side);
    const curl = Math.max(0, (s - 0.9) / 0.1), body = 0.24 + 0.5 * s + (RIM - 0.74) * s ** (5 + L * 1.6);
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * Math.PI * 2, petal = Math.abs(Math.cos(a * 6)), r = body * (1 + (0.13 * petal - 0.06) * s ** 4), back = curl * curl * (1.0 - 0.35 * petal);
      p.copy(c).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).addScaledVector(t, -back); pos.push(p.x, p.y, p.z);
      if (i < S && j < A) { const q = i * (A + 1) + j; idx.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // Petals by turns in two colours, gold at the rim, dark in the throat. Each face is one petal's, so the seams are sharp.
  const own = g.toNonIndexed(), col = new Float32Array(own.getAttribute('position').count * 3), throat = new THREE.Color('#2c1a33'), one = new THREE.Color('#c23a2e'), two = new THREE.Color('#5a3a78'), rim = new THREE.Color('#e3b266'), q = new THREE.Color();
  idx.forEach((v, k) => { const f = Math.floor(k / 6), j = f % A, i = Math.floor(v / (A + 1)), row = Math.floor(f / A), s = 1 - (1 - i / S) ** 1.5; q.copy(throat).lerp(Math.floor(((j + 0.5) / A) * 12 + 0.5) % 2 ? two : one, THREE.MathUtils.smoothstep(s, 0.3, 0.86)); if (row >= S - 2) q.copy(rim); if (row < 3) q.set(GOLD); q.toArray(col, k * 3); });
  own.setAttribute('color', new THREE.BufferAttribute(col, 3)); return own;
}

/** The player. Each part has its own mesh, so a slider rebuilds only what it changes. */
export function phonograph(kit: Kit, force: Force) {
  const group = new THREE.Group(); kit.scene.add(group);
  const round = new BrittleInk(kit.plate, force, { round: true, density: 7 }), square = new BrittleInk(kit.plate, force, { density: 6 }), glass = new BrittleInk(kit.plate, force, { density: 9 });
  const horn = brittle(kit, round, group), plate = brittle(kit, glass, group), spring = brittle(kit, round, group), box = brittle(kit, square, group), arm = brittle(kit, round, group), rest = brittle(kit, round, group);
  const make = () => new Pieces(HEART);
  const last: Partial<Record<keyof Design, number>> = {};

  { // The turntable, the pick-up and the crank.
    const p = make(), needle = new THREE.Vector3(PLATTER.x + 1.5, PLATTER.y + 0.12, PLATTER.z + 0.9);
    p.add(new THREE.CylinderGeometry(2.55, 2.55, 0.18, 56, 1), put(PLATTER.x, PLATTER.y - 0.2, PLATTER.z), GOLD, PART.rest, 1.9);
    p.add(new THREE.CylinderGeometry(0.5, 0.8, 0.3, 20), put(PLATTER.x, TOP, PLATTER.z), DARK, PART.rest);
    const pipe = new THREE.CatmullRomCurve3([needle.clone().add(new THREE.Vector3(0, 0.25, 0)), new THREE.Vector3(2.2, -2.25, 1.1), new THREE.Vector3(0.4, -1.7, -0.3), PLATE.clone().add(new THREE.Vector3(0.5, 0, 0.5)), PLATE.clone().add(new THREE.Vector3(0, 0, 0.12))]);
    p.add(new THREE.TubeGeometry(pipe, 40, 0.13, 10), null, '#e3b266', PART.rest, 0.8);
    p.add(new THREE.CylinderGeometry(0.34, 0.26, 0.24, 18), put(needle.x, needle.y + 0.3, needle.z), kit.plate.accent, PART.rest); p.add(new THREE.ConeGeometry(0.07, 0.3, 8), put(needle.x, needle.y + 0.08, needle.z, Math.PI), kit.plate.ink, PART.rest);
    rest.set(p.done());
  }
  { // The escape artist's own arm: a jointed crane with a lamp that reads the label.
    const p = make(), q = [new THREE.Vector3(3.5, TOP, -1.8), new THREE.Vector3(5.6, -0.6, -1.6), new THREE.Vector3(5.3, 1.2, 1.2), new THREE.Vector3(3.6, -0.5, 2.1)];
    q.slice(1).forEach((b, i) => { const a = q[i]!, d = b.clone().sub(a), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); p.add(new THREE.CylinderGeometry(0.17, 0.23, d.length(), 10, 4), m, i % 2 ? GOLD : kit.plate.second, PART.arm, 0.8); });
    for (const j of q) p.add(new THREE.SphereGeometry(0.36, 16, 10), put(j.x, j.y, j.z), '#e3b266', PART.arm);
    p.add(new THREE.ConeGeometry(0.62, 0.8, 18, 1, true), put(q[3]!.x - 0.25, q[3]!.y - 0.42, q[3]!.z), kit.plate.second, PART.arm); p.add(new THREE.SphereGeometry(0.28, 14, 10), put(q[3]!.x - 0.25, q[3]!.y - 0.7, q[3]!.z), kit.plate.ink, PART.arm);
    arm.set(p.done()); arm.mesh.visible = false;
  }
  return {
    group, arm: arm.mesh, meshes: [horn, plate, spring, box, arm, rest].map((x) => x.mesh),
    shape(d: Design) {
      const changed = (k: keyof Design) => { const c = last[k] === undefined || Math.abs(last[k]! - d[k]) > 1e-4; last[k] = d[k]; return c; };
      if (changed('horn')) horn.set(make().add(hornShape(d.horn), null, null, PART.horn, 1.75).done());
      if (changed('plate')) { const t = 0.05 + d.plate * 0.07, p = make(); p.add(new THREE.BoxGeometry(1.7, 1.7, t, 7, 7, 1), put(PLATE.x, PLATE.y, PLATE.z), '#b79bd0', PART.plate, 0.42);
        for (const [x, y, w, h] of [[0, 0.95, 2.1, 0.18], [0, -0.95, 2.1, 0.18], [0.96, 0, 0.18, 1.9], [-0.96, 0, 0.18, 1.9]] as const) p.add(new THREE.BoxGeometry(w, h, 0.34 + t), put(PLATE.x + x, PLATE.y + y, PLATE.z), GOLD, PART.plate); plate.set(p.done()); }
      if (changed('spring')) { const wire = 0.05 + 0.028 * Math.sqrt(d.spring) * 0.72, h = PLATE.y - 1.04 - TOP, pts = Array.from({ length: 90 }, (_, i) => { const a = (i / 89) * Math.PI * 2 * 4; return new THREE.Vector3(PLATE.x + Math.cos(a) * 0.55, TOP + 0.05 + (i / 89) * h, PLATE.z + Math.sin(a) * 0.55); }); spring.set(make().add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, wire, 7), null, '#e3b266', PART.spring, 0.5).done()); }
      if (changed('box')) { const w = 2.3 * Math.cbrt(d.box), W = Math.max(6.4, w * 0.95), D = W * 0.8, H = TOP - FLOOR - 0.7, p = make(), mid = TOP - H / 2, bw = 2.8 + w * 0.36;
        p.add(new THREE.BoxGeometry(W + 0.7, 0.3, D + 0.7, 8, 1, 7), put(0, TOP - 0.15, 0), '#6b3a26', PART.box, 1.9);
        p.add(new THREE.BoxGeometry(bw, H - 0.5, bw * 0.8, 6, 6, 5), put(0, mid - 0.05, 0), DARK, PART.box, 1.8);
        p.add(new THREE.BoxGeometry(bw + 0.5, 0.45, bw * 0.8 + 0.5, 6, 1, 5), put(0, FLOOR + 0.95, 0), '#6b3a26', PART.box, 1.8);
        // The hole it breathes through, and gold round it.
        p.add(new THREE.CircleGeometry(bw * 0.2, 28), put(0, mid, bw * 0.4 + 0.02), '#0a0605', PART.box, 1); p.add(new THREE.TorusGeometry(bw * 0.22, 0.12, 8, 36), put(0, mid, bw * 0.4 + 0.03), GOLD, PART.box, 0.8);
        for (const x of [-1, 1]) { for (const y of [-1, 1]) p.add(new THREE.TorusGeometry(0.28, 0.07, 6, 18), put(x * bw * 0.38, mid + y * H * 0.3, bw * 0.4 + 0.03), GOLD, PART.box); for (const z of [-1, 1]) p.add(new THREE.SphereGeometry(0.42, 12, 8), put(x * bw * 0.44, FLOOR + 0.38, z * bw * 0.34), GOLD, PART.box); }
        p.add(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 8), put(bw / 2 + 0.6, mid + 0.7, 0, 0, 0, Math.PI / 2), GOLD, PART.box); p.add(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 8), put(bw / 2 + 1.2, mid + 0.15, 0), GOLD, PART.box); p.add(new THREE.SphereGeometry(0.26, 12, 8), put(bw / 2 + 1.3, mid - 0.45, 0), kit.plate.accent, PART.box);
        box.set(p.done()); }
    },
  };
}
export const CUTTER_AT = new THREE.Vector3(8, FLOOR, 1.3);
export const BED = new THREE.Vector3(7.6, -4.05, 2.1);
/** The machine that cuts records. */
export function cutter(kit: Kit, force: Force) {
  const group = new THREE.Group(); kit.scene.add(group); const { x, y, z } = CUTTER_AT, red = kit.plate.accent, dull = '#8e2c25';
  const p = new Pieces(new THREE.Vector3(x, y + 3.5, z), 0.8), q = new Pieces(new THREE.Vector3(x, y + 3.5, z), 0.8);
  q.add(new THREE.BoxGeometry(4.6, 0.6, 4, 6, 1, 5), put(x, y + 0.3, z), DARK, PART.rest, 1.2); q.add(new THREE.BoxGeometry(3.4, 2.7, 2.7, 5, 4, 4), put(x, y + 1.95, z), dull, PART.rest, 1.1); q.add(new THREE.BoxGeometry(4.2, 0.35, 3.6, 6, 1, 5), put(x, y + 3.45, z), red, PART.rest, 1.2);
  p.add(new THREE.CylinderGeometry(1.75, 1.75, 0.14, 40), put(BED.x, BED.y - 0.12, BED.z), GOLD, PART.rest, 1);
  p.add(new THREE.CylinderGeometry(0.42, 0.6, 5.4, 14, 6), put(x + 1.5, y + 6.2, z - 1.1), dull, PART.rest, 1); p.add(new THREE.SphereGeometry(0.7, 18, 12), put(x + 1.5, y + 9, z - 1.1), red, PART.rest, 0.8);
  p.add(new THREE.CylinderGeometry(0.3, 0.36, 3.2, 12, 4), put(x + 0.4, y + 8.2, z + 0.1, 0.62, 0, 0.98), red, PART.rest, 0.9);
  const fly = new THREE.TorusGeometry(1.3, 0.17, 8, 40); 
  const wheel = brittle(kit, new BrittleInk(kit.plate, force, { round: true, density: 8 }), group), w = new Pieces(new THREE.Vector3(-1, -1, 0), 0.8); w.add(fly, null, GOLD, PART.rest, 0.8); for (let i = 0; i < 6; i++) w.add(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 6), new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3).multiply(put(0, 0.65, 0)), GOLD, PART.rest); w.add(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 14), put(0, 0, 0, Math.PI / 2), red, PART.rest);
  wheel.set(w.done()); wheel.mesh.position.set(x + 1.5, y + 6.1, z - 0.35);
  // The head: one lens, one point.
  const head = brittle(kit, new BrittleInk(kit.plate, force, { round: true, density: 9 }), group), h = new Pieces(new THREE.Vector3(0, 1, 0), 0.8);
  h.add(new THREE.CylinderGeometry(0.55, 0.4, 1.1, 18, 3), put(0, 1.45, 0), dull, PART.rest, 0.7); h.add(new THREE.TorusGeometry(0.55, 0.1, 8, 24), put(0, 1.95, 0, Math.PI / 2), GOLD, PART.rest, 0.7); h.add(new THREE.ConeGeometry(0.4, 0.95, 14, 2), put(0, 0.45, 0, Math.PI), GOLD, PART.rest, 0.6);
  h.add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 18), put(0, 1.5, 0.5, Math.PI / 2), GOLD, PART.rest); h.add(new THREE.SphereGeometry(0.26, 14, 10), put(0, 1.5, 0.62), kit.plate.ink, PART.rest);
  head.set(h.done());
  const metal = brittle(kit, new BrittleInk(kit.plate, force, { round: true, density: 8 }), group), body = brittle(kit, new BrittleInk(kit.plate, force, { density: 7 }), group); metal.set(p.done()); body.set(q.done());
  return { group, wheel: wheel.mesh, head: head.mesh, meshes: [wheel, head, metal, body].map((k) => k.mesh) };
}

/** A record, with its real groove drawn larger than life: the wobble is its tone. */
export function disc(kit: Kit) {
  const group = new THREE.Group(), sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const edge = kit.mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.09, 64), kit.ink({ color: '#0c0807', round: true, density: 14 }), group);
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.36, 64), new THREE.MeshBasicMaterial({ map })); face.rotation.x = -Math.PI / 2; face.position.y = 0.055; group.add(face); edge.castShadow = true;
  let drawn = -1;
  return {
    group,
    draw(hz: number, done = 1) {
      const c = sheet.getContext('2d'), key = hz * 1000 + Math.round(done * 40); if (!c || key === drawn) return; drawn = key;
      const { plate } = kit, k = Math.max(5, Math.round(hz / 5)); c.setTransform(1, 0, 0, 1, 512, 512); c.fillStyle = '#120b0a'; c.fillRect(-512, -512, 1024, 1024);
      c.strokeStyle = plate.ink; c.lineWidth = 2.6; const rings = 15;
      for (let r = 0; r < rings; r++) { if (r / rings > done) break; const R = 488 - r * 21; c.globalAlpha = 0.35 + 0.4 * (r / rings); c.beginPath(); for (let a = 0; a <= 720; a++) { const t = (a / 720) * Math.PI * 2, q = R + (1.5 + 6.5 * (r / rings)) * Math.sin(t * k); if (a) c.lineTo(Math.cos(t) * q, Math.sin(t) * q); else c.moveTo(q, 0); } c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = plate.accent; c.beginPath(); c.arc(0, 0, 166, 0, 7); c.fill(); c.strokeStyle = '#160f0d'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 148, 0, 7); c.stroke();
      c.fillStyle = '#160f0d'; c.textAlign = 'center'; c.font = '72px Gloock, serif'; c.fillText(hz.toFixed(0), 0, -28); c.font = '34px "Courier Prime", monospace'; c.fillText('hertz', 0, 62); c.beginPath(); c.arc(0, 4, 12, 0, 7); c.fill(); map.needsUpdate = true;
    },
  };
}
