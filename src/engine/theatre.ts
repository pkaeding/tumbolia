import * as THREE from 'three';
import { CHAMBERS } from '../content/order';
import { TUMBOLIA } from '../content/tumbolia';
import { RADIUS, type Chamber } from '../content/types';
import type { Sound } from '../audio/sound';
import { InkMaterial } from './ink';
import { clamp, ease, eye, HOME, mix, nearest, rail, split, type Rail, type View } from './journey';
import { QUALITIES, type Build, type Kit, type Live, type Quality, type Touch } from './kit';
import { domeMaterial, printPass, screenPass, skinMaterial } from './passes';

const builders = import.meta.glob<{ build: Build }>('../chambers/*/index.ts');
const N = CHAMBERS.length;
const IDLE = { yaw: 0, pitch: 0 };
const at = (i: number) => ((i % N) + N) % N;
const railOf = (c: Chamber): Rail => ({ seed: c.seed, seedRadius: c.seedRadius, radius: RADIUS, home: c.home });

interface Room {
  chamber: Chamber; scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight;
  skin: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  live: Live | null; haze: [number, number]; taps: Map<THREE.Object3D, (t: Touch) => void>; ready: boolean; /** Its code could not be fetched. */ failed?: boolean;
}
interface Level { raw: THREE.WebGLRenderTarget; done: THREE.WebGLRenderTarget }

export interface Hooks {
  sound: Sound; calm: boolean;
  say(text: string): void; letGo(what: string): void; secret(text: string, chamber: string): void;
  /** The visitor is now in this chamber. */
  arrive(chamber: number, lap: number): void;
  /** Into Tumbolia, or out of it. */
  drift(into: boolean): void;
  /** The picture cannot be mended from here: the page has to be loaded afresh. */
  stuck(): void;
}

export class Theatre {
  readonly renderer: THREE.WebGLRenderer;
  quality: Quality;
  depth: number;
  /** Where the journey is heading. Scrolling and the map both move this. */
  goal: number;
  private pace = 1;
  private turn = { yaw: 0, pitch: 0 };
  private spin = { yaw: 0, pitch: 0 };
  private rooms: (Room | undefined)[] = [];
  private levels: Level[] = [];
  private print = printPass();
  private screen = screenPass();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.print);
  private flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private size = new THREE.Vector2(1, 1);
  private shift = { x: 0, y: 0 };
  private shiftGoal = { x: 0, y: 0 };
  private clock = 0;
  private current = -1;
  private special: { view: View; weight: number; on: boolean; released?: () => void } | null = null;
  private slow = 0;
  private held = false;
  private hot: Room | null = null;
  readonly fixedQuality: boolean;
  frames = 0;

  constructor(private canvas: HTMLCanvasElement, private hooks: Hooks, q: Quality['name'] | null, start: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.fixedQuality = q !== null;
    const small = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) < 6;
    this.quality = QUALITIES[q ?? (small ? 'medium' : 'high')];
    this.quad.frustumCulled = false;
    this.depth = this.goal = start;
    this.resize();
    addEventListener('resize', () => this.resize());
    // A sleeping computer may take the graphics card away. three.js draws everything again if it is given back.
    canvas.addEventListener('webglcontextlost', () => { this.blind = 0; });
    canvas.addEventListener('webglcontextrestored', () => { this.blind = null; for (const r of this.rooms) if (r) r.sun.shadow.needsUpdate = true; this.resize(); });
  }
  /** Seconds in view with no graphics card, or null if all is well. */
  private blind: number | null = null;
  /** Is there anything to see? Nobody should be able to touch what is not shown. */
  get dark() { return this.blind !== null || this.shut > 0.6; }

  // --- rooms ---------------------------------------------------------------
  private room(i: number): Room { return (this.rooms[i] ??= this.make(CHAMBERS[i]!, CHAMBERS[at(i + 1)]!)); }
  private make(chamber: Chamber, next: Chamber): Room {
    const p = chamber.plate;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    scene.fog = new THREE.Fog(p.paper, 40, 120);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), domeMaterial(p));
    dome.frustumCulled = false; dome.renderOrder = -100; scene.add(dome);
    const sun = new THREE.DirectionalLight('#ffffff', Math.PI * (p.dark ? 0.95 : 0.9));
    sun.position.set(14, 26, 12); sun.castShadow = this.quality.shadow > 0;
    if (this.quality.shadow) {
      sun.shadow.mapSize.setScalar(this.quality.shadow); sun.shadow.normalBias = 0.05;
      Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 });
    }
    scene.add(sun, sun.target, new THREE.AmbientLight('#ffffff', Math.PI * (p.dark ? 0.12 : 0.24)));
    const skin = new THREE.Mesh(new THREE.SphereGeometry(chamber.seedRadius, 64, 40), skinMaterial(p, next.plate));
    skin.position.set(...chamber.seed); scene.add(skin);
    const room: Room = { chamber, scene, camera, sun, skin, live: null, haze: [38, 118], taps: new Map(), ready: false };
    room.taps.set(skin, () => this.inward());
    this.fill(room).catch((e) => { console.warn('Could not load', chamber.id, e); room.failed = true; });
    return room;
  }
  private async fill(room: Room) {
    const load = builders[`../chambers/${room.chamber.id}/index.ts`];
    if (load) {
      const { build } = await load();
      const kit: Kit = {
        chamber: room.chamber, plate: room.chamber.plate, scene: room.scene, sun: room.sun, quality: this.quality,
        calm: this.hooks.calm, sound: this.hooks.sound, camera: room.camera,
        ink: (o) => new InkMaterial(room.chamber.plate, o),
        mesh: (g, m, to = room.scene) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; to.add(x); return x; },
        tap: (o, fn) => { room.taps.set(o, fn); },
        look: (v, released) => { if (this.now === room) this.look(v, released); },
        haze: (a, b) => { room.haze = [a, b]; },
        say: this.hooks.say, secret: (t) => this.hooks.secret(t, room.chamber.id), letGo: this.hooks.letGo,
      };
      room.live = build(kit);
    }
    room.ready = true;
    room.sun.shadow.needsUpdate = true;
    if (this.now === room) this.onReady?.();
  }
  /** Called when the chamber the visitor is in has finished building. */
  onReady: (() => void) | null = null;
  private get now() { return this.elsewhere ?? this.rooms[this.current]; }
  get here(): Live | null { return this.now?.live ?? null; }
  get ready() { return !!this.now?.ready; }

  // --- Tumbolia, which is not on the way to anywhere ------------------------
  private elsewhere: Room | null = null;
  private lost: Room | null = null;
  private shut = 0;
  private wanted: boolean | null = null;
  get away() { return this.elsewhere !== null; }
  /** Dim the world, and open it again in Tumbolia, or back where the visitor was. */
  slip(into: boolean) { this.wanted = into === this.away ? null : into; }
  /** Fetch the other chambers while there is nothing better to do, so that a new edition of the site, or a lost connection, finds them here already. */
  async stock() { for (const load of Object.values(builders)) await load().catch(() => {}); }
  private slipping(dt: number) {
    if (this.wanted) {
      // Never dim the world before there is somewhere to go.
      this.lost ??= this.make(TUMBOLIA, CHAMBERS[0]!);
      if (this.lost.failed) { this.lost = null; this.wanted = null; this.hooks.say('The way is shut just now. Load the page again, and it may open.'); } else if (!this.lost.ready) return;
    }
    if (this.wanted === null) { this.shut = Math.max(0, this.shut - dt / 2.4); return; }
    this.shut = Math.min(1, this.shut + dt / (this.wanted ? 3.2 : 1.1));
    if (this.shut < 1) return;
    this.now?.live?.leave?.();
    this.elsewhere = this.wanted ? this.lost : null; this.wanted = null; this.special = null;
    this.turn = { yaw: 0, pitch: 0 }; this.goal = this.depth;
    if (this.elsewhere) { this.elsewhere.skin.visible = false; this.elsewhere.taps.delete(this.elsewhere.skin); this.hooks.drift(true); }
    else { this.hooks.drift(false); this.hooks.arrive(this.current, split(this.depth, N).lap); }
    this.onReady?.();
  }

  // --- moving --------------------------------------------------------------
  scroll(by: number) { if (this.away) { this.slip(false); return; } this.look(null); this.pace = 1; this.goal = clamp(this.goal + by, this.depth - 0.9, this.depth + 0.9); }
  go(depth: number) { this.slip(false); this.look(null); this.goal = depth; this.pace = Math.max(1, Math.abs(depth - this.depth) * 0.75); }
  inward() { this.go(Math.floor(this.depth - HOME + 1e-3) + 1 + HOME); }
  outward() { this.go(Math.ceil(this.depth - HOME - 1e-3) - 1 + HOME); }
  look(v: View | null, released?: () => void) {
    if (v) this.special = { view: v, weight: this.special?.weight ?? 0, on: true, released };
    else if (this.special?.on) { this.special.on = false; this.special.released?.(); }
  }
  hold(on: boolean) { this.held = on; if (on) this.spin.yaw = this.spin.pitch = 0; }
  drag(dx: number, dy: number) {
    const k = 2.6 / Math.min(this.canvas.clientWidth, this.canvas.clientHeight);
    this.turn.yaw -= dx * k; this.turn.pitch += dy * k;
    this.spin.yaw = -dx * k; this.spin.pitch = dy * k;
  }
  /** Straighten up: undo any looking around. */
  settle() { this.turn.yaw = nearest(0, this.turn.yaw) === 0 ? this.turn.yaw : this.turn.yaw - nearest(0, this.turn.yaw); this.settling = true; }
  private settling = false;
  get turned() { return Math.abs(this.turn.yaw) + Math.abs(this.turn.pitch); }
  /** Move the picture aside for a panel. In shares of the screen: +x moves it right, +y moves it up. */
  aside(x: number, y: number) { this.shiftGoal = { x, y }; }

  private step(dt: number) {
    const before = this.depth, far = this.goal - this.depth, most = 0.42 * this.pace;
    const v = Math.sign(far) * Math.min(Math.abs(far) * 2.6, most);
    this.depth = Math.abs(far) < 2e-4 ? this.goal : this.depth + v * dt;
    const moved = Math.abs(this.depth - before);
    if (!this.held) { this.turn.yaw += this.spin.yaw; this.turn.pitch += this.spin.pitch; }
    const slow = Math.exp(-dt * 6); this.spin.yaw *= slow; this.spin.pitch *= slow;
    const calmDown = Math.exp(-moved * 6 - (this.settling ? dt * 4 : 0)); this.turn.yaw *= calmDown; this.turn.pitch *= calmDown;
    if (this.held || this.turned < 1e-3) this.settling = false;
    const s = this.special;
    if (s) { s.weight = clamp(s.weight + (s.on ? dt : -dt) * 0.9); if (!s.on && s.weight === 0) this.special = null; }
    for (const k of ['x', 'y'] as const) this.shift[k] += (this.shiftGoal[k] - this.shift[k]) * (1 - Math.exp(-dt * 4));
  }
  private view(chamber: number, u: number): View {
    return this.orbit(rail(railOf(CHAMBERS[chamber]!), u, CHAMBERS[at(chamber - 1)]?.home ?? IDLE));
  }
  private orbit(v: View): View {
    if (this.special) {
      const w = ease(this.special.weight), s = this.special.view;
      v = {
        focus: [mix(v.focus[0], s.focus[0], w), mix(v.focus[1], s.focus[1], w), mix(v.focus[2], s.focus[2], w)],
        yaw: mix(v.yaw, nearest(s.yaw, v.yaw), w), pitch: mix(v.pitch, s.pitch, w),
        dist: Math.exp(mix(Math.log(v.dist), Math.log(s.dist), w)),
      };
    }
    this.turn.pitch = clamp(this.turn.pitch, -1.45 - v.pitch, 1.45 - v.pitch);
    return { ...v, yaw: v.yaw + this.turn.yaw, pitch: v.pitch + this.turn.pitch };
  }

  // --- drawing -------------------------------------------------------------
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const px = Math.min(this.quality.pixels, Math.max(devicePixelRatio, this.quality.name === 'high' ? 1.5 : 0.75));
    this.renderer.setPixelRatio(px); this.renderer.setSize(w, h, false);
    this.renderer.getDrawingBufferSize(this.size);
    for (const l of this.levels) { l.raw.depthTexture?.dispose(); l.raw.dispose(); l.done.dispose(); }
    this.levels = [1, 1, 0.5].map((k) => {
      const W = Math.max(2, Math.round(this.size.x * k)), H = Math.max(2, Math.round(this.size.y * k));
      const raw = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: k === 1 ? this.quality.samples : 0 });
      raw.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
      return { raw, done: new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }) };
    });
  }
  setQuality(q: Quality) { this.quality = q; for (const r of this.rooms) if (r && !q.shadow) r.sun.castShadow = false; this.resize(); }

  private aim(room: Room, pos: THREE.Vector3, quat: THREE.Quaternion) {
    const c = room.camera, w = this.size.x, h = this.size.y, aspect = w / h;
    c.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * Math.max(1, 1.25 / aspect)));
    c.aspect = aspect; c.position.copy(pos); c.quaternion.copy(quat);
    const d = pos.length();
    // Come as close to the seed's skin as the eye does, or its front is cut away just before the crossing.
    const gap = pos.distanceTo(room.skin.position) - room.chamber.seedRadius;
    c.near = Math.max(0.002, Math.min(0.05, gap * 0.4), (d - RADIUS) * 0.6); c.far = d + RADIUS * 3;
    c.setViewOffset(w, h, -this.shift.x * w, this.shift.y * h, w, h);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    const fog = room.scene.fog as THREE.Fog, back = Math.max(0, d - RADIUS);
    fog.near = back + room.haze[0]; fog.far = back + room.haze[1];
  }
  private draw(level: number, room: Room, i: number, pos: THREE.Vector3, quat: THREE.Quaternion) {
    const L = this.levels[level]!, c = room.chamber, r = this.renderer;
    this.aim(room, pos, quat);
    const seed = room.skin.position, k = RADIUS / c.seedRadius, u = room.skin.material.uniforms;
    const inner = pos.clone().sub(seed).multiplyScalar(k), gap = inner.length() / RADIUS;
    // Draw the inside only when its window is big enough to look into.
    const shown = c.seedRadius / Math.max(0.01, pos.distanceTo(seed)) > (level === 0 ? 0.012 : 0.12);
    const deeper = level + 1 < (this.quality.deep ? 3 : 2) && shown && room.skin.visible;
    if (deeper) this.draw(level + 1, this.room(at(i + 1)), at(i + 1), inner, quat);
    this.aim(room, pos, quat);
    u.uHas!.value = deeper ? 1 : 0; u.tInner!.value = deeper ? this.levels[level + 1]!.done.texture : null;
    u.uRes!.value.set(L.raw.width, L.raw.height); u.uTime!.value = this.hooks.calm ? 0 : this.clock;
    u.uFade!.value = ease(clamp((gap - 1.02) / 1.2));
    u.uHot!.value += ((this.hot === room ? 1 : 0) - u.uHot!.value) * 0.15;
    room.sun.shadow.autoUpdate = level === 0;
    r.setRenderTarget(L.raw); r.render(room.scene, room.camera);
    const p = this.print.uniforms;
    p.tColor!.value = L.raw.texture; p.tDepth!.value = L.raw.depthTexture; p.uPx!.value.set(1 / L.raw.width, 1 / L.raw.height);
    p.uNear!.value = room.camera.near; p.uFar!.value = room.camera.far; p.uInk!.value.set(c.plate.ink);
    p.uEdge!.value = c.plate.dark ? 0.75 : 0.95; p.uFade!.value = Math.max(0, pos.length() - RADIUS) + 90;
    p.uWidth!.value = Math.max(0.6, this.renderer.getPixelRatio() * 0.6);
    this.quad.material = this.print; r.setRenderTarget(L.done); r.render(this.quad, this.flatCam);
  }

  frame(dt: number) {
    if (this.blind !== null) { this.blind += dt; if (this.blind > 5) { this.blind = -60; this.hooks.stuck(); } return; }
    if (this.now?.failed) { this.now.failed = false; this.hooks.stuck(); }
    this.clock += dt; this.step(dt); this.slipping(dt);
    const { chamber, u, lap } = split(this.depth, N);
    if (chamber !== this.current) {
      this.rooms[this.current]?.live?.leave?.();
      this.current = chamber; this.special = null;
      this.hooks.arrive(chamber, lap);
      if (this.rooms[chamber]?.ready) this.onReady?.();
    }
    const v = this.elsewhere ? this.orbit(TUMBOLIA.home) : this.view(chamber, u), e = eye(v);
    const pos = new THREE.Vector3(...e), m = new THREE.Matrix4().lookAt(pos, new THREE.Vector3(...v.focus), new THREE.Vector3(0, 1, 0));
    const quat = new THREE.Quaternion().setFromRotationMatrix(m);
    if (this.elsewhere) this.elsewhere.live?.update?.(dt, this.clock, true);
    else for (const [i, here] of [[chamber, true], [at(chamber + 1), false]] as const) this.room(i).live?.update?.(dt, this.clock, here);
    this.draw(0, this.elsewhere ?? this.room(chamber), chamber, pos, quat);
    this.screen.uniforms.uShut!.value = ease(this.shut);
    this.quad.material = this.screen; this.screen.uniforms.tColor!.value = this.levels[0]!.done.texture;
    this.renderer.setRenderTarget(null); this.renderer.render(this.quad, this.flatCam);
    this.frames++;
    this.watch(dt);
  }
  /** Step the quality down if the machine cannot keep up. */
  private watch(dt: number) {
    if (this.fixedQuality || this.frames < 60) return;
    this.slow = this.slow * 0.97 + (dt > 1 / 32 ? 0.03 : 0);
    if (this.slow > 0.6 && this.quality.name !== 'low') { this.slow = 0; this.frames = 0; this.setQuality(QUALITIES[this.quality.name === 'high' ? 'medium' : 'low']); }
  }

  // --- touching ------------------------------------------------------------
  private hit(x: number, y: number) {
    const room = this.now; if (!room || this.dark) return null;
    const b = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), room.camera);
    ray.params.Line.threshold = 0.15;
    for (const h of ray.intersectObjects([...room.taps.keys()], true)) {
      let o: THREE.Object3D | null = h.object, seen = true;
      for (let p: THREE.Object3D | null = o; p; p = p.parent) seen &&= p.visible;
      if (!seen) continue;
      for (; o; o = o.parent) { const fn = room.taps.get(o); if (fn) return { room, fn, on: o, touch: { point: h.point, object: h.object, instance: h.instanceId } satisfies Touch as Touch }; }
    }
    return null;
  }
  tapAt(x: number, y: number) { const h = this.hit(x, y); h?.fn(h.touch); return !!h; }
  hoverAt(x: number, y: number) { const h = this.hit(x, y); this.hot = h && h.on === h.room.skin ? h.room : null; return !!h; }
  /** Where a point of the current chamber is on the page. For tests and labels. */
  project(p: readonly [number, number, number]) {
    const c = this.now!.camera, v = new THREE.Vector3(...p).project(c), b = this.canvas.getBoundingClientRect();
    return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height, front: v.z < 1 };
  }
}
