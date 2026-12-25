import * as THREE from 'three';
import { KINK, likes, type Acid, type Enzyme } from '../../core/typogenetics';
import type { Kit } from '../../engine/kit';
import { flat } from '../../engine/ink';
import { GAP } from './tiles';

const LINK = 0.98, SMALL = 1;
const KIND: Record<Acid, 'move' | 'copy' | 'add' | 'lose'> = { cut: 'lose', del: 'lose', swi: 'copy', mvr: 'move', mvl: 'move', cop: 'copy', off: 'copy', ina: 'add', inc: 'add', ing: 'add', int: 'add', rpy: 'move', rpu: 'move', lpy: 'move', lpu: 'move' };
const labels = new Map<Acid, THREE.CanvasTexture>();
function label(a: Acid): THREE.CanvasTexture {
  let t = labels.get(a); if (t) return t;
  const c = document.createElement('canvas'); c.width = 192; c.height = 96; t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; labels.set(a, t);
  const draw = () => { const g = c.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 192, 96); g.fillStyle = '#0f2030'; g.font = '700 84px "Courier Prime", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, 96, 54); t!.needsUpdate = true; };
  draw(); void document.fonts.load('700 84px "Courier Prime"').then(draw); return t;
}

/** The enzyme: a brass walker that straddles the strand and carries its own folded shape as a crest. */
export class Machine {
  readonly group = new THREE.Group();
  private crest = new THREE.Group(); private links: { g: THREE.Group; plate: THREE.Mesh; body: THREE.Mesh; wheel: THREE.Mesh; acid: Acid }[] = [];
  private mast: THREE.Mesh; private legs: { hip: THREE.Group; side: number; phase: number }[] = []; private lamp: THREE.Mesh; private eyes: THREE.Mesh[] = []; private needle: THREE.Mesh;
  private paint: Record<string, string>; private walk = 0;
  enzyme: Enzyme = [];
  constructor(private kit: Kit, to: THREE.Object3D) {
    const { plate } = kit, brass = kit.ink({ color: plate.second, density: 9 }), pale = kit.ink({ color: '#d9efe6', density: 9 }), dark = kit.ink({ color: '#3f7288', density: 9 });
    this.paint = { move: plate.ink, copy: plate.accent, add: plate.second, lose: '#7fb0c4' };
    to.add(this.group);
    const top = GAP + 1.42, g = this.group;
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = kit.mesh(new THREE.BoxGeometry(w, h, d), m, g); b.position.set(x, y, z); return b; };
    const shell = kit.mesh(new THREE.CapsuleGeometry(0.52, 1.1, 6, 16).rotateZ(Math.PI / 2), brass, g); shell.position.y = top; shell.scale.set(1, 0.8, 1.35);
    for (const x of [-0.42, 0, 0.42]) { const band = kit.mesh(new THREE.TorusGeometry(0.53, 0.05, 6, 24).rotateY(Math.PI / 2), pale, g); band.position.set(x, top, 0); band.scale.set(1, 0.8, 1.35); }
    for (const z of [-0.62, 0.62]) box(0.24, 1.5, 0.1, 0, top - 0.9, z, dark);
    this.needle = kit.mesh(new THREE.ConeGeometry(0.17, 0.5, 4), kit.ink({ color: plate.accent, density: 9 }), g); this.needle.rotation.x = Math.PI; this.needle.position.set(0, top - 1.75, 0.72);
    for (const z of [-0.34, 0.34]) { const e = kit.mesh(new THREE.SphereGeometry(0.19, 12, 9), pale, g); e.position.set(0.98, top + 0.2, z); const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#0f2030' })); p.position.set(1.12, top + 0.22, z * 1.12); g.add(p); this.eyes.push(e, p); }
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), flat(plate.accent)); this.lamp.position.set(-0.98, top + 0.28, 0); g.add(this.lamp);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const hip = new THREE.Group(); hip.position.set(-0.6 + i * 0.4, top - 0.1, side * 0.6); g.add(hip);
      const up = kit.mesh(new THREE.BoxGeometry(0.14, 0.14, 1.05), dark, hip); up.position.set(0, 0.22, side * 0.45); up.rotation.x = -side * 0.5;
      const down = kit.mesh(new THREE.CylinderGeometry(0.085, 0.045, top + 0.95, 6), dark, hip); down.position.set(0, 0.45 - (top + 0.95) / 2, side * 1.02); down.rotation.x = -side * 0.1;
      this.legs.push({ hip, side, phase: ((i + (side > 0 ? 1 : 0)) % 2) * Math.PI });
    }
    this.mast = kit.mesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 8), dark, g);
    g.add(this.crest); this.group.visible = false;
  }
  /** Put on the parts for a new enzyme, still in a straight row. */
  build(enzyme: Enzyme) {
    this.crest.clear(); this.links = []; this.enzyme = enzyme;
    enzyme.forEach((acid, i) => {
      const g = new THREE.Group(), body = this.kit.mesh(new THREE.BoxGeometry(LINK * 0.86, 0.56, 0.36), this.kit.ink({ color: this.paint[KIND[acid]]!, density: 8 }), g), plate = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: label(acid) }));
      plate.position.z = 0.2; g.add(plate);
      const wheel = this.kit.mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.5, 8).rotateX(Math.PI / 2), this.kit.ink({ color: '#27506a', density: 9 }), g); wheel.position.x = -LINK / 2;
      if (i === enzyme.length - 1) { const nose = this.kit.mesh(new THREE.ConeGeometry(0.26, 0.5, 4).rotateZ(-Math.PI / 2), this.kit.ink({ color: this.kit.plate.accent, density: 9 }), g); nose.position.x = LINK / 2 + 0.2; }
      this.crest.add(g); this.links.push({ g, plate, body, wheel, acid });
    });
    this.fold(0);
  }
  /** 0 is a straight row, 1 the finished fold. The last part's direction says which letter it likes. */
  fold(t: number) {
    let a = 0, x = 0, y = 0; const at: [number, number, number][] = [];
    this.enzyme.forEach((_, i) => { if (i > 0) { const before = i > 1 ? this.enzyme[i - 1]! : null; if (before) a += (KINK[before] === 'l' ? 1 : KINK[before] === 'r' ? -1 : 0) * (Math.PI / 2) * t; } at.push([x + (Math.cos(a) * LINK) / 2, y + (Math.sin(a) * LINK) / 2, a]); x += Math.cos(a) * LINK; y += Math.sin(a) * LINK; });
    const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), mid = (Math.min(...xs) + Math.max(...xs)) / 2, low = Math.min(...ys), base = GAP + 2.95;
    this.links.forEach((l, i) => { const [px, py, r] = at[i]!; l.g.position.set((px - mid) * SMALL, base + (py - low) * SMALL, ((i % 3) - 1) * 0.13 * t); l.g.rotation.z = r; l.g.scale.setScalar(SMALL); const flip = Math.cos(r) < -0.5 ? Math.PI : 0; l.plate.rotation.z = flip; });
    const top = base; this.mast.position.set(0, (top + GAP + 1.6) / 2, -0.1); this.mast.scale.y = Math.max(0.2, top - GAP - 1.6);
  }
  get likes() { return this.enzyme.length ? likes(this.enzyme) : 'A'; }
  /** How many parts are on yet, while the strand is being read. */
  show(n: number) { this.links.forEach((l, i) => { l.g.visible = i < n; }); }
  light(k: number | null, copying: boolean) {
    this.links.forEach((l, i) => { const on = i === k; l.g.scale.setScalar(on ? SMALL * 1.25 : SMALL); (l.body.material as unknown as { ink: { uGlow: { value: number } } }).ink.uGlow.value = on ? 0.85 : 0; });
    (this.lamp.material as THREE.MeshBasicMaterial).color.set(copying ? this.kit.plate.accent : '#27506a'); this.lamp.scale.setScalar(copying ? 1.25 : 0.9);
  }
  /** Move to x, legs going as it walks. */
  step(x: number, dt: number) {
    const v = x - this.group.position.x, go = v * (1 - Math.exp(-dt * 9)); this.group.position.x += go; this.walk += Math.abs(go) * 5;
    const moving = Math.min(1, Math.abs(v) * 3);
    for (const l of this.legs) { l.hip.rotation.z = Math.sin(this.walk * 2 + l.phase) * 0.26 * moving; l.hip.position.y = GAP + 1.32 + Math.max(0, Math.cos(this.walk * 2 + l.phase)) * 0.14 * moving; }
    this.links.forEach((l) => { l.wheel.rotation.z += go * 1.6; }); this.group.rotation.z = -v * 0.035;
  }
}
