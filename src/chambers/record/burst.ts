import * as THREE from 'three';
import type { Kit } from '../../engine/kit';
import { InkMaterial, type InkOptions } from '../../engine/ink';
import type { Plate } from '../../content/types';

/** Shared by everything that can break: how far apart it is, how hard each part shakes, and the time. */
export interface Force { spread: { value: number }; shake: { value: number[] }; time: { value: number }; hot: { value: THREE.Color } }
export const force = (hot: string): Force => ({ spread: { value: 0 }, shake: { value: [0, 0, 0, 0, 0, 0] }, time: { value: 0 }, hot: { value: new THREE.Color(hot) } });

/** Ink for things made of pieces. Each piece flies on its own path, and shakes with the part it belongs to. */
export class BrittleInk extends InkMaterial {
  constructor(plate: Plate, private force: Force, o: InkOptions) { super(plate, { ...o, vertexColors: true, side: THREE.DoubleSide, color: '#ffffff' }); }
  override onBeforeCompile(s: THREE.WebGLProgramParametersWithUniforms) {
    super.onBeforeCompile(s);
    Object.assign(s.uniforms, { uSpread: this.force.spread, uShake: this.force.shake, uTime: this.force.time, uHotInk: this.force.hot });
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
        attribute vec3 aMid, aFly, aSpin; attribute float aPart; uniform float uSpread, uTime, uShake[6]; varying float vHeat;
        vec3 spun(vec3 v, vec3 s) { float a = length(s); if (a < 1e-4) return v; vec3 k = s / a; return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a)); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = spun(objectNormal, aSpin * uSpread);')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        float shook = uShake[int(aPart + 0.5)]; vHeat = shook;
        transformed += vec3(sin(uTime * 23.0 + position.y * 1.7), sin(uTime * 26.0 + position.x * 1.9 + position.z), sin(uTime * 21.0 + position.x * 1.5 + 2.0)) * shook * shook * 0.36;
        transformed = aMid + spun(transformed - aMid, aSpin * uSpread) + aFly * uSpread;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHeat; uniform vec3 uHotInk;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uHotInk * 1.25, clamp(vHeat * vHeat * 0.62, 0.0, 0.62));\n#include <opaque_fragment>');
  }
  override customProgramCacheKey() { return 'ink-brittle'; }
}

const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Collects shapes, then breaks them up into pieces about `cell` across. */
export class Pieces {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private mid: number[] = []; private fly: number[] = []; private spin: number[] = []; private part: number[] = [];
  private count = 0;
  constructor(private centre: THREE.Vector3, private power = 1) {}
  /** Without a colour, the shape's own colours are used. */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, colour: THREE.ColorRepresentation | null, part: number, cell = 1.1): this {
    const own = g.index ? g.toNonIndexed() : g.clone(); if (m) own.applyMatrix4(m);
    const p = own.getAttribute('position'), n = own.getAttribute('normal'), tris = p.count / 3, groups = new Map<string, number[]>(), v = new THREE.Vector3(), fixed = colour === null ? null : new THREE.Color(colour), dyed = own.getAttribute('color'), dye = new THREE.Color();
    for (let t = 0; t < tris; t++) {
      v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3(p.getX(t * 3 + k), p.getY(t * 3 + k), p.getZ(t * 3 + k))); v.divideScalar(3);
      const key = `${Math.floor(v.x / cell + 0.37)},${Math.floor(v.y / cell + 0.21)},${Math.floor(v.z / cell + 0.45)}`, list = groups.get(key); if (list) list.push(t); else groups.set(key, [t]);
    }
    for (const list of groups.values()) {
      const id = this.count++, c = new THREE.Vector3();
      for (const t of list) for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(p, t * 3 + k)); c.divideScalar(list.length * 3);
      const away = c.clone().sub(this.centre), d = Math.max(0.6, away.length()); away.divideScalar(d);
      const f = away.multiplyScalar(this.power * (3.4 + 5.2 * rnd(id, 1)) * (1.25 - Math.min(0.7, d * 0.05))).add(new THREE.Vector3(rnd(id, 2) - 0.5, rnd(id, 3) - 0.3, rnd(id, 4) - 0.35).multiplyScalar(2.6 * this.power)); f.y *= 0.6;
      const s = new THREE.Vector3(rnd(id, 5) - 0.5, rnd(id, 6) - 0.5, rnd(id, 7) - 0.5).multiplyScalar(7);
      for (const t of list) for (let k = 0; k < 3; k++) {
        const i = t * 3 + k; v.fromBufferAttribute(p, i); this.pos.push(v.x, v.y, v.z); this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
        const q = fixed ?? dye.fromBufferAttribute(dyed as THREE.BufferAttribute, i); this.col.push(q.r, q.g, q.b);
        this.mid.push(c.x, c.y, c.z); this.fly.push(f.x, f.y, f.z); this.spin.push(s.x, s.y, s.z); this.part.push(part);
      }
    }
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry(), set = (k: string, a: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', this.pos, 3); set('normal', this.nor, 3); set('color', this.col, 3); set('aMid', this.mid, 3); set('aFly', this.fly, 3); set('aSpin', this.spin, 3); set('aPart', this.part, 1);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); return g;
  }
}
/** A place, a turn and a size, as a matrix. */
export const put = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
/** A mesh whose shape can be swapped. */
export function brittle(kit: Kit, m: BrittleInk, to?: THREE.Object3D) { const x = kit.mesh(new THREE.BufferGeometry(), m, to); x.frustumCulled = false; return { mesh: x, set(g: THREE.BufferGeometry) { x.geometry.dispose(); x.geometry = g; } }; }
