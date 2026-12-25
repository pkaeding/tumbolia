import * as THREE from 'three';
import type { Plate } from '../../content/types';
import { InkMaterial, type InkOptions } from '../../engine/ink';

/** An ant one unit long, walking towards +x, feet on y = 0. `leg` holds how each point swings: along, up. */
export function antShape(fine: boolean): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], leg: number[] = [];
  const put = (g: THREE.BufferGeometry) => {
    const n = g.toNonIndexed(), p = n.getAttribute('position'), q = n.getAttribute('normal');
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); leg.push(0, 0); }
  };
  const [a, b] = fine ? [9, 7] : [6, 4];
  const lump = (x: number, y: number, l: number, h: number, w: number, tilt = 0) => put(new THREE.SphereGeometry(1, a, b).rotateZ(Math.PI / 2).scale(l, h, w).rotateZ(tilt).translate(x, y, 0));
  lump(-0.3, 0.22, 0.23, 0.145, 0.155, -0.16); lump(-0.035, 0.2, 0.05, 0.06, 0.05); lump(0.09, 0.21, 0.135, 0.085, 0.08, 0.1); lump(0.33, 0.215, 0.125, 0.1, 0.125, -0.25);
  /** A flat blade from one point to another, seen from above and from the side. */
  const blade = (p: THREE.Vector3, q: THREE.Vector3, w: number, sp: [number, number], sq: [number, number]) => {
    const d = q.clone().sub(p), side = new THREE.Vector3(0, 1, 0).cross(d).normalize().multiplyScalar(w), up = side.clone().cross(d).normalize().multiplyScalar(-w), n = d.clone().cross(side).normalize(); if (n.y < 0) n.negate();
    for (const s of [side, up]) {
      const c = [p.clone().add(s), p.clone().sub(s), q.clone().sub(s.clone().multiplyScalar(0.6)), q.clone().add(s.clone().multiplyScalar(0.6))];
      for (const i of [0, 1, 2, 0, 2, 3]) { const v = c[i]!; pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); leg.push(...(i < 2 ? sp : sq)); }
    }
  };
  for (const z of [-1, 1]) {
    [[0.17, 0.34, 1], [0.09, 0.06, -1], [0.0, -0.28, 1]].forEach(([x, reach, tri]) => {
      const s = tri! * z, hip = new THREE.Vector3(x, 0.19, 0.05 * z), knee = new THREE.Vector3(x! + reach! * 0.42, 0.34, 0.25 * z), foot = new THREE.Vector3(x! + reach!, 0, 0.44 * z);
      blade(hip, knee, 0.017, [0, 0], [s * 0.5, s * 0.3]); blade(knee, foot, 0.014, [s * 0.5, s * 0.3], [s, s]);
    });
    const brow = new THREE.Vector3(0.4, 0.27, 0.05 * z), bend = new THREE.Vector3(0.5, 0.38, 0.17 * z), tip = new THREE.Vector3(0.7, 0.24, 0.2 * z);
    blade(brow, bend, 0.012, [0, 0], [0.15 * z, 0]); blade(bend, tip, 0.012, [0.15 * z, 0], [0.4 * z, 0.3 * z]);
    blade(new THREE.Vector3(0.42, 0.17, 0.06 * z), new THREE.Vector3(0.52, 0.15, 0.015 * z), 0.022, [0, 0], [0, 0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('leg', new THREE.Float32BufferAttribute(leg, 2));
  return g;
}

/** Ink whose legs walk: three feet down while three swing, as ants do. */
export class AntInk extends InkMaterial {
  readonly walk = { value: 0 };
  constructor(plate: Plate, o: InkOptions) { super(plate, o); }
  override onBeforeCompile(s: THREE.WebGLProgramParametersWithUniforms) {
    super.onBeforeCompile(s); s.uniforms.uWalk = this.walk;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 leg; uniform float uWalk;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float beat = uWalk + float(gl_InstanceID) * 2.399;
        transformed.x += leg.x * 0.11 * sin(beat); transformed.y += max(0.0, leg.y * cos(beat)) * 0.07;`);
  }
  override customProgramCacheKey() { return 'ink-ant'; }
}
