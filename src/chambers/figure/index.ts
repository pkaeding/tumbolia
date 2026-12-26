import * as THREE from 'three';
import { spiralAt, struckBy } from '../../core/spiral';
import { machine, parse, Runner, sample } from '../../core/stoppers';
import * as T from '../../core/tiling';
import { flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, more } from '../../ui/dom';
import { editor } from './editor';
import { numbers, slab } from './shapes';

const S = 2.5, THICK = 0.46, BEND = 8, ROUND = 15, LOW = 1.25;
type Floor = 'creatures' | 'numbers' | 'machines';
type Up = 'both' | 'gold' | 'rose' | 'none';
interface Cell { i: number; j: number; figure: boolean; mesh: THREE.InstancedMesh; k: number; up: number; speed: number; lift: number; base: THREE.Matrix4; row: 0 | 1; told: boolean | null; n: number; eye: number; shown?: number }

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit;
  kit.haze(24, 66);
  let design: T.Design = T.JERBOA, how: T.Symmetry = 'slide', floor: Floor = 'creatures', up: Up = 'both', mine = false;
  const wide = Math.round(8 + 6 * quality.amount), front = -6, back = Math.round(12 + 8 * quality.amount);

  // --- the board: every square has a frame of its own, flat in front and curling up behind ---
  const frame = (i: number, j: number) => {
    const m = new THREE.Matrix4(), y = j - BEND + 0.5;
    if (y <= 0) return m.makeRotationX(-Math.PI / 2).setPosition(i * S, 0, -j * S);
    const a = (y * S) / ROUND, z0 = -(BEND - 0.5) * S;
    return m.makeRotationX(-Math.PI / 2 + a).setPosition(i * S, ROUND * (1 - Math.cos(a)), z0 - ROUND * Math.sin(a));
  };
  const inks = [kit.ink({ color: '#f0a51e', line: '#ffd57c', density: 4.5 }), kit.ink({ color: '#b83060', line: '#e2708f', density: 4.5 })] as const;
  const cells: Cell[] = [], at = new Map<string, Cell>(), meshes: { mesh: THREE.InstancedMesh; figure: boolean; row: 0 | 1; near: boolean; cells: Cell[] }[] = [];
  const GAP = '0,2';
  for (const near of [true, false]) for (const figure of [true, false]) for (const row of [0, 1] as const) {
    const list: Cell[] = [], mesh = null as unknown as THREE.InstancedMesh;
    for (let j = near ? front : BEND; j < (near ? BEND : back); j++) for (let i = -wide - (near ? 0 : 3); i <= wide + (near ? 0 : 3); i++) {
      if (T.isFigure(i, j) !== figure || (j & 1) !== row) continue;
      list.push({ i, j, figure, mesh, k: list.length, up: 0, speed: 0, lift: 0, base: frame(i, j), row, told: null, n: spiralAt(i - 1, j), eye: 0 });
    }
    const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), inks[figure ? 0 : 1], list.length);
    m.castShadow = near; m.receiveShadow = true; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 200);
    const c = new THREE.Color(); list.forEach((x) => { x.mesh = m; const v = Math.sin(x.i * 12.99 + x.j * 78.2) * 43758.5; c.setScalar(0.86 + 0.2 * (v - Math.floor(v))); m.setColorAt(x.k, c); });
    scene.add(m); meshes.push({ mesh: m, figure, row, near, cells: list }); cells.push(...list); list.forEach((x) => at.set(`${x.i},${x.j}`, x));
    kit.tap(m, (t) => { const x = list[t.instance ?? -1]; if (x && !(x.j < BEND && t.point.y < -0.09 && through(t.point))) touch(x); });
  }
  cells.forEach((c, k) => { c.eye = k; });
  const gone = at.get(GAP)!;
  const round = new THREE.CylinderGeometry(1, 1, 1, quality.amount > 0.6 ? 16 : 9).rotateX(Math.PI / 2);
  const whites = new THREE.InstancedMesh(round, flat('#fbf5e6'), cells.length), pupils = new THREE.InstancedMesh(round, flat(plate.paper), cells.length);
  whites.frustumCulled = pupils.frustumCulled = false; scene.add(whites, pupils);

  // --- under the floor: dark, until the primes let the light up ---
  const under = flat(new THREE.Color(plate.paper).multiplyScalar(0.35));
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(S * (2 * wide + 1), S * (BEND - front)).rotateX(-Math.PI / 2), under);
  pit.position.set(0, -LOW, -((BEND + front) / 2 - 0.5) * S); scene.add(pit);
  const curl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 24), under), cp = curl.geometry.getAttribute('position');
  for (let k = 0; k < cp.count; k++) { const a = ((cp.getY(k) + 0.5) * (back - BEND) * S) / ROUND, r = ROUND + LOW; cp.setXYZ(k, cp.getX(k) * S * (2 * wide + 1), ROUND - r * Math.cos(a), -(BEND - 0.5) * S - r * Math.sin(a)); }
  curl.frustumCulled = false; scene.add(curl);
  /** The hole that was looked through to reach a point below the floor. */
  const through = (p: THREE.Vector3) => {
    const eye = kit.camera.position, u = -p.y / Math.max(0.1, eye.y - p.y); return gap(Math.floor((p.x + (eye.x - p.x) * u) / S + 0.5), Math.floor(-(p.z + (eye.z - p.z) * u) / S + 0.5));
  };
  kit.tap(pit, (t) => through(t.point));

  // --- the one who was not there ---
  const nobody = kit.mesh(new THREE.BufferGeometry(), kit.ink({ color: '#0a070d', line: '#a79fb0', density: 3 })); nobody.visible = false; nobody.matrixAutoUpdate = false; nobody.frustumCulled = false;
  const looks = new THREE.InstancedMesh(round, flat(plate.ink), 1); looks.frustumCulled = false; looks.visible = false; scene.add(looks);
  let risen = 0, stay = 0, rising: Cell | null = null;

  // --- two files, one going each way, for ever ---
  const FILE = 14, SPAN = FILE * 3.4, files = [true, false].map((figure, k) => {
    const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), inks[k]!, FILE); m.frustumCulled = false; m.castShadow = true; scene.add(m);
    const w = new THREE.InstancedMesh(round, flat('#fbf5e6'), FILE), b = new THREE.InstancedMesh(round, flat(plate.paper), FILE); w.frustumCulled = b.frustumCulled = false; scene.add(w, b);
    return { m, w, b, figure, way: figure ? 1 : -1, z: figure ? -13.2 : -16.4 };
  });
  function march(t: number) {
    for (const f of files) {
      const show = floor === 'creatures' && up !== 'none' && (up === 'both' || (up === 'gold') === f.figure); f.m.visible = f.w.visible = f.b.visible = show; if (!show) continue;
      const k = kind(f.figure, 0), foot = (feet[k]![0] - 0.5) * S, e = eyes[k]![0];
      for (let n = 0; n < FILE; n++) {
        const step = (kit.calm ? 0 : t * 0.9) + n * 3.4 / 1.7, whole = Math.floor(step), part = Math.min(1, Math.max(0, ((step - whole) - 0.35) / 0.65)), go = part * part * (3 - 2 * part);
        const x = ((((whole + go) * 1.7) % SPAN) - SPAN / 2) * f.way, y = Math.sin(part * Math.PI) * (f.figure ? 1.1 : 0.25);
        out.makeRotationZ((f.figure ? -0.22 : 0.07) * Math.cos(part * Math.PI) * (part > 0 && part < 1 ? 1 : 0)).setPosition(x, y - foot, f.z); f.m.setMatrixAt(n, out);
        f.w.setMatrixAt(n, inv.copy(out).multiply(eyeAt.makeTranslation((e[0] - 0.5) * S, (e[1] - 0.5) * S, -THICK / 2)).multiply(sizes.makeScale(0.17, 0.17, THICK + 0.05)));
        f.b.setMatrixAt(n, inv.copy(out).multiply(eyeAt.makeTranslation((e[0] - 0.5) * S + f.way * 0.06, (e[1] - 0.5) * S, -THICK / 2)).multiply(sizes.makeScale(0.09, 0.09, THICK + 0.1)));
      }
      f.m.instanceMatrix.needsUpdate = f.w.instanceMatrix.needsUpdate = f.b.instanceMatrix.needsUpdate = true;
    }
  }

  // --- the design ---
  let eyes: [T.P2, T.P2][] = [], feet: [number, number][] = [], middles: T.P2[] = [];
  let changed = true; const watchers: (() => void)[] = [];
  /** 0 and 1: the figure in even and odd rows. 2 and 3: the ground. */
  const kind = (figure: boolean, row: number) => (figure ? 0 : 2) + row;
  const home = (figure: boolean, row: number) => (figure ? row : 1 - row);
  function cut() {
    changed = false; eyes = []; feet = []; middles = [];
    for (const figure of [true, false]) for (const row of [0, 1] as const) {
      const i = home(figure, row), ring = T.tile(design, how, i, row).map(([x, y]): T.P2 => [x - i, y - row]), k = kind(figure, row);
      const e = T.inside(ring, T.inRow(figure ? design.figureEye : design.groundEye, how, row)); eyes[k] = [e, e];
      const upside = how === 'turn' && row === 1, ys = ring.map((p) => (upside ? 1 - p[1] : p[1])), low = Math.min(...ys); feet[k] = [low, upside ? 1 : 0]; middles[k] = [0.5, 0.5];
      const shifted = ring.map(([x, y]): T.P2 => [x - 0.5, y - 0.5]);
      for (const m of meshes) if (m.figure === figure && m.row === row) { m.mesh.geometry.dispose(); m.mesh.geometry = slab(shifted, S, THICK, m.near); }
      if (row === 0) { const f = files[figure ? 0 : 1]!; f.m.geometry.dispose(); f.m.geometry = slab(shifted, S, THICK, true); }
      if (rising && rising.figure === figure && rising.row === row) { nobody.geometry.dispose(); nobody.geometry = slab(shifted, S, THICK, true); }
    }
    beads(); watchers.forEach((f) => f());
  }
  function set(d: T.Design, s = how) { how = s; design = T.settle(d, s); changed = true; }

  // --- beads on the middle creature, which can be pulled ---
  const bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 12, 8), kit.ink({ color: '#fbf5e6', glow: 0.75 }), 64); bead.frustumCulled = false; scene.add(bead);
  let held = -1, over = -1; const spots: { side: T.Side; k: number; p: T.P2 }[] = [];
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
  function beads() {
    spots.length = 0; for (const side of T.SIDES) design[side].forEach((p, k) => spots.push({ side, k, p }));
    bead.count = Math.min(64, spots.length);
    spots.forEach((s, k) => { const z = k === held || k === over ? 1.6 : 1; bead.setMatrixAt(k, m4.makeScale(z, z, z).setPosition((s.p[0] - 0.5) * S, 0.07, -(s.p[1] - 0.5) * S)); }); bead.instanceMatrix.needsUpdate = true;
  }

  // The engine turns a drag into looking about, so catch the ones that begin on a bead before it does.
  let active = false; const stage = document.querySelector<HTMLCanvasElement>('#stage')!, ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), gaze = new THREE.Vector3(...kit.chamber.seed);
  function aim(e: PointerEvent): T.P2 | null {
    const b = stage.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), kit.camera);
    return ray.ray.intersectPlane(ground, v3) ? [v3.x / S + 0.5, -v3.z / S + 0.5] : null;
  }
  const nearest = (p: T.P2, reach: number) => { let best = -1, d = reach; spots.forEach((s, k) => { const x = Math.hypot(s.p[0] - p[0], s.p[1] - p[1]); if (x < d) { d = x; best = k; } }); return best; };
  const mineNow = (e: Event) => active && e.target === stage && floor === 'creatures';
  addEventListener('pointerdown', (e) => {
    if (!mineNow(e)) return; const p = aim(e), k = p ? nearest(p, e.pointerType === 'mouse' ? 0.09 : 0.16) : -1; if (k < 0) return;
    e.stopImmediatePropagation(); e.preventDefault(); held = k; stage.setPointerCapture(e.pointerId); kit.sound.wake(); beads();
  }, true);
  addEventListener('pointermove', (e) => {
    if (!mineNow(e)) return; const p = aim(e); if (!p) return;
    gaze.set((p[0] - 0.5) * S, 0.4, -(p[1] - 0.5) * S);
    if (held >= 0) { e.stopImmediatePropagation(); const s = spots[held]!; move(s.side, s.k, p); return; }
    const o = nearest(p, 0.09); if (o !== over) { over = o; beads(); } if (o >= 0) { e.stopImmediatePropagation(); stage.style.cursor = 'grab'; }
  }, true);
  const drop = (e: Event) => { if (held < 0) return; e.stopImmediatePropagation(); held = -1; beads(); };
  addEventListener('pointerup', drop, true); addEventListener('pointercancel', drop, true);
  function move(side: T.Side, k: number, p: T.P2) {
    const was = design; design = T.pull(design, how, side, k, p); if (design !== was) { mine = true; changed = true; }
    const q = design[side][k]!; if (Math.hypot(q[0] - was[side][k]![0], q[1] - was[side][k]![1]) > 0.025) kit.sound.tick(0.05, 500 + 900 * q[1]);
  }

  // --- numbers ---
  let sieved = 1; const all = Math.max(...cells.map((c) => c.n));
  let labels: { cells: Cell[]; set: ReturnType<typeof numbers> }[] | null = null;
  const nextPrime = () => { let p = sieved + 1; while (struckBy(p) !== 0) p++; return p; };
  const done = () => nextPrime() ** 2 > all;
  const count = () => cells.filter((c) => c.n > 1 && struckBy(c.n) && struckBy(c.n) <= sieved).length;
  function showNumbers() {
    if (labels) return; const seen = cells.filter((c) => Math.abs(c.i - 1) < 10 && c.j < back - 1);
    labels = [false, true].map((prime) => { const own = seen.filter((c) => (struckBy(c.n) === 0) === prime), set = numbers(own.map((c) => c.n), 1.7); scene.add(set.mesh); return { cells: own, set }; });
  }

  // --- machines ---
  const CHAMPION = '4,1', bench: { c: Cell; run: Runner }[] = []; let running = false, steps = 0, quiet = 0;
  function fresh() {
    bench.length = 0; steps = quiet = 0; let k = 0;
    for (const c of cells) if (Math.abs(c.i) <= 7 && c.j >= -3 && c.j <= 5 && !clear(c)) { c.lift = 0; bench.push({ c, run: new Runner(`${c.i},${c.j}` === CHAMPION ? parse(CHAMP) : machine(sample(k++, 5), 5)) }); }
  }
  /** One machine, slow enough to follow: one that soon stops, one that has not stopped yet, and the slowest that ever does. */
  const SHOWN = [23, 21, -1], CHAMP = '1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA';
  const shown = (k: number) => new Runner(SHOWN[k]! < 0 ? parse(CHAMP) : machine(sample(SHOWN[k]!, 5), 5));
  let which = 0, one = shown(0), walking = false, wait = 0, left = -4, did = '', walked: (() => void) | null = null;
  function walk() {
    if (one.stopped) return; const r = one.next, was = one.mark(one.place), k = one.steps + 1; one.run(1);
    left = Math.max(one.place - 8, Math.min(one.place, left));
    did = `Step ${k}. The lamp was ${was ? 'on' : 'off'}. It ${r.write === was ? 'left it alone' : r.write ? 'switched it on' : 'switched it off'} and stepped ${r.right ? 'right' : 'left'}.${one.stopped ? ' Then its instructions said stop.' : ''}`;
    if (one.stopped) { walking = false; kit.sound.pluck(69, undefined, 1.6, 0.25); } else kit.sound.tick(0.06, r.write ? 900 : 600);
    walked?.();
  }
  const stopped = () => bench.filter((b) => b.run.stopped).length;
  function work(dt: number) {
    const end = performance.now() + 9, goal = Math.min(60_000_000, Math.ceil(steps + 1 + steps * dt * (steps < 40 ? 0.7 : 2.2)));
    let left = bench.filter((b) => !b.run.stopped);
    // Everyone is kept in step, a slice at a time, for as long as this frame allows.
    while (steps < goal && performance.now() < end) {
      const to = Math.min(goal, steps + 20_000); let news = 0;
      for (const b of left) if (b.run.run(to - b.run.steps)) { news++; b.c.lift = 1; if (b.run.steps > 1000) { kit.say(`Step ${b.run.steps.toLocaleString('en-GB')}: one more has stopped. It was only slow.`); kit.sound.pluck(84, undefined, 2, 0.3); } }
      steps = to; if (news) { quiet = steps; left = left.filter((b) => !b.run.stopped); for (let k = 0; k < Math.min(4, news); k++) kit.sound.pluck(57 + [0, 3, 5, 7, 10, 12][(steps + k * 2) % 6]!, kit.sound.now + k * 0.06, 0.7, 0.12); }
    }
    if (steps >= 60_000_000) running = false;
  }
  let tick = 0;

  // --- who stands ---
  /** Nobody stands in front of the ball, or on the middle creature. */
  const clear = (c: Cell) => (Math.abs(c.i) <= 1 && c.j <= 4 && c.j >= -2) || (c.i === 2 && c.j <= 1 && c.j >= -4) || (c.j < -2 && Math.abs(c.i) < 5) || `${c.i},${c.j}` === GAP;
  function wanted(c: Cell, t: number) {
    if (floor !== 'creatures') return c.lift;
    if (c.told !== null) return c.told ? 1 : 0;
    if (clear(c) || c.j > 4 || c.j < -3 || (up === 'both' && ((c.i - c.j + (c.figure ? 0 : 1)) >> 1) & 1)) return 0;
    const wob = kit.calm ? 0 : Math.sin(t * 0.25 + c.j * 0.5) * 0.9, x = c.i + wob * 0.6 + (c.j - 2) * 0.12;
    if (up === 'none') return 0;
    if (up === 'gold') return c.figure ? smooth((Math.abs(x) - 1) / 2) : 0;
    if (up === 'rose') return c.figure ? 0 : smooth((Math.abs(x) - 1) / 2);
    return smooth(((c.figure ? -x : x) - 1.6) / 2.6);
  }
  const NOTES = [0, 2, 4, 7, 9];
  function touch(c: Cell) {
    if (floor !== 'creatures') return; c.told = c.up < 0.5;
    const n = NOTES[((c.i % 5) + 5) % 5]! + 12 * (Math.floor((c.j + 6) / 5) % 3); kit.sound.pluck((c.figure ? 57 : 45) + n, undefined, 1.1, 0.2, Math.max(-0.8, Math.min(0.8, c.i / 9)));
  }
  function gap(i: number, j: number) {
    const c = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at.get(`${i + a!},${j + b!}`)).find((x) => x && (`${x.i},${x.j}` === GAP || x.up > 0.6)); if (!c || floor !== 'creatures') return false;
    rising = c; risen = stay = 0; changed = true; kit.sound.pluck(33, undefined, 2.4, 0.3); kit.sound.pluck(40, kit.sound.now + 0.25, 2, 0.2);
    kit.secret('You touched the place where nobody was, and it got up. It had a shape all along.'); return true;
  }

  // --- moving it all ---
  const local = new THREE.Matrix4(), turn = new THREE.Matrix4(), spin = new THREE.Matrix4(), out = new THREE.Matrix4(), eyeAt = new THREE.Matrix4(), sizes = new THREE.Matrix4(), dir = new THREE.Vector3(), inv = new THREE.Matrix4();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Hinged at the feet: 0 lies in the floor, 1 stands on it. */
  function pose(c: Cell, u: number, rise: number, to: THREE.Matrix4) {
    const [low, upside] = feet[kind(c.figure, c.row)]!, e = u * u * (3 - 2 * u), foot = (low - 0.5) * S;
    spin.makeRotationZ(upside ? Math.PI * e : 0);
    turn.makeRotationX((Math.PI / 2) * e); local.makeTranslation(0, -foot, 0).premultiply(turn);
    local.premultiply(turn.makeTranslation(0, foot * (1 - e * 0.25), e * 0.02 + rise)); return to.copy(c.base).multiply(local).multiply(spin);
  }
  const settled = new Float32Array(cells.length).fill(-1);
  let light = 0, dim = 0;
  const day = [['#f0a51e', '#ffd57c'], ['#b83060', '#e2708f']].map(([c, l]) => ({ color: new THREE.Color(c), line: new THREE.Color(l) })), night = [['#4a3214', '#8a6226'], ['#4c1d3a', '#8c3a60']].map(([c, l]) => ({ color: new THREE.Color(c), line: new THREE.Color(l) }));
  const underDark = new THREE.Color(plate.paper).multiplyScalar(0.35), underLight = new THREE.Color(plate.accent).lerp(new THREE.Color('#fff3c4'), 0.6);

  function place(dt: number, t: number) {
    cells.forEach((c, k) => {
      const want = floor === 'numbers' ? 0 : wanted(c, t), a = (want - c.up) * 60 - c.speed * 11; c.speed += a * dt; c.up += c.speed * dt;
      if (Math.abs(want - c.up) < 0.001 && Math.abs(c.speed) < 0.01) { c.up = want; c.speed = 0; }
      const wantH = floor === 'numbers' ? c.lift : 0; settled[k] = settled[k] === -1 ? 0 : settled[k]! + (wantH - settled[k]!) * (1 - Math.exp(-dt * 6));
      const missing = (floor === 'creatures' && c === gone) || (floor === 'numbers' && c.lift < 0 && settled[k]! < -0.97);
      if (missing) { c.mesh.setMatrixAt(c.k, none); whites.setMatrixAt(c.eye, none); pupils.setMatrixAt(c.eye, none); return; }
      const h = settled[k]!, up = Math.min(1.15, Math.max(-0.1, c.up)), hop = kit.calm || up < 0.9 || floor !== 'creatures' ? 0 : Math.max(0, Math.sin(t * 3.1 + c.i * 1.7 + c.j * 2.3)) ** 3 * 0.22;
      pose(c, up, h > 0 ? h * 0.62 : h * (LOW + THICK + 0.3), out); if (hop) out.elements[13]! += hop;
      c.mesh.setMatrixAt(c.k, out);
      const [e] = eyes[kind(c.figure, c.row)]!, r = 0.17, blink = kit.calm || Math.sin(t * 0.7 + k * 2.1) < 0.992 ? 1 : 0.12;
      eyeAt.makeTranslation((e[0] - 0.5) * S, (e[1] - 0.5) * S, -THICK / 2); sizes.makeScale(r, r * blink, c.j < BEND ? THICK + 0.05 : 0.5); whites.setMatrixAt(c.eye, inv.copy(out).multiply(eyeAt).multiply(sizes));
      dir.copy(gaze).applyMatrix4(inv.copy(out).invert()); dir.x -= (e[0] - 0.5) * S; dir.y -= (e[1] - 0.5) * S; dir.z = 0; const l = dir.length() || 1; dir.multiplyScalar(Math.min(0.075, l * 0.05) / l);
      eyeAt.makeTranslation((e[0] - 0.5) * S + dir.x, (e[1] - 0.5) * S + dir.y * blink, -THICK / 2); sizes.makeScale(0.09, 0.09 * blink, c.j < BEND ? THICK + 0.1 : 0.55); pupils.setMatrixAt(c.eye, inv.copy(out).multiply(eyeAt).multiply(sizes));
    });
    for (const m of meshes) m.mesh.instanceMatrix.needsUpdate = true; whites.instanceMatrix.needsUpdate = pupils.instanceMatrix.needsUpdate = true;
  }

  function strike() {
    const p = nextPrime(); sieved = p; let made = 0;
    for (const c of cells) { const s = struckBy(c.n); if (s === p) { c.lift = 1; made++; } }
    kit.sound.pluck(45 + (p * 5) % 24, undefined, 1.2, 0.22); if (done()) finish();
    return made;
  }
  function finish() { for (const c of cells) if (struckBy(c.n) === 0) c.lift = -1; [57, 61, 64, 69].forEach((n, k) => kit.sound.pluck(n, kit.sound.now + 0.2 + k * 0.12, 2, 0.18)); }
  function begin(f: Floor) {
    if (floor === 'machines' && running) kit.letGo('some machines that had not stopped yet');
    floor = f; running = false; sieved = 1; for (const c of cells) { c.lift = 0; c.told = null; } rising = null; nobody.visible = looks.visible = false;
    if (f === 'numbers') showNumbers(); if (f === 'machines') fresh();
    kit.look(f === 'numbers' ? { focus: [1, 0, -4], yaw: 0, pitch: 1.02, dist: 27 } : f === 'machines' ? { focus: [0, 0.5, -1.5], yaw: 0.12, pitch: 0.8, dist: 23 } : null);
  }
  let refresh: (() => void) | null = null, panel: HTMLElement | null = null;

  return {
    update(dt, t, here) {
      active = here; dt = Math.min(dt, 0.05);
      if (changed) cut();
      if (walking && here && floor === 'machines' && (wait += dt) > 0.3) { wait = 0; walk(); }
      if (running && here) { work(dt); tick += dt; if (tick > 0.15) { tick = 0; refresh?.(); } }
      const glow = floor === 'numbers' && done() ? 1 : 0; light += (glow - light) * (1 - Math.exp(-dt * 2.5)); under.color.lerpColors(underDark, underLight, light);
      const dusk = floor === 'numbers' ? 1 : 0; dim += (dusk - dim) * (1 - Math.exp(-dt * 3));
      inks.forEach((m, k) => { m.color.lerpColors(day[k]!.color, night[k]!.color, dim); m.ink.uLine.value.lerpColors(day[k]!.line, night[k]!.line, dim); });
      labels?.forEach((l, k) => {
        l.set.mesh.visible = floor === 'numbers'; if (!l.set.mesh.visible) return; l.set.material.color.set(plate.ink).lerp(underDark, k ? light : 0);
        l.cells.forEach((c, n) => { const y = Math.max(-0.2, settled[c.eye]! * 0.62) + 0.06; if (Math.abs((c.shown ?? 9) - y) < 0.001) return; c.shown = y; l.set.put(n, local.makeTranslation(0, k ? 0.22 : -0.12, y).premultiply(c.base)); });
      });
      place(dt, t); march(t);
      const near = !!panel?.offsetParent || held >= 0 || over >= 0 || Math.hypot(gaze.x, gaze.z) < 3.4; bead.visible = floor === 'creatures' && here && near;
      if (rising) {
        // It gets up, stands about for a while, and is a hole again.
        stay += dt; risen = stay < 9 ? Math.min(1, risen + dt * 0.55) : risen - dt * 0.5; if (risen <= 0) { rising = null; nobody.visible = looks.visible = false; return; }
        nobody.visible = looks.visible = true;
        const e = eyes[kind(rising.figure, rising.row)]![0]; pose(rising, risen, (1 - risen) * -LOW, out); nobody.matrix.copy(out); nobody.matrixWorldNeedsUpdate = true;
        looks.setMatrixAt(0, inv.copy(out).multiply(eyeAt.makeTranslation((e[0] - 0.5) * S, (e[1] - 0.5) * S, -THICK / 2)).multiply(sizes.makeScale(0.11, 0.11, THICK + 0.08))); looks.instanceMatrix.needsUpdate = true;
      }
    },
    controls() {
      const box = panel = h('div', {}), body = h('div', {}), note = readout('note', '');
      watchers.length = 0;
      const creatures = () => {
        const size = () => { const a = T.area(T.tile(design, how, 0, 0)); note.set(`The gold tile covers ${a.toFixed(2)} squares and the rose one ${(2 - a).toFixed(2)}. Together they always make 2.`); };
        const e = editor(plate, () => design, () => how, (s, k, p) => { move(s, k, p); if (changed) cut(); });
        watchers.push(size, e.draw); size();
        const load = (d: T.Design) => { if (mine) { kit.letGo('a creature you made'); mine = false; } set(d); cells.forEach((c) => { c.told = null; }); };
        return [
          choice('up', 'Who stands up?', [['both', 'gold, then rose'], ['gold', 'gold'], ['rose', 'rose'], ['none', 'nobody']], up, (v) => { up = v; cells.forEach((c) => { c.told = null; }); if (v !== 'none') [0, 4, 7].forEach((n, k) => kit.sound.pluck((v === 'rose' ? 45 : 57) + n, kit.sound.now + k * 0.09, 1.2, 0.16)); }),
          e.el, more('figure', 'More to play with', note.el, choice('how', 'How does one row make the next?', [['slide', 'slide it along'], ['glide', 'slide and flip'], ['turn', 'half turn']], how, (v) => set(design, v)),
          button('jerboa', 'Jerboa and traveller', () => load(T.JERBOA)), button('twins', 'Two the same', () => load(T.TWINS)), button('plain', 'Start from squares', () => load(T.PLAIN)), button('chance', 'Leave it to chance', () => load(T.chance(Math.random, 4)))),
          button('gap', 'Touch the empty place', () => gap(0, 2))];
      };
      const sums = () => {
        const tell = () => note.set(sieved === 1 ? 'Every tile is a number, winding outward from 1. None is standing yet.' : done() ? `${count()} numbers can be made by multiplying, and have stood up. Light comes through the other ${cells.filter((c) => struckBy(c.n) === 0).length}. Those are the primes.` : `Multiples of ${sieved} are up. ${count()} numbers are standing so far.`);
        const name = () => { go.textContent = done() ? 'They are all up' : `Raise the multiples of ${nextPrime()}`; go.disabled = rest.disabled = done(); };
        const go = button('sieve', '', () => { strike(); name(); tell(); }), rest = button('rest', 'And all the rest', () => { while (!done()) strike(); name(); tell(); });
        name(); tell(); return [go, rest, button('again', 'Lay them down again', () => { sieved = 1; cells.forEach((c) => { c.lift = 0; }); name(); tell(); }), note.el];
      };
      const machines = () => {
        const n = (x: number) => x.toLocaleString('en-GB');
        const tell = () => { const s = stopped(); note.set(steps === 0 ? `None of the ${bench.length} has started yet.` : `Step ${n(steps)}. ${s} have stopped and stood up. ${bench.length - s} are still working. ${quiet < steps / 4 && steps > 40 ? `Nobody new since step ${n(quiet)}. Will any of them ever stop?` : ''}`); go.textContent = running ? 'Pause them' : steps ? 'Go on' : 'Start them all'; };
        const go = button('run', '', () => { running = !running; if (!running) kit.letGo(`${bench.length - stopped()} machines that had not stopped yet`); tell(); });
        const lamps = h('p', { class: 'lamps', role: 'img', 'data-toy': 'lamps' }), doing = h('p', { 'data-toy': 'doing', style: 'min-height:4.2em;margin-bottom:.4em' });
        const step = button('step', 'One step', () => { walking = false; walk(); }), let_ = button('walk', '', () => { walking = !walking; wait = 0; walked?.(); });
        walked = () => {
          const at = Array.from({ length: 9 }, (_, k) => left + k);
          lamps.replaceChildren(...at.map((p) => h('span', { class: `${one.mark(p) ? 'lit' : ''}${p === one.place ? ' here' : ''}` }, one.mark(p) ? '●' : '○')));
          lamps.setAttribute('aria-label', `Nine lamps: ${at.map((p) => (one.mark(p) ? 'on' : 'off') + (p === one.place ? ', and the computer is here' : '')).join('; ')}`);
          doing.textContent = did || (SHOWN[which]! < 0 ? 'This one does stop, at step 47,176,870. At this speed that takes more than five months.' : 'The box shows which lamp it is looking at.');
          step.disabled = let_.disabled = one.stopped; let_.textContent = walking ? 'Pause' : 'Let it run';
        };
        const other = button('other', 'Watch another', () => { which = (which + 1) % SHOWN.length; one = shown(which); walking = false; left = -4; did = ''; walked?.(); }); walked();
        refresh = tell; tell(); return [h('p', {}, `Under ${bench.length} of these tiles there is a very small computer. All it has is a row of lamps and a short list of instructions. It looks at one lamp, switches it on or off, and steps left or right. Then it does the same again, until an instruction says stop. Here is one of them.`),
          lamps, doing, step, let_, other, h('h2', {}, 'Which ones will ever stop?'), h('p', {}, 'Start them all. When a computer stops, its tile stands up. If a tile stays down, its computer may never stop. Or it may only be slow, and from outside you can’t tell which.'),
          go, button('again', 'Begin again', () => { running = false; fresh(); tell(); }), note.el];
      };
      const fill = () => { watchers.length = 0; refresh = walked = null; walking = false; body.replaceChildren(...(floor === 'creatures' ? creatures() : floor === 'numbers' ? sums() : machines())); };
      fill(); box.append(choice('floor', 'What is on the floor?', [['creatures', 'Creatures'], ['numbers', 'Numbers'], ['machines', 'Machines']], floor, (v) => { begin(v); fill(); }), body); return box;
    },
    leave() { active = false; if (floor !== 'creatures') begin('creatures'); running = walking = false; held = -1; },
  };
};
