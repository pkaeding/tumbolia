import * as THREE from 'three';
import type { Base } from '../../core/typogenetics';
import type { Kit } from '../../engine/kit';
import { thread } from '../../engine/ink';
import { Tiles, type tile } from './tiles';

const DROP = 0.6, SIZE = 0.56, UP = new THREE.Vector3(0, 1, 0);
export interface Hung { text: string; hook: number; age: number; from: THREE.Vector3[] | null; shade: number; now: number; odd: number[]; fallen: number }

/** The strands that hang in the dark: every one was made on the bench or by another strand. */
export class Hall {
  readonly all: Hung[] = []; readonly hooks: THREE.Vector3[]; private free: number[]; private tiles: Tiles;
  constructor(kit: Kit, shapes: ReturnType<typeof tile>[], skin: (b: Base) => THREE.Material, readonly room: number) {
    const spots: THREE.Vector3[] = [];
    for (let i = 0; spots.length < room; i++) {
      const r = 10.5 + 22 * Math.sqrt((i % 400) / 400), a = i * 2.399963, off = Math.abs(Math.atan2(Math.sin(a - kit.chamber.home.yaw), Math.cos(a - kit.chamber.home.yaw)));
      if (off < 1.15 + 6 / r) continue;
      const p = new THREE.Vector3(Math.sin(a) * r, 11.5 + 2.2 * Math.sin(i * 1.7) - (r - 10) * 0.12, Math.cos(a) * r);
      if (spots.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 1.45)) spots.push(p);
      if (i > 9000) break;
    }
    this.hooks = spots.sort((p, q) => Math.hypot(p.x * 1.15, p.z) - Math.hypot(q.x * 1.15, q.z)); this.free = spots.map((_, i) => i);
    this.tiles = new Tiles(kit.scene, shapes, skin, room * 24, false);
    const line = new THREE.BufferGeometry().setFromPoints(spots.flatMap((p) => [new THREE.Vector3(p.x, p.y + 0.4, p.z), new THREE.Vector3(p.x * 0.55, 34, p.z * 0.55)]));
    kit.scene.add(new THREE.LineSegments(line, thread(kit.plate.ink, 0.13)));
  }
  get hanging() { return this.all.filter((h) => !h.fallen); }
  /** Hangs a strand on the nearest free hook. When there is none the oldest makes way. */
  hang(text: string, from: THREE.Vector3[] | null, hook?: number): Hung {
    if (hook === undefined && !this.free.length) { const old = this.all.find((h) => !h.fallen); if (old) this.drop(old); }
    const at = hook ?? this.free.shift()!, h: Hung = { text, hook: at, age: from ? 0 : 99, from, shade: 1, now: 1, odd: [], fallen: 0 }; this.all.push(h); return h;
  }
  drop(h: Hung) { if (h.fallen) return; h.fallen = 1e-3; this.free.push(h.hook); this.free.sort((a, b) => a - b); }
  clear() { for (const h of this.all) this.drop(h); }
  spot(h: Hung, j: number, t: number, out = new THREE.Vector3()) { const p = this.hooks[h.hook]!, a = h.hook * 1.3 + j * 0.33 + t * 0.12; return out.set(p.x + Math.sin(a) * 0.24, p.y - j * DROP, p.z + Math.cos(a) * 0.24); }
  places(h: Hung, t: number) { return [...h.text].map((_, j) => this.spot(h, j, t)); }
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  update(dt: number, t: number) {
    this.tiles.clear();
    for (let i = this.all.length - 1; i >= 0; i--) { const h = this.all[i]!; h.age += dt; if (h.fallen) h.fallen += dt; if (h.fallen > 2.4) this.all.splice(i, 1); }
    for (const h of this.all) {
      h.now += (h.shade - h.now) * (1 - Math.exp(-dt * 3));
      for (let j = 0; j < h.text.length; j++) {
        this.spot(h, j, t, this.v); let turn = h.hook * 1.3 + j * 0.33 + t * 0.12;
        const u = Math.min(1, Math.max(0, (h.age - j * 0.035) / 1.25)), k = u * u * (3 - 2 * u);
        if (h.from && k < 1) { const f = h.from[Math.min(j, h.from.length - 1)]!; this.v.lerpVectors(f, this.v, k); this.v.y += Math.sin(k * Math.PI) * 2.2; turn *= k; }
        if (h.fallen) { const f = Math.max(0, h.fallen - j * 0.02); this.v.y -= 7 * f * f; turn += f * (j % 3 - 1) * 2; }
        this.q.setFromAxisAngle(UP, turn); this.m.compose(this.v, this.q, this.s.setScalar(SIZE * (h.from && k < 1 ? 1 + 0.6 * (1 - k) : 1)));
        const b = h.now * (h.fallen ? Math.max(0.15, 1 - h.fallen / 2) : 1);
        if (h.odd.includes(j)) this.c.setRGB(2.2 * b + 0.5, 0.45, 0.8); else this.c.setRGB(b, b, b);
        this.tiles.put(h.text[j] as Base, this.m, this.c);
      }
    }
    this.tiles.done();
  }
}
