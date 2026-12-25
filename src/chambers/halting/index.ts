import * as THREE from 'three';
import { parse, RunError, SourceError, trace, type Program, type Tick, type Value } from '../../core/bloop';
import { contrary, CONTRARY, coral, finish, flight, last, READY, runnable, spots, sprout, TESTERS, type Flight, type Growth, type Spot, type Twig, type Verdict } from '../../core/halting';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, more } from '../../ui/dom';
import { bellShape, digits, gear, ramp, sheet, sign, tubes } from './parts';

const G: Growth = { rise: -0.24, stride: 0.355, fade: 0.9825, even: 0.2, odd: 0.36, heading: -0.72 };
/** How much higher on the stair a doubling is. */
const RISE = 0.56;
const ROOT = new THREE.Vector3(0, -3.1, 0), TOWER = new THREE.Vector3(-7.4, -3.1, -3), MOST = 9999;
const count = (n: number) => n.toLocaleString('en-GB');
const at = (s: Spot) => new THREE.Vector3(s.x, s.y, s.z).add(ROOT);

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit;
  kit.haze(24, 66);
  const pale = new THREE.Color('#f3f7f9'), hot = new THREE.Color(plate.accent), box = new THREE.BoxGeometry(1, 1, 1);
  const iron = kit.ink({ density: 5 }), roundIron = kit.ink({ round: true, density: 5 }), white = kit.ink({ color: pale, density: 5 }), teal = kit.ink({ color: plate.second, density: 6 }), roundTeal = kit.ink({ color: plate.second, round: true, density: 6 }), orange = kit.ink({ color: plate.accent, density: 6 }), roundOrange = kit.ink({ color: plate.accent, round: true, density: 7 });
  const block = (w: number, hi: number, d: number, x: number, y: number, z: number, m: THREE.Material = iron, to?: THREE.Object3D) => { const b = kit.mesh(box, m, to); b.scale.set(w, hi, d); b.position.set(x, y, z); return b; };
  const drum = (r: number, hi: number, y: number, m: THREE.Material = roundIron) => { const d = kit.mesh(new THREE.CylinderGeometry(r, r, hi, 64), m); d.position.y = y; return d; };

  // --- the machine ---
  drum(4.3, 0.5, -5.1, white); drum(4, 2.4, -6.5); drum(6.4, 0.6, -7.9, white); drum(6, 9, -12.6); drum(8.6, 0.8, -17, white); drum(8.2, 30, -32);
  const wheels: { g: THREE.Object3D; ratio: number }[] = [];
  const cog = (r: number, teeth: number, x: number, y: number, z: number, m: THREE.Material, flatTo: 'up' | 'front', ratio: number, deep = 0.5) => {
    const holder = new THREE.Group(), g = new THREE.Group(); holder.position.set(x, y, z); if (flatTo === 'up') holder.rotation.x = -Math.PI / 2; scene.add(holder); holder.add(g);
    kit.mesh(gear(r, teeth, deep), m, g); wheels.push({ g, ratio }); return g;
  };
  cog(3.1, 28, -5.6, -5.6, 1.6, iron, 'up', 1); cog(1.75, 16, -5.9, -5.2, 6.3, orange, 'up', -28 / 16); cog(2.6, 24, 5.3, -5.7, 2, iron, 'up', -1.2); cog(1.5, 14, 6.9, -5.3, -1.9, teal, 'up', 2);
  cog(4.6, 40, -7.2, -11.2, 3.6, iron, 'front', 0.6, 0.8); cog(2.4, 21, 6.4, -9.9, 5, white, 'front', -1.1, 0.7);
  // Great wheels far off, half sunk in the page.
  const far = Math.round(26 * quality.amount) + 8, giants = [iron, white].map((m, i) => new THREE.InstancedMesh(gear(1, 26 + i * 10, 0.16), m, far));
  for (const [j, mesh] of giants.entries()) scene.add(mesh), Object.assign(mesh, { castShadow: false, frustumCulled: false }), mesh.userData.j = j;
  const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), E = new THREE.Euler();
  function turnGiants(a: number) {
    for (const [j, mesh] of giants.entries()) {
      for (let i = 0; i < far; i++) {
        const k = i * 2 + j, w = k * 2.39996, r = 21 + 17 * Math.sqrt((k + 1) / (2 * far)), s = 2.6 + 3.4 * Math.abs(Math.sin(k * 5.3));
        Qn.setFromEuler(E.set(0, w + Math.PI / 2 + Math.sin(k * 3) * 0.7, (k % 2 ? -1 : 1) * a * 2.2 / s + k, 'YXZ'));
        mesh.setMatrixAt(i, M.compose(new THREE.Vector3(Math.sin(w) * r, -9 + 5 * Math.sin(k * 7.7) + (r - 21) * 0.35, Math.cos(w) * r), Qn, new THREE.Vector3(s, s, s)));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  turnGiants(0);

  // --- the bell, which is the number 1 ---
  const bell = new THREE.Group(); bell.position.copy(ROOT); scene.add(bell); kit.mesh(bellShape(), roundTeal, bell);
  kit.tap(bell, () => ring(0.5));
  let swing = 0;
  function ring(level = 1) { swing = 1; if (here) kit.sound.blend([1, 2, 2.4, 3, 4.2, 5.4].map((x, i) => ({ hertz: 262 * x, level: [0.5, 0.5, 0.3, 0.2, 0.12, 0.07][i]! * level })), undefined, 2.6, 0.3); }

  // --- the coral: every flight from 1 to `many`, laid over one another ---
  const many = Math.round(2600 * quality.amount), twigs = coral(many, G), names = [...twigs.keys()], room = names.length + 1200;
  const reef = kit.mesh(new THREE.BufferGeometry(), kit.ink({ color: '#ffffff', round: true, density: 8, vertexColors: true })), buds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), kit.ink({ color: '#ffffff', round: true, density: 10 }), room);
  const lit = kit.mesh(new THREE.BufferGeometry(), kit.ink({ color: plate.second, round: true, density: 9, glow: 0.35, vertexColors: true })); lit.castShadow = false;
  const reefTube = tubes(reef.geometry, room), litTube = tubes(lit.geometry, 300);
  for (const m of [reef, lit, buds]) { m.frustumCulled = false; m.receiveShadow = true; scene.add(m); }
  const white1 = new THREE.Color('#ffffff'), V = new THREE.Vector3(), W = new THREE.Vector3(), C = new THREE.Color();
  const thick = (flow: number) => Math.min(0.3, 0.03 + 0.0042 * Math.log2(1 + flow) ** 1.75), width = (n: number) => thick(twigs.get(n)?.flow ?? 1);
  const shade = (n: number, depth: number) => C.copy(hot).lerp(pale, Math.min(0.75, depth / 150) * (n % 2 ? 1 : 0.9));
  const parents = new Set([...twigs.values()].map((t) => t.next)); let budCount = 0;
  const bud = (t: Twig, i: number) => { if (parents.has(t.n)) return; const r = Math.max(0.075, thick(t.flow) * 1.6); buds.setMatrixAt(budCount, M.compose(at(t.from), Qn.identity(), W.set(r, r, r))); buds.setColorAt(budCount, i % 5 ? C.copy(hot) : C.copy(pale)); budOf[budCount++] = t.n; };
  const budOf: number[] = [];
  const grow = (t: Twig, i: number) => { reefTube.lay(i, at(t.from), t.from.heading, at(t.to), t.to.heading, thick(t.flow), shade(t.n, t.from.depth)); bud(t, i); };
  [...twigs.values()].forEach(grow); reefTube.count(names.length); buds.count = budCount; litTube.count(0);
  kit.tap(reef, (t) => { let best = 2, near = Infinity; const p = t.point.clone().sub(ROOT); for (const w of twigs.values()) { const d = Math.hypot(w.from.x - p.x, w.from.y - p.y, w.from.z - p.z); if (d < near) { near = d; best = w.n; } } drop(best); }); kit.tap(buds, (t) => drop(budOf[t.instance ?? 0]!));

  // --- the measuring stair. Height is the logarithm, the same as in the coral ---
  const top = 14.4, turnBy = 1.7; kit.mesh(ramp(top, turnBy, 0.3, 1.45), kit.ink({ color: pale, density: 5, side: THREE.DoubleSide })).position.set(TOWER.x, TOWER.y - 0.14, TOWER.z);
  const pole = kit.mesh(new THREE.CylinderGeometry(0.16, 0.2, top + 9, 12), roundIron); pole.position.set(TOWER.x, TOWER.y + top / 2 - 4, TOWER.z);
  for (let p = 0; p <= 7; p++) { const y = Math.log2(10 ** p) * RISE; if (y > top) break; const s = sign([count(10 ** p)], 288, 64, plate, 2.1); s.position.set(TOWER.x - 3.2, TOWER.y + y, TOWER.z); scene.add(s); block(1.5, 0.05, 0.05, TOWER.x - 1.4, TOWER.y + y, TOWER.z, iron); }
  const finial = kit.mesh(new THREE.SphereGeometry(0.42, 20, 14), roundTeal); finial.position.set(TOWER.x, TOWER.y + top + 0.8, TOWER.z);
  const ballMat = kit.ink({ color: '#ffffff', round: true, density: 6, glow: 0.3 });
  const marble = kit.mesh(new THREE.SphereGeometry(0.36, 20, 14), ballMat), climber = kit.mesh(new THREE.SphereGeometry(0.36, 20, 14), ballMat);
  const tag = sign(['1'], 320, 96, plate, 2.6), tagText = tag.userData.write as (t: string[]) => void; scene.add(tag); Object.assign(tag.material, { depthFunc: THREE.AlwaysDepth, depthWrite: true, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }); tag.renderOrder = 9;

  // --- the marble's flight ---
  let trip: { f: Flight; s: THREE.Vector3[]; k: number; part: number; driven: boolean; quiet: boolean; done: boolean } | null = null, pace = 8, here = false, touched = false, idle = 0, tour = 0, soFar = 0;
  function drop(n: number, quiet = false, driven = false) {
    keep(); const f = flight(n), s = spots(f.path, G);
    trip = { f, s: s.map(at), k: 0, part: 0, driven, quiet, done: false }; soFar = n;
    if (!quiet) { touched = true; note.set(`${count(n)} sets off.`); }
    f.path.slice(0, -1).forEach((m, i) => litTube.lay(i, trip!.s[i]!, s[i]!.heading, trip!.s[i + 1]!, s[i + 1]!.heading, width(m) + 0.045, white1)); litTube.count(0); draw();
  }
  /** A finished flight joins the coral, if it was not in it. */
  function keep() {
    if (!trip) return; const s = spots(trip.f.path, G);
    for (let i = trip.f.path.length - 2; i >= 0; i--) { const n = trip.f.path[i]!; if (twigs.has(n) || names.length >= room) continue; const t: Twig = { n, next: trip.f.path[i + 1]!, flow: 1, from: sprout(n, s[i + 1]!, G), to: s[i + 1]! }; twigs.set(n, t); parents.add(t.next); names.push(n); reefTube.lay(names.length - 1, at(t.from), t.from.heading, at(t.to), t.to.heading, thick(1), shade(n, t.from.depth)); if (i === 0) bud(t, 1); }
    reefTube.count(names.length); buds.count = budCount; buds.instanceMatrix.needsUpdate = true; buds.instanceColor!.needsUpdate = true; reef.geometry.boundingSphere = buds.boundingSphere = null;
  }
  function stepTrip() {
    const p = trip!, n = p.f.path[++p.k]!; soFar = Math.max(soFar, n); litTube.count(p.k); work += 0.12;
    if (here && !p.quiet) { kit.sound.pluck(40 + Math.log2(n) * 3.2, undefined, 0.5, 0.13, -0.3); note.set(`${count(p.f.start)}: step ${p.k}, now at ${count(n)}`); }
    if (n === 1) { p.done = true; if (!p.quiet) { ring(); note.set(`${count(p.f.start)} is home: ${count(p.f.steps)} steps, and never higher than ${count(p.f.peak)}.`); } idle = 0; }
    draw();
  }
  function moveTrip(dt: number) {
    if (!trip) return; const p = trip;
    if (!p.done && !p.driven) { p.part += dt * pace; while (p.part >= 1 && !p.done) { p.part--; stepTrip(); } }
    const a = p.s[p.k]!, b = p.s[Math.min(p.k + 1, p.s.length - 1)]!, e = p.done || p.driven ? 0 : p.part * p.part * (3 - 2 * p.part);
    marble.position.lerpVectors(a, b, e); marble.position.y += Math.sin(e * Math.PI) * 0.35 + 0.2;
    const lg = (i: number) => Math.log2(p.f.path[Math.min(i, p.f.path.length - 1)]!), y = (lg(p.k) + (lg(p.k + 1) - lg(p.k)) * e) * RISE, w = (y / turnBy) * Math.PI * 2;
    climber.position.set(TOWER.x + Math.sin(w) * 1.25, TOWER.y + y + 0.36, TOWER.z + Math.cos(w) * 1.25);
    tag.position.set(marble.position.x + 0.2, marble.position.y + 0.85, marble.position.z); tag.quaternion.copy(kit.camera.quaternion); tagText([count(p.f.path[p.k]!)]);
  }

  // --- the front: number wheels, the sheet and the lever ---
  const desk = new THREE.Group(); desk.position.set(1, -6.2, 6.2); desk.rotation.x = -0.32; scene.add(desk);
  block(8, 4.1, 0.9, 0, 0, -0.5, white, desk); block(8.4, 0.35, 1.3, 0, 2.15, -0.4, iron, desk); block(8.4, 0.35, 1.3, 0, -2.15, -0.4, iron, desk);
  const wheel = digits(plate), PLACES = 7, ROWS = ['CELL 0', 'CELL 1', 'ANSWER', 'STEPS'], reels = new THREE.InstancedMesh(wheel.geometry, wheel.material, ROWS.length * PLACES); reels.frustumCulled = false; desk.add(reels);
  ROWS.forEach((r, i) => { const s = sign([r], 256, 64, plate, 1.9, false); s.position.set(-2.6, 1.32 - i * 0.88, 0.02); desk.add(s); block(5, 0.06, 0.4, 1.05, 0.88 - i * 0.88, 0.05, iron, desk); });
  const goal = new Float32Array(ROWS.length * PLACES), now = new Float32Array(goal.length), spun = new THREE.Vector3(1, 1, 1);
  const show = (row: number, v: Value | number) => { const s = (typeof v === 'boolean' ? (v ? '1' : '0') : String(v)).slice(-PLACES).padStart(PLACES, '0'); for (let i = 0; i < PLACES; i++) goal[row * PLACES + i] = Number(s[i]); };
  function turnReels(dt: number) {
    for (let i = 0; i < now.length; i++) { let d = goal[i]! - (now[i]! % 10); if (d > 5) d -= 10; if (d < -5) d += 10; now[i] = (now[i]! + d * (1 - Math.exp(-dt * 14)) + 10) % 10; reels.setMatrixAt(i, M.compose(V.set(-1 + (i % PLACES) * 0.7, 1.32 - Math.floor(i / PLACES) * 0.88, -0.05), Qn.setFromEuler(E.set((now[i]! / 10) * Math.PI * 2, 0, 0)), spun)); }
    reels.instanceMatrix.needsUpdate = true;
  }
  const page = sheet(plate); page.mesh.position.set(9.5, -3.7, 2.6); page.mesh.rotation.set(-0.16, -0.3, 0, 'YXZ'); scene.add(page.mesh);
  const back = block(5.7, 6.9, 0.25, 0, 0, -0.16, iron, page.mesh); back.castShadow = true;
  const lever = new THREE.Group(); lever.position.set(4.9, -5.2, 6.6); scene.add(lever);
  const stick = kit.mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.7, 12), roundIron, lever); stick.position.y = 1.35;
  const knob = kit.mesh(new THREE.SphereGeometry(0.46, 24, 16), roundOrange, lever); knob.position.y = 2.8;
  block(1.3, 0.6, 1.3, 4.9, -5.3, 6.6, teal); const stopSign = sign(['STOP'], 192, 80, plate, 1.25); stopSign.position.set(4.9, -5.3, 7.28); scene.add(stopSign);
  kit.tap(lever, () => { if (job) stop(); else if (trip && !trip.done) { trip = null; litTube.count(0); note.set('The marble has been put away.'); touched = true; kit.letGo('a marble, on its way to 1'); } pull = 1; });
  let pull = 0;
  // The cup that holds the way in.
  const cup = kit.mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.5, 24, 1, true), kit.ink({ color: plate.accent, round: true, density: 7, side: THREE.DoubleSide })); cup.position.set(kit.chamber.seed[0], kit.chamber.seed[1] - 0.82, kit.chamber.seed[2]);
  const neck = kit.mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.2, 12), roundIron); neck.position.set(kit.chamber.seed[0], kit.chamber.seed[1] - 1.5, kit.chamber.seed[2]);

  // --- the tester, on its own pillar ---
  const booth = new THREE.Group(); booth.position.set(13, 3, -2.5); booth.rotation.y = -0.35; booth.visible = false; scene.add(booth);
  const pillar = kit.mesh(new THREE.CylinderGeometry(1, 1.4, 24, 24), roundIron, booth); pillar.position.y = -14;
  const head = kit.mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.8, 48), white, booth); head.rotation.x = Math.PI / 2;
  const brow = kit.mesh(new THREE.TorusGeometry(2.1, 0.2, 10, 48), roundOrange, booth); brow.position.z = 0.4;
  const iris = kit.mesh(new THREE.SphereGeometry(0.62, 28, 18), roundTeal, booth); iris.position.z = 0.42; const pupil = kit.mesh(new THREE.SphereGeometry(0.3, 18, 12), kit.ink({ color: plate.ink, round: true }), booth); pupil.position.z = 0.88;
  const hand = new THREE.Group(); hand.position.z = 0.75; booth.add(hand); block(0.2, 1.3, 0.1, 0, 1.35, 0, orange, hand);
  const yesSign = sign(['IT STOPS'], 288, 80, plate, 2.5), noSign = sign(['NEVER'], 288, 80, plate, 2.5); yesSign.position.set(-2.1, 2.7, 0.5); noSign.position.set(2.1, 2.7, 0.5); booth.add(yesSign, noSign);
  let pointing = 0, pointed = 0;
  // The crossed belt: what makes it contrary.
  const belt = new THREE.Group(); belt.visible = false; scene.add(belt);
  { const a = new THREE.Vector3(10, 2.1, -1.2), b = new THREE.Vector3(5.1, -1.3, -1.2), r = 1.05, mat = kit.ink({ color: plate.accent, density: 8 });
    for (const [c, m, way] of [[a, teal, 6], [b, iron, -6]] as const) { const w = new THREE.Group(); w.position.copy(c); belt.add(w); kit.mesh(gear(r + 0.14, 18, 0.5), m, w).position.z = -0.35; const rim = kit.mesh(new THREE.CylinderGeometry(r, r, 0.5, 32, 1, true), m, w); rim.rotation.x = Math.PI / 2; const hub = kit.mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 12), orange, w); hub.rotation.x = Math.PI / 2; wheels.push({ g: w, ratio: way }); }
    const post = kit.mesh(new THREE.CylinderGeometry(0.16, 0.24, 6, 12), roundIron, belt); post.position.set(b.x, b.y - 3, b.z - 0.6); const arm = block(3, 0.3, 0.3, 11.5, 2.1, -1.8, iron, belt); arm.castShadow = false;
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), tilt = Math.asin((2 * r) / d), long = Math.sqrt(d * d - 4 * r * r);
    for (const q of [1, -1]) { const strap = block(long, 0.1, 0.4, (a.x + b.x) / 2, (a.y + b.y) / 2, -1.2 + q * 0.05, mat, belt); strap.rotation.z = q * tilt + Math.atan2(dy, dx); } }

  // --- running programs ---
  interface Job { it: Generator<unknown, unknown>; name: string; steps: number; budget: number; extended: number; state: 'going' | 'spent'; owed: number; program?: Program; follows: boolean; waited: number; end(answer: unknown, steps: number): string }
  let job: Job | null = null, work = 0, speed = 2, sinceSheet = 0, tick: Tick | null = null;
  const note = readout('note', ''), out = readout('out', ''), verdict = readout('verdict', '');
  const chart = h('canvas', { width: 330, height: 96, role: 'img', 'aria-label': 'How high the marble has flown, step by step' });
  let ready = READY[2]!, source = ready.source, inputs = ready.inputs.join(', '), budget = 4;
  page.write(source, 0, 'WONDROUS?', false);
  function start() {
    let p: Program;
    try { p = parse(source); } catch (e) { if (!(e instanceof SourceError)) throw e; out.set(e.message); job = null; refresh(); return; }
    const f = last(p), given = inputs.split(/[\s,]+/).filter(Boolean);
    if (given.some((x) => !/^\d{1,30}$/.test(x))) { out.set('Inputs are whole numbers, 0 or more.'); return; }
    if (given.length !== f.inputs.length) { out.set(`${f.name} takes ${f.inputs.length} ${f.inputs.length === 1 ? 'input' : 'inputs'}: ${f.inputs.join(', ')}.`); return; }
    const args = given.map(BigInt), follows = source === READY[2]!.source && args[0]! > 1n && args[0]! <= BigInt(MOST);
    touched = true; if (follows) drop(Number(args[0]), true, true);
    job = { it: trace(p, f.name, args), name: f.name, steps: 0, budget: 10 ** budget, extended: 0, state: 'going', owed: 0, program: p, follows, waited: 0, end: (a, steps) => `It stopped by itself after ${count(steps)} steps. Answer: ${typeof a === 'boolean' ? (a ? 'YES' : 'NO') : String(a)}.` };
    out.set(p.bounded ? 'Running. Every loop in it has a limit, so it is sure to stop.' : 'Running. It has a loop with no limit, so nobody can promise that it will stop.'); refresh();
  }
  function stop() {
    if (!job) return; const j = job; job = null; tick = null; if (trip?.driven) { trip.driven = false; trip.quiet = true; }
    kit.letGo(`${j.name}, stopped after ${count(j.steps)} steps`); out.set(`You stopped it after ${count(j.steps)} steps. It is in Tumbolia now, unfinished.`); if (mode === 'tester') verdict.set(`${verdict.el.textContent} You stopped it.`);
    if (j.extended >= 2 || j.waited > 45) kit.secret('You waited, and then you stopped waiting. It may have been one step from the end. Nobody can tell you.');
    refresh();
  }
  function spend(j: Job, dt: number) {
    j.waited += dt; if (j.state !== 'going') return;
    j.owed = Math.min(j.owed + dt * 10 ** speed, 10 ** speed); const until = performance.now() + 5; let done = 0;
    while (j.owed >= 1 && j.steps < j.budget) {
      if ((++done & 63) === 0 && performance.now() > until) { j.owed = 0; break; }
      j.owed--; let r: IteratorResult<unknown, unknown>;
      try { r = j.it.next(); } catch (e) { if (!(e instanceof RunError)) throw e; out.set(e.message); job = null; refresh(); return; }
      if (r.done) { job = null; ring(); if (typeof r.value === 'boolean' || typeof r.value === 'bigint') show(2, r.value); out.set(j.end(r.value, j.steps)); refresh(); return; }
      j.steps++; tick = typeof r.value === 'object' ? (r.value as Tick) : null;
      if (j.follows && trip && tick) { const c = tick.cells.get(0); while (!trip.done && c !== undefined && Number(c) === trip.f.path[trip.k + 1]) stepTrip(); }
    }
    if (done) { work += Math.min(dt * 5, done * 0.05); if (here && done > 0 && Math.floor(work * 4) !== Math.floor((work - dt) * 4)) kit.sound.tick(0.03, 900 + 300 * (j.steps % 3)); }
    show(3, j.steps); if (tick) { show(0, tick.cells.get(0) ?? 0n); show(1, tick.cells.get(1) ?? 0n); show(2, tick.output); }
    if (j.steps >= j.budget) { j.state = 'spent'; out.set(`${count(j.steps)} steps are spent and it has not stopped. That is all this can tell you.`); refresh(); }
  }

  // --- the tester's part ---
  let mode: 'number' | 'program' | 'tester' = 'number', tester = TESTERS[0]!, built = false;
  const says = (v: Verdict) => (v === 'stops' ? 'it stops' : 'it never stops');
  function ask() { const v = finish(tester.ask(contrary(tester))); pointed = v === 'stops' ? 1 : -1; iris.scale.setScalar(1.25); if (here) kit.sound.tick(0.1, 700); verdict.set(`${tester.label} says: ${says(v)}.`); return v; }
  function act() {
    const said = ask(); touched = true; page.write(CONTRARY, 3, 'CONTRARY', false);
    job = { it: contrary(tester).start(), name: 'CONTRARY', steps: 0, budget: 1e9, extended: 0, state: 'going', owed: 0, follows: false, waited: 0, end: () => { verdict.set(`${tester.label} said: ${says(said)}. It has just stopped. The tester is wrong.`); return ''; } };
    speed = Math.min(speed, 2);
    if (said === 'stops') verdict.set(`${tester.label} said: ${says(said)}. It has gone into a loop with nothing in it and no way out. The tester is wrong.`);
    refresh();
  }

  // --- the panel ---
  let refresh = () => {}, body = h('div', {});
  function draw() {
    const c = chart.getContext('2d'); if (!c || !chart.isConnected) return; c.clearRect(0, 0, 330, 96); if (!trip) return;
    const { path, peak, steps } = trip.f, x = (i: number) => 4 + (i / Math.max(1, steps)) * 322, y = (n: number) => 91 - (Math.log2(n) / Math.max(1, Math.log2(peak))) * 84;
    c.lineWidth = 1; c.strokeStyle = plate.ink; c.globalAlpha = 0.35; c.beginPath(); path.forEach((n, i) => c.lineTo(x(i), y(n))); c.stroke(); c.globalAlpha = 1;
    c.lineWidth = 2.5; c.strokeStyle = '#b8420c'; c.beginPath(); path.slice(0, trip.k + 1).forEach((n, i) => c.lineTo(x(i), y(n))); c.stroke();
  }
  function numbers() {
    const field = h('input', { type: 'text', inputmode: 'numeric', 'data-toy': 'number', value: '27', 'aria-label': `A number from 1 to ${count(MOST)}` });
    const go = () => { const n = Number(field.value.replace(/[\s,]/g, '')); if (!Number.isInteger(n) || n < 1 || n > MOST) { note.set(`A whole number from 1 to ${count(MOST)}, please.`); return; } stopQuietly(); drop(n); };
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    return h('div', {}, h('p', {}, 'If it is even, halve it. If it is odd, multiply by three and add 1. Which number under 100 takes longest to come home?'), field, button('drop', 'Drop it in', go), button('near', 'And the next one up', () => { field.value = String(Math.min(MOST, Number(field.value.replace(/\D/g, '')) + 1)); go(); }),
      slider('pace', 'Steps a second', { min: 1, max: 60, value: pace }, (v) => { pace = v; }), note.el, chart);
  }
  function programs() {
    const area = h('textarea', { rows: 12, spellcheck: 'false', autocapitalize: 'off', 'data-toy': 'source', 'aria-label': 'The program', wrap: 'off', oninput: () => { source = area.value; } }); area.value = source;
    const field = h('input', { type: 'text', 'data-toy': 'inputs', value: inputs, 'aria-label': 'Inputs', oninput: () => { inputs = field.value; } }), about = h('p', {}, ready.about), going = h('div', {});
    refresh = () => going.replaceChildren(...(job && job.name !== 'CONTRARY' ? [button('stop', 'Stop it', () => { pull = 1; stop(); }), job.state === 'spent' ? button('more', 'Wait ten times as long', () => { job!.budget *= 10; job!.extended++; job!.state = 'going'; speed = Math.min(5, speed + 1); out.set('Still going.'); refresh(); }) : ''] : [button('run', 'Run it', () => { stopQuietly(); start(); })]));
    refresh();
    return h('div', {}, choice('ready', 'A program', READY.map((r) => [r.id, r.label] as const), ready.id, (id) => { stopQuietly(); ready = READY.find((r) => r.id === id)!; area.value = source = ready.source; field.value = inputs = ready.inputs.join(', '); about.textContent = ready.about; out.set(''); page.write(source, 0, last(parse(source)).name, false); refresh(); }), about,
      h('p', { id: 'inputs-label' }, 'Start it with'), field, going, out.el, more('halting', 'Change the program, or its speed', slider('budget', 'It may take', { min: 2, max: 6, value: budget, show: (v) => `${count(10 ** v)} steps` }, (v) => { budget = v; }),
      slider('speed', 'Speed', { min: 0, max: 5, step: 0.5, value: speed, show: (v) => `${count(Math.round(10 ** v))} a second` }, (v) => { speed = v; }), h('p', {}, 'This is the program. You can change it. On the machine, the sheet shows which line it has got to.'), area));
  }
  function testers() {
    booth.visible = true; belt.visible = built;
    const table = h('div', {}), steps = h('div', {}), about = h('p', {});
    const fill = () => {
      about.textContent = tester.about;
      table.replaceChildren(h('ul', {}, ...READY.map((r) => { const v = finish(tester.ask(runnable(r))); return h('li', {}, `${r.label}: `, h('b', {}, says(v)), r.known === 'open' ? '. Nobody knows.' : (r.known === v ? '. Right.' : '. Wrong.')); })));
      steps.replaceChildren(built ? h('div', {}, h('p', {}, 'This program asks the checker about itself, and then does the opposite. On the machine, that is the crossed belt.'), h('pre', { tabindex: '0', 'aria-label': 'The contrary program' }, CONTRARY), button('ask', 'Ask the checker about it', () => { ask(); }), job?.name === 'CONTRARY' ? button('stop', 'Stop it', () => { pull = 1; stop(); }) : button('act', 'Run it and see', () => { stopQuietly(); act(); }))
        : button('build', 'Build a program to spite it', () => { built = true; belt.visible = true; page.write(CONTRARY, 0, 'CONTRARY', false); if (here) kit.sound.tick(0.15, 500); fill(); }));
    };
    refresh = fill; fill();
    return h('div', {}, h('p', {}, 'Here are three checkers. Each claims that it can tell you whether a program will ever stop. Below is what it says about the five programs under “Programs”.'),
      choice('tester', 'Choose a checker', TESTERS.map((t) => [t.id, t.label] as const), tester.id, (id) => { stopQuietly(); tester = TESTERS.find((t) => t.id === id)!; verdict.set(''); pointed = 0; fill(); }), about, table, steps, verdict.el, built ? '' : null);
  }
  function stopQuietly() { if (job) stop(); }
  const VIEWS = { number: null, program: { focus: [3.7, -3.6, 4], yaw: 0.02, pitch: 0.2, dist: 19.5 }, tester: { focus: [7.6, -0.2, 0], yaw: 0.05, pitch: 0.1, dist: 22 } } as const;
  function open() { refresh = () => {}; booth.visible = booth.visible || mode === 'tester'; body.replaceChildren(mode === 'number' ? numbers() : mode === 'program' ? programs() : testers()); draw(); }

  drop(27, true); if (kit.calm) { while (!trip!.done) stepTrip(); }
  const TOUR = [97, 703, 41, 231, 313, 27, 871];
  return {
    update(dt, _t, isHere) {
      here = isHere;
      if (job) spend(job, dt);
      if (!touched && !kit.calm && trip?.done && (idle += dt) > 3) { idle = 0; const n = TOUR[tour++ % TOUR.length]!; drop(n, true); }
      moveTrip(dt); turnReels(dt);
      if (!kit.calm && !job) work += dt * 0.06;
      const spin = job?.state === 'going' ? 1 : 0; if (spin && !kit.calm) work += dt * 0.5;
      for (const w of wheels) w.g.rotation.z = work * w.ratio; if (!kit.calm) turnGiants(work * 0.5);
      swing *= Math.exp(-dt * 1.4); bell.rotation.z = kit.calm ? 0 : Math.sin(swing * 26) * swing * 0.16;
      pull = Math.max(0, pull - dt * 1.4); lever.rotation.z = -0.42 + 0.84 * Math.sin(Math.min(1, pull) * Math.PI * 0.5) ;
      pointing += (pointed - pointing) * (1 - Math.exp(-dt * 7)); hand.rotation.z = pointing * 0.95; iris.scale.lerp(spun, 1 - Math.exp(-dt * 3));
      if (job && tick && (sinceSheet += dt) > 0.13) { sinceSheet = 0; if (job.program) page.write(source, tick.line, tick.procedure, true); else page.write(CONTRARY, tick.procedure === 'LOOP-FOR-EVER' ? 4 : 3, 'CONTRARY', true); }
    },
    controls() {
      const pick = choice('mode', 'What to try', [['number', 'Numbers'], ['program', 'Programs'], ['tester', 'The tester']] as const, mode, (m) => { stopQuietly(); mode = m; kit.look(VIEWS[m] as never); open(); });
      body = h('div', {}); open(); if (VIEWS[mode]) kit.look(VIEWS[mode] as never);
      return h('div', {}, pick, body);
    },
    leave() { job = null; tick = null; touched = false; },
  };
};
