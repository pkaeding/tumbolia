import * as THREE from 'three';
import { Garden, lines, threes, type Fruit } from '../../core/garden';
import { remainder } from '../../core/miu';
import { flat, seeThrough } from '../../engine/ink';
import type { Kit } from '../../engine/kit';

const RINGS = 9, SIDES = 6, LEAVES = 11, CELLS = 16, V = THREE.Vector3;
const thick = (depth: number) => 0.075 + 0.3 * 0.6 ** depth;
const pop = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
const size = (f: Fruit) => (f.parent < 0 ? 1.05 : 0.58 + 0.02 * Math.min(14, f.text.length));
interface Shoot { f: Fruit; grown: number; /** 1 while growing, -1 while going back. */ way: number; wait: number; path: THREE.QuadraticBezierCurve3 }

/** Everything that grows: boughs, leaves, fruit and the strings on them. Drawn in a handful of calls. */
export class Tree {
  readonly fruit: THREE.InstancedMesh;
  private shoots = new Map<number, Shoot>();
  private wood: THREE.BufferGeometry; private pos: Float32Array; private nor: Float32Array;
  private leaves: THREE.InstancedMesh; private crowns: THREE.InstancedMesh; private words: THREE.InstancedMesh;
  private ring: THREE.Mesh; private page: HTMLCanvasElement; private print: THREE.CanvasTexture;
  private seen = { value: 0 }; private outside = 0; private reprint = true;
  private colours: [THREE.Color, THREE.Color];
  chosen = 0; pulse = 0;

  constructor(private kit: Kit, readonly garden: Garden) {
    const { plate, scene } = kit, most = garden.most, ink = new THREE.Color(plate.ink), paper = new THREE.Color(plate.paper);
    this.colours = [new THREE.Color(plate.accent), new THREE.Color(plate.second)];
    // Boughs: one mesh with a fixed strip of rings for each fruit.
    const per = (RINGS + 1) * (SIDES + 1), index: number[] = [];
    this.pos = new Float32Array(most * per * 3); this.nor = new Float32Array(most * per * 3);
    for (let s = 0; s < most; s++) for (let r = 0; r < RINGS; r++) for (let k = 0; k < SIDES; k++) { const a = s * per + r * (SIDES + 1) + k, b = a + SIDES + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    this.wood = new THREE.BufferGeometry(); this.wood.setIndex(index);
    this.wood.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.wood.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    this.wood.boundingSphere = new THREE.Sphere(new V(), 60);
    kit.mesh(this.wood, kit.ink({ color: paper.clone().lerp(ink, 0.42), density: 9, round: true }));

    const crowd = (g: THREE.BufferGeometry, m: THREE.Material, n: number, shade = true) => {
      const x = new THREE.InstancedMesh(g, m, n); x.castShadow = x.receiveShadow = shade; x.boundingSphere = new THREE.Sphere(new V(), 60);
      const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) x.setMatrixAt(i, z); scene.add(x); return x;
    };
    const profile = [[0, -1], [0.42, -0.93], [0.78, -0.66], [0.98, -0.2], [0.97, 0.22], [0.76, 0.62], [0.4, 0.86], [0, 0.92]].map(([x, y]) => new THREE.Vector2(x, y));
    this.fruit = crowd(new THREE.LatheGeometry(profile, 18), kit.ink({ color: '#ffffff', round: true, density: 5, glow: 0.45 }), most);
    this.crowns = crowd(new THREE.CylinderGeometry(0.34, 0.12, 0.42, 6, 1, true), kit.ink({ color: paper.clone().lerp(ink, 0.55), density: 8, side: THREE.DoubleSide }), most);
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.42, 0.12, 0.42, 0, 0.02, 1.15, -0.42, 0.12, 0.42, 0, -0.06, 0.5]), 3));
    blade.setIndex([0, 4, 1, 1, 4, 2, 0, 3, 4, 3, 2, 4]); blade.computeVertexNormals();
    this.leaves = crowd(blade, kit.ink({ color: '#ffffff', density: 9, side: THREE.DoubleSide }), most * LEAVES);
    const pale = paper.clone().lerp(ink, 0.08), deep = paper.clone().lerp(ink, 0.36), c = new THREE.Color();
    for (let i = 0; i < most * LEAVES; i++) this.leaves.setColorAt(i, c.copy(pale).lerp(deep, (i * 0.618) % 1));
    for (let i = 0; i < most; i++) this.fruit.setColorAt(i, this.colours[0]);

    // Words: red holds the string, green its I's in threes, blue what is left over.
    this.page = document.createElement('canvas'); this.page.width = this.page.height = kit.quality.name === 'low' ? 1024 : 2048;
    this.print = new THREE.CanvasTexture(this.page); this.print.anisotropy = 4; this.print.flipY = false;
    const label = seeThrough(new THREE.ShaderMaterial({
      fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tPage: { value: this.print }, uInk: { value: ink }, uOver: { value: new THREE.Color('#fffaf0') }, uOut: this.seen },
      vertexShader: /* glsl */`varying vec2 vAt; varying float vSeen;
        #include <fog_pars_vertex>
        void main(){
          float s = length(instanceMatrix[0].xyz), id = float(gl_InstanceID); vec2 cell = vec2(mod(id, ${CELLS}.0), floor(id / ${CELLS}.0));
          vAt = (cell + vec2(uv.x, 1.0 - uv.y)) / ${CELLS}.0;
          vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          mvPosition.xyz += normalize(-mvPosition.xyz) * s * 1.02; mvPosition.xy += position.xy * s * 1.5;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`varying vec2 vAt; uniform sampler2D tPage; uniform vec3 uInk, uOver; uniform float uOut;
        #include <fog_pars_fragment>
        void main(){
          vec4 t = texture2D(tPage, vAt); float a = mix(t.r, max(t.g, t.b), uOut); if (a < 0.02) discard;
          gl_FragColor = vec4(mix(uInk, uOver, uOut * step(t.g, t.b)), a);
          #include <fog_fragment>
        }`,
    }), 1);
    this.words = crowd(new THREE.PlaneGeometry(1, 1), label, most, false); this.words.renderOrder = 5;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.36, 40), flat(plate.ink, 0.9)); this.ring.renderOrder = 6; scene.add(this.ring);

    for (const f of garden.fruits.values()) this.add(f, 0, true);
    void document.fonts.load('40px "Courier Prime"').then(() => { this.write(); });
  }

  add(f: Fruit, wait = 0, done = this.kit.calm) {
    const from = f.parent < 0 ? new V(...f.p) : new V(...this.garden.get(f.parent).p), to = new V(...f.p), L = from.distanceTo(to);
    const before = f.parent < 0 ? new V(0, 1, 0) : new V(...this.garden.get(f.parent).heading), bend = from.clone().addScaledVector(before, L * 0.42).lerp(to, 0.18); bend.y += L * 0.08;
    const s: Shoot = { f, grown: done ? 1 : 0, way: 1, wait, path: new THREE.QuadraticBezierCurve3(from, bend, to) };
    this.shoots.set(f.id, s); this.fruit.setColorAt(f.id, this.colours[remainder(f.text) === 1 ? 0 : 1]); this.fruit.instanceColor!.needsUpdate = true;
    this.stamp(f); this.pose(s); this.reprint = true;
  }
  drop(f: Fruit) { const s = this.shoots.get(f.id); if (s) { s.way = -1; s.wait = 0; if (this.kit.calm) { s.grown = 0; this.pose(s); } } }
  /** True while a fruit's place is still being given up. */
  get busy() { for (const s of this.shoots.values()) if (s.way < 0 && s.grown > 0) return true; return false; }
  /** Show the I's in threes on every fruit, instead of its string. */
  reveal(on: boolean) { this.outside = on ? 1 : 0; }
  get revealed() { return this.outside === 1; }

  private write() { this.page.getContext('2d')!.clearRect(0, 0, this.page.width, this.page.height); for (const f of this.garden.fruits.values()) this.stamp(f); this.reprint = true; }
  private stamp(f: Fruit) {
    const g = this.page.getContext('2d')!, w = this.page.width / CELLS, x = (f.id % CELLS) * w, y = Math.floor(f.id / CELLS) * w;
    g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(x, y, w, w);
    g.globalCompositeOperation = 'lighter'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const rows = lines(f.text), wide = rows[0]!.length, px = Math.min((w * 0.9) / (wide * 0.6), (w * 0.86) / (rows.length * 0.92), w * 0.44);
    g.font = `${px}px "Courier Prime", monospace`; g.fillStyle = '#f00'; g.strokeStyle = '#f00'; g.lineWidth = px * 0.045;
    // The last row starts under the first letter, as writing does.
    rows.forEach((r, i) => { const at: [string, number, number] = [r.padEnd(wide, ' '), x + w / 2, y + w / 2 + (i - (rows.length - 1) / 2) * px * 0.92 + px * 0.07]; g.fillText(...at); g.strokeText(...at); });
    const t = threes(f.text), h = Math.min(w * 0.3, (w * 0.86) / t.length), gap = Math.min(w * 0.18, h * 0.62);
    t.forEach((n, i) => { g.fillStyle = n === 3 ? '#0f0' : '#00f'; for (let k = 0; k < n; k++) g.fillRect(x + w / 2 + (k - (n - 1) / 2) * gap - h * 0.1, y + w / 2 + (i - t.length / 2) * h + h * 0.1, h * 0.2, h * 0.8); });
    g.restore();
  }

  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private a = new V(); private b = new V(); private n1 = new V(); private n2 = new V(); private o = new THREE.Object3D();
  private pose(s: Shoot) {
    const { f, path } = s, per = (RINGS + 1) * (SIDES + 1), long = Math.min(1, s.grown / 0.72), r0 = thick(f.depth - 1), r1 = thick(f.depth);
    if (f.parent >= 0) {
      for (let r = 0; r <= RINGS; r++) {
        const t = (r / RINGS) * long, p = path.getPoint(t, this.a), d = path.getTangent(t, this.b);
        this.n1.set(d.y, -d.x, 0.31).cross(d).normalize(); this.n2.crossVectors(d, this.n1);
        const w = long <= 0 ? 0 : (r0 + (r1 - r0) * t) * Math.min(1, (long - t) * 3 + 0.25) * Math.min(1, 0.35 + s.grown);
        for (let k = 0; k <= SIDES; k++) {
          const a = (k / SIDES) * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), i = (f.id * per + r * (SIDES + 1) + k) * 3;
          for (const [j, ax] of (['x', 'y', 'z'] as const).entries()) { const n = this.n1[ax] * c + this.n2[ax] * e; this.nor[i + j] = n; this.pos[i + j] = p[ax] + n * w; }
        }
      }
      for (let k = 0; k < LEAVES; k++) {
        const t = 0.25 + (0.72 * (k + 0.5)) / LEAVES, i = f.id * LEAVES + k, a = i * 2.4, big = Math.min(1, Math.max(0, (long - t) * 5)) * (0.6 + 0.4 * ((i * 0.37) % 1));
        path.getPoint(t, this.o.position); path.getTangent(t, this.b); this.n1.set(Math.cos(a), Math.sin(a * 1.7) * 0.6 + 0.35, Math.sin(a)).addScaledVector(this.b, 0.4).normalize();
        this.o.position.addScaledVector(this.n1, thick(f.depth) * 0.7); this.b.copy(this.o.position).add(this.n1); this.o.lookAt(this.b); this.o.scale.setScalar(Math.max(1e-4, big)); this.o.updateMatrix(); this.leaves.setMatrixAt(i, this.o.matrix);
      }
    }
    const big = Math.max(1e-4, size(f) * pop((s.grown - 0.6) / 0.4));
    this.m.compose(this.a.set(...f.p), this.q.identity(), this.b.setScalar(big)); this.fruit.setMatrixAt(f.id, this.m); this.words.setMatrixAt(f.id, this.m);
    this.a.y += big * 0.98; this.m.setPosition(this.a); this.crowns.setMatrixAt(f.id, this.m);
    for (const x of [this.fruit, this.words, this.crowns, this.leaves]) x.instanceMatrix.needsUpdate = true;
    this.wood.attributes.position!.needsUpdate = this.wood.attributes.normal!.needsUpdate = true;
  }

  update(dt: number) {
    for (const [id, s] of this.shoots) {
      if (s.way > 0 && s.grown >= 1) continue;
      if ((s.wait -= dt) > 0) continue;
      s.grown = Math.min(1, Math.max(0, s.grown + dt * s.way * (s.way > 0 ? 1.05 : 2)));
      this.pose(s); if (s.way < 0 && s.grown === 0 && !this.garden.fruits.has(id)) this.shoots.delete(id);
    }
    if (this.reprint) { this.print.needsUpdate = true; this.reprint = false; }
    this.seen.value = this.kit.calm ? this.outside : this.seen.value + (this.outside - this.seen.value) * (1 - Math.exp(-dt * 3));
    const f = this.garden.fruits.get(this.chosen); this.ring.visible = !!f;
    if (f) { this.pulse *= Math.exp(-dt * 3); this.ring.position.set(...f.p); this.ring.quaternion.copy(this.kit.camera.quaternion); this.ring.scale.setScalar(size(f) * (1 + this.pulse * 0.5)); }
  }
}
