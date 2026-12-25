import * as THREE from 'three';
import { CODONS } from '../../core/godel';
import type { Kit } from '../../engine/kit';

const N = 192, OUT = 14.6, IN = 7.6;
/** A sentence as the marks cut into a wheel: the sign, and what it becomes under water. */
export interface Mark { up: string; down: string }
export const marks = (s: string): Mark[] => [...s].map((c) => ({ up: c, down: CODONS[c] ?? '···' }));

interface Wheel { g: THREE.Group; body: THREE.BufferGeometry; face: THREE.BufferGeometry; cells: number; way: number; from: number; to: number; k: number; beat: number; wide: { r0: number; r1: number }; goal: { r0: number; r1: number }; glow: { value: number } }

/** The great wheels. Above the water a wheel's face shows signs, and below it their numbers. */
export class Wheels {
  readonly all: Wheel[] = [];
  /** 0 is a slow clock. 1 is everything rushing round to meet at the top. */
  rush = 0;
  constructor(private kit: Kit) {}

  add(text: Mark[], colour: THREE.ColorRepresentation, instant = false) {
    const { kit } = this, { plate } = kit, i = this.all.length, g = new THREE.Group(); kit.scene.add(g);
    const pattern = [...text, { up: '', down: '' }, { up: '✦', down: '' }, { up: '', down: '' }], times = Math.max(1, Math.round(66 / pattern.length)), cells = pattern.length * times;
    const body = new THREE.BufferGeometry(), face = new THREE.BufferGeometry();
    const dim = new THREE.Color(plate.paper).lerp(new THREE.Color('#4b5688'), 0.2 + 0.14 * (i % 2)), line = dim.clone().lerp(new THREE.Color(colour), 0.13);
    kit.mesh(body, kit.ink({ color: dim, line, density: 6, glow: 0.35 }), g);

    const w = 96, h = 104, page = document.createElement('canvas'); page.width = Math.min(4096, pattern.length * w); page.height = h * 2;
    const cw = page.width / pattern.length, tex = new THREE.CanvasTexture(page); tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping; tex.flipY = false;
    const write = () => {
      const c = page.getContext('2d')!; c.clearRect(0, 0, page.width, page.height); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      pattern.forEach((m, k) => { for (const [s, y, size] of [[m.up, h * 0.5, m.up.length > 2 ? 34 : 84], [m.down, h * 1.5, 52]] as const) { c.font = `${size * Math.min(1, cw / 84)}px "Courier Prime", monospace`; c.lineWidth = 2; c.fillText(s, (k + 0.5) * cw, y + 5); c.strokeText(s, (k + 0.5) * cw, y + 5); } });
      tex.needsUpdate = true;
    };
    write(); void document.fonts.load('50px "Courier Prime"').then(write);
    const glow = { value: 0 };
    const cut = new THREE.ShaderMaterial({
      fog: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tPage: { value: tex }, uUp: { value: new THREE.Color(colour) }, uDown: { value: new THREE.Color(plate.accent) }, uN: { value: pattern.length }, uTimes: { value: times }, uGlow: glow },
      vertexShader: /* glsl */`varying vec2 vAt; varying float vY;
        #include <fog_pars_vertex>
        void main(){ vAt = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`varying vec2 vAt; varying float vY; uniform sampler2D tPage; uniform vec3 uUp, uDown; uniform float uN, uTimes, uGlow;
        #include <fog_pars_fragment>
        void main(){
          // One cell of the pattern: upright above the water, turned to be read below it.
          float c = vAt.x * uN * uTimes, i = floor(c), f = c - i; bool under = vY < 0.0;
          vec2 p = under ? vec2(1.0 - f, vAt.y) : vec2(f, 1.0 - vAt.y);
          vec2 at = vec2((mod(i, uN) + p.x) / uN, (p.y + (under ? 1.0 : 0.0)) * 0.5), dx = dFdx(vec2(vAt.x * uTimes, vAt.y * 0.5)), dy = dFdy(vec2(vAt.x * uTimes, vAt.y * 0.5));
          float a = p.y < 0.02 || p.y > 0.98 ? 0.0 : textureGrad(tPage, at, dx, dy).a;
          float near = exp(-abs(vY) * 2.2);
          vec3 col = mix(under ? uDown : uUp, vec3(1.0), near * 0.6 + uGlow * 0.3);
          gl_FragColor = vec4(col, a * min(1.0, 0.86 + near + uGlow));
          #include <fog_fragment>
        }`,
    });
    const letters = new THREE.Mesh(face, cut); letters.renderOrder = 2; g.add(letters);
    const wheel: Wheel = { g, body, face, cells, way: i % 2 ? 1 : -1, from: i * 0.7, to: i * 0.7, k: 1, beat: 1 + i * 0.63, wide: { r0: OUT + 3, r1: OUT + 3.1 }, goal: { r0: 1, r1: 2 }, glow };
    this.all.push(wheel); this.settle(instant); glow.value = instant ? 0 : 1; return wheel;
  }
  /** Give every wheel its share of the room between the sentence and the dark. */
  private settle(instant: boolean) {
    const n = this.all.length, q = (IN / OUT) ** (1 / n);
    this.all.forEach((w, i) => {
      const r1 = OUT * q ** (n - 1 - i), r0 = r1 * (q + (1 - q) * 0.2); w.goal = { r0, r1: r1 * (1 - 0.02) }; w.g.position.z = -0.6 - i * (5.4 / n);
      if (instant) w.wide = { ...w.goal }; this.shape(w);
    });
  }
  /** Teeth, faces and glyph band for a wheel of this size. */
  private shape(w: Wheel) {
    const { r0, r1 } = w.wide, deep = 0.32, tooth = Math.min(0.28, (r1 - r0) * 0.22), pos: number[] = [], nor: number[] = [], id: number[] = [], fp: number[] = [], uv: number[] = [], fi: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[], n: number[]) => { const k = pos.length / 3; pos.push(...a, ...b, ...c, ...d); nor.push(...n, ...n, ...n, ...n); id.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2, b = ((k + 1) / N) * Math.PI * 2, out = r1 + (k % 2 ? tooth : 0), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), m = (a + b) / 2;
      quad([ca * r0, sa * r0, 0], [ca * r1, sa * r1, 0], [cb * r1, sb * r1, 0], [cb * r0, sb * r0, 0], [0, 0, 1]);
      if (k % 2) quad([ca * r1, sa * r1, 0], [ca * out, sa * out, 0], [cb * out, sb * out, 0], [cb * r1, sb * r1, 0], [0, 0, 1]);
      quad([ca * out, sa * out, 0], [ca * out, sa * out, -deep], [cb * out, sb * out, -deep], [cb * out, sb * out, 0], [Math.cos(m), Math.sin(m), 0]);
      quad([cb * r0, sb * r0, 0], [cb * r0, sb * r0, -deep], [ca * r0, sa * r0, -deep], [ca * r0, sa * r0, 0], [-Math.cos(m), -Math.sin(m), 0]);
      if (k % 2) for (const [c, s, e] of [[ca, sa, -1], [cb, sb, 1]] as const) { const n = [-s * e, c * e, 0], p = [c * r1, s * r1, 0], q = [c * out, s * out, 0], P = [c * r1, s * r1, -deep], Q = [c * out, s * out, -deep]; if (e < 0) quad(p, P, Q, q, n); else quad(q, Q, P, p, n); }
    }
    const pad = (r1 - r0) * 0.13;
    for (let k = 0; k <= N; k++) { const a = Math.PI / 2 - (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); fp.push(c * (r0 + pad), s * (r0 + pad), 0.03, c * (r1 - pad), s * (r1 - pad), 0.03); uv.push(k / N, 0, k / N, 1); if (k < N) { const j = k * 2; fi.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); } }
    const set = (g: THREE.BufferGeometry, name: string, d: number[], n: number) => { const old = g.getAttribute(name) as THREE.BufferAttribute | undefined; if (old && old.array.length === d.length) { old.array.set(d); old.needsUpdate = true; } else g.setAttribute(name, new THREE.Float32BufferAttribute(d, n)); };
    set(w.body, 'position', pos, 3); set(w.body, 'normal', nor, 3); if (!w.body.index) w.body.setIndex(id);
    set(w.face, 'position', fp, 3); set(w.face, 'uv', uv, 2); if (!w.face.index) w.face.setIndex(fi);
    w.body.boundingSphere = w.face.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r1 + 1);
  }
  /** Take away all but the first n. */
  trim(n: number) { for (const w of this.all.splice(n)) { w.g.removeFromParent(); w.body.dispose(); w.face.dispose(); } this.settle(false); }

  update(dt: number, calm: boolean) {
    this.rush *= Math.exp(-dt * 0.9); if (this.rush < 0.01) this.rush = 0;
    for (const w of this.all) {
      const far = Math.abs(w.goal.r1 - w.wide.r1) + Math.abs(w.goal.r0 - w.wide.r0);
      if (far > 1e-3) { const k = calm ? 1 : 1 - Math.exp(-dt * 2.6); w.wide.r0 += (w.goal.r0 - w.wide.r0) * k; w.wide.r1 += (w.goal.r1 - w.wide.r1) * k; this.shape(w); }
      w.glow.value *= Math.exp(-dt * 0.8);
      if (calm) { w.g.rotation.z = w.to; continue; }
      // One sign at a time, like a clock.
      w.beat -= dt; if (w.beat <= 0) { w.beat += 2.6; w.from = w.to; w.to += (w.way * Math.PI * 2) / w.cells; w.k = 0; }
      w.k = Math.min(1, w.k + dt * 1.7); const e = w.k < 1 ? 1 - (1 - w.k) ** 3 * Math.cos(w.k * 7) : 1;
      if (this.rush) { const d = w.way * this.rush * dt * 1.6; w.from += d; w.to += d; }
      w.g.rotation.z = w.from + (w.to - w.from) * e;
    }
  }
}
