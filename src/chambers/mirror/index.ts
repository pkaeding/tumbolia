import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { act, lit, pull, REST, ROWS, shortest, START, won, type Pair, type State } from '../../core/tangle';
import { CHAMBERS, ORDER } from '../../content/order';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, more } from '../../ui/dom';
import { read } from '../../ui/lost';
import { sign } from '../halting/parts';
import { makeFeed, type Knobs } from './feed';
import code from './feed.ts?raw';
import laws from '../../core/tangle.ts?raw';

const R = 6, C = new THREE.Vector3(0, 1.9, 0), FLOOR = -7;
const SHAPES: [string, string, Knobs][] = [
  ['corridor', 'Corridor', { turn: 0, view: 1.24, tint: 0, gain: 1 }], ['shell', 'Shell', { turn: 0.2, view: 1.13, tint: 0, gain: 1 }],
  ['petals', 'Petals', { turn: (2 * Math.PI) / 5, view: 1.2, tint: 0.62, gain: 1 }], ['weather', 'Weather', { turn: 0.42, view: 0.98, tint: 0.85, gain: 1 }],
];
/** The one line that every move obeys, as it is written. */
const beneath = laws.split('\n').find((l) => l.startsWith('export const act')) ?? '';
const words = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit; kit.haze(22, 58);
  const wood = '#f3cfa0', deep = '#6d1810', box = new THREE.BoxGeometry(1, 1, 1);
  const gilt = kit.ink({ color: plate.accent, round: true, density: 6 }), giltFlat = kit.ink({ color: plate.accent, density: 6 }), pale = kit.ink({ color: wood, round: true, density: 7 }), dark = kit.ink({ color: deep, density: 5 }), roundDark = kit.ink({ color: deep, round: true, density: 5 });
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = V(0, 1, 0), T = V(0, 0, 0);
  const skin = scene.children.find((o) => o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial && 'tInner' in o.material.uniforms);

  // --- the hall ---
  const stage = kit.mesh(new THREE.CylinderGeometry(17, 17.6, 0.7, 72), kit.ink({ color: '#8a2013', line: '#dd8d6c', density: 2.6 })); stage.position.y = FLOOR - 0.35;
  const under = kit.mesh(new THREE.CylinderGeometry(19.5, 20, 0.9, 72), dark); under.position.y = FLOOR - 1.15; const pit = kit.mesh(new THREE.CylinderGeometry(19, 12, 26, 48), roundDark); pit.position.y = FLOOR - 14.5;
  { // Curtains, seen only from inside, so that they never stand in the way of anyone coming in.
    const g = new THREE.CylinderGeometry(29, 29, 100, 288, 1, true), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), r = 29 + 1.1 * Math.sin(a * 36) + 0.5 * Math.sin(a * 17); p.setX(i, Math.sin(a) * r); p.setZ(i, Math.cos(a) * r); } g.computeVertexNormals();
    const c = new THREE.Mesh(g, kit.ink({ color: '#8a2013', line: '#c8573f', density: 1.6, round: true, side: THREE.BackSide })); c.position.y = 6; scene.add(c);
  }
  // Far off, more puppets than anyone could be working.
  const crowd = Math.round(44 * quality.amount), doll = mergeGeometries([
    new THREE.SphereGeometry(0.42, 12, 9).translate(0, 1.75, 0), new THREE.ConeGeometry(0.75, 1.9, 12).translate(0, 0.45, 0), ...[-1, 1].flatMap((s) => [new THREE.CylinderGeometry(0.1, 0.1, 1.5, 6).rotateZ(s * 0.7).translate(s * 0.72, 0.62, 0), new THREE.CylinderGeometry(0.12, 0.1, 1.4, 6).translate(s * 0.28, -1.1, 0), new THREE.CylinderGeometry(0.045, 0.045, 40, 4).translate(s * 1.15, 20, 0)]), new THREE.CylinderGeometry(0.045, 0.045, 40, 4).translate(0, 22, 0),
  ].map((g) => g.toNonIndexed())), dolls = new THREE.InstancedMesh(doll, kit.ink({ color: '#ffffff', round: true, density: 6 }), crowd); dolls.frustumCulled = false; scene.add(dolls);
  // None hangs in front of the glass.
  const spots = Array.from({ length: 200 }, (_, i) => i).filter((i) => Math.cos(i * 2.39996 + 0.4) < 0.45).slice(0, crowd);
  const hang = (t: number) => { for (let j = 0; j < crowd; j++) { const i = spots[j]!, a = i * 2.39996 + 0.4, r = 14.5 + 11 * Math.sqrt((j + 1) / crowd), s = 0.8 + 0.5 * Math.abs(Math.sin(i * 4.1)); dolls.setMatrixAt(j, M.compose(T.set(Math.sin(a) * r, 5 + 8.5 * Math.sin(i * 2.3), Math.cos(a) * r), Q.setFromEuler(E.set(0, a + Math.PI + 0.5 * Math.sin(i + t * 0.31), 0.06 * Math.sin(t * 0.7 + i))), new THREE.Vector3(s, s, s))); } dolls.instanceMatrix.needsUpdate = true; };
  hang(0); for (let i = 0; i < crowd; i++) dolls.setColorAt(i, new THREE.Color([plate.second, plate.accent, wood, '#c24a33'][i % 4]!));

  // --- the glass and its frame ---
  const feed = makeFeed({ low: 384, medium: 512, high: 768 }[quality.name], C, R, ['#2a0705', '#a5281a', plate.second, plate.accent, plate.ink]);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(R, 96), feed.glass); glass.position.copy(C); scene.add(glass);
  const frame = new THREE.Group(); frame.position.copy(C); scene.add(frame);
  const ring = (r: number, w: number, m: THREE.Material, z = 0) => { const x = kit.mesh(new THREE.TorusGeometry(r, w, 12, 96), m, frame); x.position.z = z; return x; };
  ring(R + 0.16, 0.2, gilt, 0.05); ring(R + 0.95, 0.62, kit.ink({ color: '#a5281a', round: true, density: 5 }), -0.35); ring(R + 1.75, 0.26, gilt, -0.05);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 8), gilt, 72); for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; beads.setMatrixAt(i, M.makeTranslation(Math.sin(a) * (R + 2.15), Math.cos(a) * (R + 2.15), -0.1)); } beads.castShadow = true; frame.add(beads);
  const bulbs = Array.from({ length: 16 }, (_, i) => { const a = (Math.floor(i / 4) * Math.PI) / 2 + ((i % 4) - 1.5) * 0.27, b = kit.mesh(new THREE.SphereGeometry(0.33, 18, 12), kit.ink({ round: true, density: 7 }), frame); b.position.set(Math.sin(a) * (R + 0.95), Math.cos(a) * (R + 0.95), 0.22); return b; });
  // It stands on two carved feet, and one bent arm holds the thing at its centre.
  for (const s of [-1, 1]) { const f = kit.mesh(box, giltFlat); f.scale.set(0.9, 4.2, 1.3); f.position.set(s * 4.6, FLOOR + 1.6, -0.3); f.rotation.z = s * 0.42; const b = kit.mesh(new THREE.CylinderGeometry(1, 1.25, 0.6, 24), gilt); b.position.set(s * 5.5, FLOOR + 0.3, -0.3); }
  const [sx, sy, sz] = kit.chamber.seed, arm = kit.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(sx, C.y - R - 0.6, 0.5), V(sx + 0.2, C.y - R + 1.2, 1.9), V(sx, sy - 2.2, 1.6), V(sx, sy - 0.98, sz)]), 32, 0.1, 8), gilt); arm.castShadow = false;
  const hold = kit.mesh(new THREE.TorusGeometry(kit.chamber.seedRadius + 0.13, 0.1, 10, 48), gilt); hold.position.set(sx, sy, sz); hold.castShadow = false;
  // Behind it, on the back of the glass, is the only thing here that nothing here can change.
  const back = kit.mesh(new THREE.CylinderGeometry(R + 1.3, R + 1.3, 0.3, 72), dark); back.rotation.x = Math.PI / 2; back.position.set(C.x, C.y, -0.75);
  const text = codeSheet(plate.ink, '#2a0705'); text.position.set(C.x, C.y, -0.93); text.rotation.y = Math.PI; scene.add(text);

  // --- the puppets, each of whom works the other ---
  const string = kit.ink({ color: plate.ink, round: true, density: 9, glow: 0.7 }), unit = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
  const link = (m: THREE.Material, r: number, to?: THREE.Object3D) => { const x = kit.mesh(unit, m, to); return (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), l = d.length(); x.position.copy(a); x.quaternion.setFromUnitVectors(UP, d.divideScalar(l || 1)); x.scale.set(r, l, r); }; };
  const ball = (r: number, m: THREE.Material) => kit.mesh(new THREE.SphereGeometry(r, 18, 12), m);
  function puppet(s: number, colour: string) {
    const coat = kit.ink({ color: colour, round: true, density: 6 }), group = new THREE.Group(); scene.add(group);
    const head = new THREE.Group(); scene.add(head); const skull = kit.mesh(new THREE.SphereGeometry(0.98, 28, 20), pale, head); skull.scale.set(0.9, 1.12, 0.95);
    const nose = kit.mesh(new THREE.ConeGeometry(0.17, 0.75, 10), kit.ink({ color: colour, round: true, density: 9 }), head); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.05, 1.15);
    for (const e of [-1, 1]) { const x = kit.mesh(new THREE.SphereGeometry(0.13, 12, 8), kit.ink({ color: '#2a0705', round: true }), head); x.position.set(e * 0.33, 0.22, 0.87); const cheek = kit.mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 16), coat, head); cheek.rotation.x = Math.PI / 2; cheek.position.set(e * 0.52, -0.24, 0.74); }
    const mouth = kit.mesh(new THREE.TorusGeometry(0.27, 0.05, 6, 16, Math.PI), kit.ink({ color: '#2a0705' }), head); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.42, 0.83);
    const hat = kit.mesh(new THREE.ConeGeometry(0.86, 1.7, 20), coat, head); hat.position.y = 1.5; const brim = kit.mesh(new THREE.TorusGeometry(0.84, 0.13, 8, 28), gilt, head); brim.rotation.x = Math.PI / 2; brim.position.y = 0.72; const bob = kit.mesh(new THREE.SphereGeometry(0.2, 12, 8), gilt, head); bob.position.y = 2.4;
    const body = new THREE.Group(); scene.add(body); const torso = kit.mesh(new THREE.CylinderGeometry(0.72, 1.28, 2.9, 20), coat, body); torso.position.y = 0.2; const ruff = kit.mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.24, 14), pale, body); ruff.position.y = 1.72; const hem = kit.mesh(new THREE.TorusGeometry(1.27, 0.14, 8, 28), gilt, body); hem.rotation.x = Math.PI / 2; hem.position.y = -1.25; for (const y of [0.9, 0.2, -0.5]) { const b = kit.mesh(new THREE.SphereGeometry(0.13, 10, 8), gilt, body); b.position.set(0, y, 0.95 - y * 0.12); }
    const limbs = Array.from({ length: 8 }, (_, i) => link(i < 4 ? coat : pale, i < 4 ? 0.27 : 0.25)), joints = Array.from({ length: 8 }, (_, i) => ball(i < 4 ? 0.32 : 0.36, i < 4 ? gilt : pale)), shoes = [0, 1].map(() => { const x = kit.mesh(new THREE.SphereGeometry(0.5, 16, 10), gilt); x.scale.set(0.8, 0.6, 1.4); return x; });
    const cross = new THREE.Group(); scene.add(cross); for (const [w, d] of [[2.6, 0.24], [0.24, 1.5]] as const) kit.mesh(box, giltFlat, cross).scale.set(w, 0.2, d);
    const strings = Array.from({ length: 9 }, () => link(string, 0.035));
    for (const o of [head, body, cross]) kit.tap(o, () => touch(s));
    const bend = (a: THREE.Vector3, b: THREE.Vector3, len: number, out: THREE.Vector3) => { const mid = a.clone().add(b).multiplyScalar(0.5), d = a.distanceTo(b); return mid.addScaledVector(out, Math.sqrt(Math.max(0.02, len * len - (d * d) / 4))); };
    const X = s * 10.4, state = { hooks: [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], cross };
    return { state, strings, pose(q: number) {
      const lift = q * 0.5, tip = q * 0.13, chest = V(X + q * 0.35, FLOOR + 5.6 + Math.abs(q) * 0.12, 0.3); body.position.set(chest.x, chest.y - 0.7, chest.z); body.rotation.set(0, -s * 0.35, tip);
      head.position.set(chest.x - Math.sin(tip) * 2.2, chest.y + 2.35, chest.z + 0.1); head.rotation.set(-0.25 + 0.12 * q, -s * 0.55, tip * 2.2);
      const inner = V(chest.x - s * 0.95, chest.y + 0.65, chest.z + 0.1), outer = V(chest.x + s * 0.95, chest.y + 0.65, chest.z + 0.1);
      const grip = V(X - s * 1.75, FLOOR + 10.1 + lift, 1.5), free = V(X + s * 2.2, chest.y + 0.15 + q * 1.25, 1.3), e1 = bend(inner, grip, 2, V(-s * 0.85, -0.5, 0.2).normalize()), e2 = bend(outer, free, 1.5, V(s * 0.5, -0.85, 0).normalize());
      const hips = [-1, 1].map((k) => V(chest.x + k * 0.55, chest.y - 2, chest.z)), up = Math.max(0, -q) * 1.1, feet = [V(X - s * 0.65, FLOOR + 0.3, 0.7), V(X + s * 0.75, FLOOR + 0.3 + up, 0.7 + up * 0.3)], legs = s < 0 ? [hips[1]!, hips[0]!] : hips, k1 = bend(legs[0]!, feet[0]!, 1.8, V(0, 0, 1)), k2 = bend(legs[1]!, feet[1]!, 1.8, V(s * 0.3, 0.2, 0.93).normalize());
      const seg = [[inner, e1], [outer, e2], [legs[0]!, k1], [legs[1]!, k2], [e1, grip], [e2, free], [k1, feet[0]!], [k2, feet[1]!]] as const; seg.forEach(([a, b], i) => limbs[i]!(a, b)); [e1, e2, k1, k2, grip, free, inner, outer].forEach((p, i) => joints[i]!.position.copy(p)); feet.forEach((p, i) => shoes[i]!.position.set(p.x, p.y, p.z + 0.25));
      cross.position.set(grip.x, grip.y + 0.35, grip.z); cross.rotation.set(0, 0, q * 0.38);
      head.updateMatrixWorld(); state.hooks[0]!.set(0, 2.5, 0).applyMatrix4(head.matrixWorld); state.hooks[1]!.copy(free); state.hooks[2]!.copy(k2); cross.updateMatrixWorld();
    } };
  }
  const pair = [puppet(-1, plate.accent), puppet(1, plate.second)] as const;
  const wheelAt = (s: number, high: boolean) => V(s * 6.6, high ? 11.6 : 10.5, high ? 0.2 : 0.9);
  for (const s of [-1, 1]) for (const high of [true, false]) { const p = wheelAt(s, high), w = kit.mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 24), gilt); w.position.copy(p); link(giltFlat, 0.12)(V(s * 2, C.y + R + 1.6, 0), p); }
  function restring() {
    pair.forEach((p, i) => { const s = i ? 1 : -1, other = pair[1 - i]!, first = wheelAt(s, i === 0), second = wheelAt(-s, i !== 0);
      for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.16, from = T.set((k - 1) * 1.2, 0.1, 0).applyMatrix4(p.state.cross.matrixWorld).clone(), a = first.clone().add(V(0, 0.42, o)), b = second.clone().add(V(0, 0.42, o)); p.strings[k * 3]!(from, a); p.strings[k * 3 + 1]!(a, b); p.strings[k * 3 + 2]!(b, other.state.hooks[k]!); } });
  }

  // --- workings ---
  let renderer: THREE.WebGLRenderer | null = null; glass.onBeforeRender = (r) => { renderer = r; };
  let knobs: Knobs = { ...SHAPES[0]![2] }, shape = 'corridor', owed = 0, warm = 30, run = 200, strike: { x: number; y: number; size: number; amount: number; left: number } | null = null;
  let ready: { in: number; x: number; y: number } | null = null, age = 0, before: Uint8Array | null = null, worst = 0, since = 0, here = false, drift = !kit.calm;
  let two: Pair = REST, dancing = false, rows: State = START, moves = 0, mode: 'glass' | 'strings' | 'rules' | 'you' = 'glass', watched = 0, best = 0;
  const seen = readout('seen'), said = readout('said'), ruled = readout('ruled'), clock = h('p', { class: 'readout', 'data-toy': 'watched' });
  const nudge = () => { run = 240; };
  function poke(x = 0.35, y = 0.62) {
    if (!renderer) return; before = null; ready = { in: drift ? 1.2 : 0, x, y }; drift = false; nudge();
    seen.set('Struck.'); if (here) kit.sound.blend([110, 220, 331, 447].map((f, i) => ({ hertz: f, level: 0.5 / (i + 1) })), undefined, 1.6, 0.25);
  }
  kit.tap(glass, (t) => { const p = t.point.clone().sub(C); poke(0.5 + p.x / (2 * R), 0.5 + p.y / (2 * R)); });
  /** Let the picture settle, remember it, and strike. */
  function land(r: THREE.WebGLRenderer, dt: number) { if (!ready || (ready.in -= dt) > 0) return; before = feed.memory(r); worst = since = age = 0; strike = { x: ready.x, y: ready.y, size: 0.3, amount: 1, left: 1.2 }; ready = null; }
  function compare(dt: number) {
    age += dt; if (!before || !renderer || (since += dt) < 0.4) return; since = 0; const now = feed.memory(renderer); let d = 0; for (let i = 0; i < now.length; i++) if (i % 4 < 3) d += Math.abs(now[i]! - before[i]!);
    d /= 255 * 24 * 24 * 3; worst = Math.max(worst, d); if (strike || worst < 0.004) return;
    const back = 1 - d / worst; seen.set(back > 0.9 ? 'It has put itself back. Nothing in the hall told it how.' : `Struck, and mending: ${Math.round(back * 100)} per cent of the way back.`); if (back > 0.9) before = null;
    else if (age > 20) { before = null; seen.set('It has settled into something else. Looked at in this way, it does not hold one shape.'); }
  }
  function touch(s: number) { two = s < 0 ? { ...two, left: two.left + 0.35, vl: two.vl + 1 } : { ...two, right: two.right + 0.35, vr: two.vr + 1 }; dancing = true; nudge(); said.set(`You moved the one on the ${s < 0 ? 'left' : 'right'}. Now see who is moving whom.`); dance(); }
  let dance = () => {};
  const paint = () => bulbs.forEach((b, i) => { const on = lit(rows[Math.floor(i / 4)]!)[i % 4]!, m = b.material as ReturnType<typeof kit.ink>; m.color.set(on ? '#fff3c9' : '#5a130c'); m.ink.uGlow.value = on ? 0.85 : 0; }); paint();
  bulbs.forEach((b, i) => kit.tap(b, () => { if (mode === 'rules') move(Math.floor(i / 4)); }));
  const label = { ...plate, ink: '#2a0705' };
  const cream = (s: ReturnType<typeof sign>) => { (s.material as THREE.MeshBasicMaterial).color.set(plate.ink); return s; };
  const names = ROWS.map((r, i) => { const s = cream(sign([r.toUpperCase()], 288, 72, label, 2.7)), a = ((i - 0.5) * Math.PI) / 2; s.position.set(Math.sin(a) * (R + 1.1), C.y + Math.cos(a) * (R + 1.1), 1); s.visible = false; scene.add(s); return s; });
  let board = () => {};
  function move(i: number) { if (won(rows)) return; rows = act(rows, i); moves++; paint(); nudge(); lit(rows[(i + 1) % 4]!).forEach((on, k) => on && here && kit.sound.pluck(52 + k * 4 + ((i + 1) % 4) * 3, kit.sound.now + k * 0.06, 0.6, 0.12)); ruled.set(won(rows) ? `The board is alight, in ${words(moves, 'move')}. ${moves <= best ? 'Nobody can do it in fewer.' : `It can be done in ${best}.`}` : words(moves, 'move')); board(); }

  // What the visitor has let go hangs before the glass, so that the mirror has it too.
  const tags = Array.from({ length: 6 }, (_, i) => { const s = cream(sign([''], 640, 72, label, 4.6)); s.position.set((i % 2 ? 1 : -1) * 2.5, C.y + 3 - i * 1.15, 0.7 + i * 0.05); s.rotation.z = Math.sin(i * 2.1) * 0.08; s.visible = false; scene.add(s); return s; });
  function hangTags(on: boolean) { const lost = read().lost.slice(-6); tags.forEach((t, i) => { t.visible = on && i < lost.length; if (t.visible) (t.userData.write as (x: string[]) => void)([lost[i]!.what]); }); nudge(); }

  // --- the panel ---
  let body = h('div', {});
  function glassPart(): HTMLElement {
    const knob = (id: keyof Knobs, label: string, min: number, max: number, step: number, show: (v: number) => string) => slider(id, label, { min, max, step, value: knobs[id], show }, (v) => { knobs = { ...knobs, [id]: v }; shape = ''; drift = false; before = null; nudge(); });
    return h('div', {}, h('p', {}, 'A camera looks at the glass, and the glass shows what the camera sees. That is all that is going on.'),
      choice('shape', 'A way of looking', SHAPES.map(([id, name]) => [id, name] as const), shape, (id) => { shape = id; knobs = { ...SHAPES.find((s) => s[0] === id)![2] }; drift = false; before = null; nudge(); seen.set(''); open(); }),
      knob('turn', 'Turn the eye', 0, Math.PI, 0.01, (v) => `${Math.round((v * 180) / Math.PI)}°`), button('poke', 'Strike the glass', () => poke()), seen.el,
      more('mirror', 'More to play with', knob('view', 'How much it takes in', 0.9, 1.6, 0.01, (v) => `${Math.round(v * 100)}%`), knob('tint', 'Change of shade at each look', 0, 1, 0.01, (v) => (v ? `${Math.round(v * 100)}%` : 'none')),
      button('behind', 'Look behind it', () => { kit.look({ focus: [0, C.y, 0], yaw: Math.PI, pitch: 0.05, dist: 21 }); }), button('front', 'Come round again', () => kit.look(null))));
  }
  function stringsPart() {
    const row = h('div', {}); dance = () => row.replaceChildren(button('left', 'Move the left one', () => touch(-1)), button('right', 'Move the right one', () => touch(1)), dancing ? button('still', 'Hold them both still', () => { two = REST; dancing = false; kit.letGo('a dance that two puppets were making each other do'); said.set('Still. Neither will ever begin by itself.'); dance(); }) : ''); dance();
    return h('div', {}, h('p', {}, 'Each puppet holds the strings of the other. Nobody is above them.'), row, said.el);
  }
  function rulesPart() {
    best ||= shortest(START)!.length; const grid = h('div', {}), again = button('again', 'Start again', () => { rows = START; moves = 0; ruled.set(''); paint(); nudge(); board(); });
    board = () => { const done = won(rows); grid.replaceChildren(...ROWS.map((r, i) => h('div', { style: 'display:flex;align-items:center;justify-content:space-between' }, button(`act-${i}`, `${r[0]!.toUpperCase()}${r.slice(1)} acts on ${ROWS[(i + 1) % 4]}`, () => { move(i); grid.querySelector<HTMLElement>(`[data-toy=act-${i}]`)?.focus(); }, { disabled: done }), h('p', { style: 'font-size:1.3rem;letter-spacing:.2em;margin:0 0 .4em', role: 'img', 'aria-label': `${r}: ${lit(rows[i]!).map((x) => (x ? 'lit' : 'dark')).join(', ')}` }, lit(rows[i]!).map((x) => (x ? '●' : '○')).join(''))))); }; board();
    return h('div', {}, h('p', {}, 'A puzzle. Try to light all four lamps in the bottom row. Press a row, and wherever it is lit it switches the lamp below it: on goes off, and off goes on. So each row can change the one under it. And the bottom row changes the top one.'), grid, again, ruled.el,
      h('details', {}, h('summary', {}, 'And what can no move change?'), h('p', {}, 'That a lit lamp flips the one after it. No row says so, and no row can unsay it. It is written one level down, in the code of this page:'), h('pre', { tabindex: '0', 'aria-label': 'The rule under the rules' }, beneath)));
  }
  function youPart() {
    const k = read(), been = CHAMBERS.filter((c) => k.been.includes(c.id)), left = CHAMBERS.filter((c) => !k.been.includes(c.id)), lost = k.lost, lastOne = lost.at(-1); watched = 0; tick();
    return h('div', {}, h('p', {}, `You have been in ${words(been.length, 'place')} of ${ORDER.length} on this loop${left.length ? '' : ', which is all of them'}: ${been.map((c) => c.name.toLowerCase()).join('; ')}.`),
      h('p', {}, lastOne ? `You have let go of ${words(lost.length, 'thing')}. The last was ${lastOne.what}. ${lost.length > 1 ? 'Some of them are' : 'It is'} hanging in front of the glass, so the mirror has ${lost.length > 1 ? 'them' : 'it'} now, all the way in.` : 'You have not let go of anything yet. That is allowed.'),
      h('p', {}, k.found.length ? `You found ${words(k.found.length, 'thing')} that nobody pointed out to you.` : 'There are things here that nobody will point out to you. You have time.'),
      h('p', {}, 'This is not all you are. It is only what one page could see of you. It is kept in this browser and has never been sent anywhere.'), clock);
  }
  const tick = () => { clock.textContent = `You have been reading about yourself for ${words(Math.floor(watched), 'second')}, counting this.`; };
  const VIEWS = { glass: null, strings: { focus: [-2.6, 2.4, 0], yaw: 0, pitch: 0.06, dist: 32 }, rules: { focus: [0, 1.9, 0], yaw: 0, pitch: 0.02, dist: 23 }, you: { focus: [0, 1.9, 0], yaw: 0, pitch: 0.02, dist: 19 } } as const;
  function open() { board = dance = () => {}; names.forEach((n) => { n.visible = mode === 'rules'; }); hangTags(mode === 'you'); body.replaceChildren(mode === 'glass' ? glassPart() : mode === 'strings' ? stringsPart() : mode === 'rules' ? rulesPart() : youPart()); }

  pair.forEach((p) => p.pose(0)); restring(); if (!kit.calm) { two = { ...REST, left: 0.3 }; dancing = true; }
  let phase = 0, lastSign = 0;
  return {
    update(dt, t, isHere) {
      here = isHere;
      if (dancing) { two = pull(two, dt); pair[0].pose(two.left); pair[1].pose(two.right); restring(); const g = Math.sign(two.left); if (g !== lastSign && here && mode === 'strings') kit.sound.pluck(g > 0 ? 50 : 57, undefined, 1, 0.12, g * -0.5); lastSign = g; } else { pair[0].pose(two.left); pair[1].pose(two.right); restring(); }
      if (!kit.calm) hang(t);
      if (mode === 'you' && here && clock.isConnected) { const w = Math.floor(watched); watched += dt; if (Math.floor(watched) !== w) tick(); if (watched > 12) kit.secret('For twelve seconds you watched yourself watching yourself. Which one of you was counting?'); }
      if (!renderer) return;
      // While nobody touches it, the eye turns a very little, to and fro.
      if (drift) { phase += dt; knobs = { ...knobs, turn: 0.28 * Math.sin(phase * 0.09), view: 1.2 + 0.05 * Math.cos(phase * 0.11) }; }
      const p = kit.camera.position; if (here && p.z > 2) { T.copy(p).sub(C); T.x *= 0.7; T.y = (T.y - 2.4) * 0.7; T.normalize(); if (feed.aim.distanceTo(T) > 0.003) nudge(); feed.aim.lerp(T, 1 - Math.exp(-dt * 5)).normalize(); }
      owed += dt; if (owed < (here ? 1 / 32 : 0.25) && !warm) return;
      const step = Math.min(0.1, owed); owed = 0; if (kit.calm && run <= 0 && !strike && !ready) return; run--;
      if (strike) { strike.left -= step; if (strike.left <= 0) strike = null; }
      const shadow = kit.sun.shadow.autoUpdate; kit.sun.shadow.autoUpdate = false; if (skin) skin.visible = false; names.forEach((n) => { n.visible = false; });
      for (let i = warm ? 6 : 1; i > 0; i--) feed.step(renderer, scene, knobs, warm ? 2 : step, strike ?? undefined);
      warm = Math.max(0, warm - 6); names.forEach((n) => { n.visible = mode === 'rules'; });
      if (skin) skin.visible = true; kit.sun.shadow.autoUpdate = shadow; land(renderer, step); compare(step);
    },
    controls() {
      const pick = choice('part', 'What to look at', [['glass', 'The glass'], ['strings', 'The strings'], ['rules', 'The rules'], ['you', 'You']] as const, mode, (m) => { mode = m; kit.look(VIEWS[m] as never); open(); });
      body = h('div', {}); open(); if (VIEWS[mode]) kit.look(VIEWS[mode] as never); return h('div', {}, pick, body);
    },
    leave() { hangTags(false); before = ready = null; strike = null; watched = 0; },
  };
};

/** The real text of feed.ts, the file that makes the mirror look at itself. */
function codeSheet(ink: string, ground: string) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const lines: string[] = []; for (const l of code.split('\n')) for (let i = 0; i === 0 || i < l.length; i += 92) lines.push(l.slice(i, i + 92));
  const write = () => { x.fillStyle = ground; x.fillRect(0, 0, 1024, 1024); x.fillStyle = ink; x.font = '400 17px "Courier Prime", monospace'; lines.slice(0, 50).forEach((l, i) => x.fillText(l, 60, 40 + i * 20)); t.needsUpdate = true; };
  write(); void document.fonts.load('400 17px "Courier Prime"').then(write);
  return new THREE.Mesh(new THREE.CircleGeometry(R + 1.1, 72), new THREE.MeshBasicMaterial({ map: t }));
}
