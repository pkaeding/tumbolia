import * as THREE from 'three';
import { CASTES, Colony, DEEP, HILL, NX, NZ, STEP, WIDE, type Sign } from '../../core/colony';
import type { View } from '../../engine/journey';
import type { Build } from '../../engine/kit';
import { flat } from '../../engine/ink';
import { button, choice, h, readout, slider } from '../../ui/dom';
import { AntInk, antShape } from './ant';
import { footing, height } from './sand';

const LEVELS = ['One ant', 'A small team', 'The scent', 'The shapes', 'The whole colony'] as const;
const ASK: readonly (readonly [Sign, string])[] = [['eye', 'Can you see me?'], ['WHOLE', 'What are you?'], ['ATOMS', 'What are your ants?'], ['YOU', 'Who is reading this?'], ['NOW', 'When did you decide that?'], ['face', 'Are you happy?']];
const SAID: Record<Sign, string> = { eye: 'an eye', face: 'a face', WHOLE: '“WHOLE”', ATOMS: '“ATOMS”', YOU: '“YOU”', NOW: '“NOW”', IOU: '“I O U”' };
const LONG = 0.44;

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit;
  kit.haze(34, 74);
  const many = Math.round(3900 * quality.amount), ants = new Colony(many, 1979, 'eye', true);
  const rnd = (() => { let s = 11; return () => (s = (s * 48271) % 2147483647) / 2147483647; })();

  // --- sand, painted with what it smells of ---
  const rings = 150, spokes = 180, land = new THREE.BufferGeometry(), at: number[] = [], uv: number[] = [], tri: number[] = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= spokes; k++) {
    const t = i / rings, r = 0.02 + 5 * t + 37 * t ** 2.6, a = (k / spokes) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    at.push(x, height(x, z), z); uv.push(x / WIDE + 0.5, z / DEEP + 0.5);
    if (i < rings && k < spokes) { const c = i * (spokes + 1) + k, d = c + spokes + 1; tri.push(c, c + 1, d, c + 1, d + 1, d); }
  }
  land.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); land.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); land.setIndex(tri); land.computeVertexNormals();
  { const n = land.getAttribute('normal'), c: number[] = [], lee = new THREE.Color('#d08a3c'), lit = new THREE.Color('#ffffff'), q = new THREE.Color(); for (let i = 0; i < n.count; i++) { q.copy(lit).lerp(lee, Math.min(0.8, Math.max(0, 0.93 - n.getY(i)) * 3.4)); c.push(q.r, q.g, q.b); } land.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const paint = new Uint8Array(NX * NZ * 4).fill(255), smell = new THREE.DataTexture(paint, NX, NZ); smell.colorSpace = THREE.SRGBColorSpace; smell.magFilter = smell.minFilter = THREE.LinearFilter;
  const sand = kit.ink({ color: '#ffffff', density: 3.2, vertexColors: true }); sand.map = smell;
  const ground = kit.mesh(land, sand); ground.castShadow = false;
  kit.tap(ground, ({ point }) => touch(point.x, point.z));
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
  const DRY = rgb('#fbdc92'), DAMP = rgb('#d39a48'), BLUE = rgb(plate.accent);
  let wet = 0, show = 0;
  function dye() {
    for (let i = 0; i < NX * NZ; i++) {
      const x = i % NX, z = Math.floor(i / NX), inside = x > 0 && x < NX - 1 && z > 0 && z < NZ - 1, t = inside ? ants.trail[i]! : 0;
      const s = inside ? Math.min(1, ants.signal[i]! * 0.55 + t * 0.7) * show : 0, d = Math.min(1, wet * 0.75 + Math.min(1, t * 1.4) * 0.5 * (1 - show));
      for (let k = 0; k < 3; k++) { const c = DRY[k]! + (DAMP[k]! - DRY[k]!) * d; paint[i * 4 + k] = c + (BLUE[k]! - c) * s; }
    }
    smell.needsUpdate = true;
  }

  // --- the ants ---
  const skin = new AntInk(plate, { color: '#ffffff', density: 16, round: true }), crowd = new THREE.InstancedMesh(antShape(quality.name === 'high'), skin, many);
  crowd.frustumCulled = false; crowd.castShadow = quality.name === 'high'; scene.add(crowd);
  const blue = new THREE.Color(plate.accent), dark = new THREE.Color('#4a2917'), red = new THREE.Color(plate.second), pale = new THREE.Color('#d3a75c'), tints = CASTES.map((_, i) => (i === 3 ? red.clone() : i === 1 ? new THREE.Color('#6b3a1c') : dark));
  const shade = Array.from({ length: many }, () => rnd()), light = new THREE.Color('#94582e'), want = Array.from({ length: many }, (_, i) => tints[ants.caste[i]!]!.clone()), have = want.map((c) => c.clone());
  want.forEach((c, i) => crowd.setColorAt(i, c));
  // Porters carry petals, held up like sails.
  const petal = new THREE.Shape(); petal.moveTo(0, 0); petal.bezierCurveTo(-0.5, 0.35, -0.42, 1, -0.12, 0.86); petal.lineTo(0, 1.02); petal.lineTo(0.12, 0.86); petal.bezierCurveTo(0.42, 1, 0.5, 0.35, 0, 0);
  const loads = Array.from({ length: many }, (_, i) => i).filter((i) => ants.caste[i] === 1);
  const sails = new THREE.InstancedMesh(new THREE.ShapeGeometry(petal, 5), kit.ink({ color: plate.accent, side: THREE.DoubleSide, density: 12 }), loads.length); sails.frustumCulled = false; sails.castShadow = quality.shadow > 0; scene.add(sails);

  const M = new THREE.Matrix4(), f = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function place(ahead: number) {
    for (let i = 0, load = 0; i < many; i++) {
      const carry = ants.caste[i] === 1;
      if (!ants.alive[i]) { crowd.setMatrixAt(i, zero); if (carry) sails.setMatrixAt(load++, zero); continue; }
      const a = ants.heading[i]!, x = ants.x[i]! + Math.cos(a) * ants.pace[i]! * ahead, z = ants.z[i]! + Math.sin(a) * ants.pace[i]! * ahead, y = footing(x, z), e = 0.2;
      up.set((y - footing(x + e, z)) / e, 1, (y - footing(x, z + e)) / e).normalize();
      f.set(Math.cos(a), 0, Math.sin(a)); f.addScaledVector(up, -f.dot(up)).normalize(); side.crossVectors(f, up);
      const s = LONG * CASTES[ants.caste[i]!]!.size * (level < 2 && i === hero ? 1.35 : 1); M.makeBasis(f, up, side); M.scale(side.set(s, s, s)); M.setPosition(x, y, z); crowd.setMatrixAt(i, M);
      if (carry) { const w = 0.62 + (i % 5) * 0.07; f.set(Math.cos(a) * 0.35 * s, 0, Math.sin(a) * 0.35 * s); M.makeRotationY(-a + (i % 7) * 0.12); M.multiply(TILT); M.scale(side.set(w * 0.62, w * 0.62, w * 0.62)); M.setPosition(x + f.x, y + 0.24 * s, z + f.z); sails.setMatrixAt(load++, M); }
    }
    crowd.instanceMatrix.needsUpdate = sails.instanceMatrix.needsUpdate = true;
  }

  // --- things lying about ---
  const grains = Math.round(900 * quality.amount), grit = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), kit.ink({ color: '#ffffff', density: 9 }), grains); grit.receiveShadow = true;
  const tint = [new THREE.Color('#e2a651'), new THREE.Color('#f7e0a6'), new THREE.Color('#c9803f')];
  for (let i = 0; i < grains; i++) {
    const heap = i < grains * 0.62, a = rnd() * 7, r = heap ? HILL + 0.1 + rnd() ** 1.5 * 2.1 : 13 + rnd() * 20, x = Math.cos(a) * r * (heap ? 1 : 1.25), z = Math.sin(a) * r * (heap ? 1 : 0.8), s = heap ? 0.05 + rnd() * 0.1 : 0.06 + rnd() ** 6 * 0.7;
    M.makeRotationFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); M.scale(side.set(s, s * 0.75, s)); M.setPosition(x, height(x, z) + s * 0.3, z); grit.setMatrixAt(i, M); grit.setColorAt(i, tint[i % 3]!);
  }
  scene.add(grit);
  const straw = kit.ink({ color: '#dba94b', density: 6, side: THREE.DoubleSide }), green = kit.ink({ color: '#a9b98a', density: 6, side: THREE.DoubleSide });
  /** A blade of grass: a bent strip with a fold down the middle. To an ant it is a tree. */
  function blade(x: number, z: number, way: number, tall: number, bend: number, wide: number, m: THREE.Material) {
    const p: number[] = [], t: number[] = [], n = 22, y0 = height(x, z) - 0.4;
    for (let i = 0; i <= n; i++) { const u = i / n, w = wide * (1 - u) ** 0.7 * (0.5 + u * 1.4), out = bend * u ** 2.1, y = y0 + tall * (u - 0.35 * u ** 3.2), c = Math.cos(way), s = Math.sin(way); for (const k of [-1, 0, 1]) p.push(x + c * out - s * k * w, y + (k ? w * 0.45 : 0), z + s * out + c * k * w); if (i < n) for (const k of [0, 1]) { const q = i * 3 + k; t.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(t); g.computeVertexNormals(); kit.mesh(g, m);
  }
  for (const [x, z, way] of [[16.5, 9.5, 3.3], [-18, -4, 0.2], [17.5, -10, 2.6], [-15, -14.5, 0.9]] as const)
    for (let i = 0; i < 6; i++) blade(x + rnd() * 1.6, z + rnd() * 1.6, way + (i - 2.5) * 0.42, 5 + rnd() * 5, 3 + rnd() * 5, 0.2 + rnd() * 0.16, i % 3 ? straw : green);
  // A fallen cornflower, which is where the petals come from.
  const flower = new THREE.Group(), blueInk = kit.ink({ color: plate.accent, density: 7, side: THREE.DoubleSide }); flower.position.set(-15.4, height(-15.4, -7.6) + 0.7, -7.6); flower.rotation.set(0.5, 0.3, 0.35); scene.add(flower);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9 - ring; i++) { const g = new THREE.Group(), q = kit.mesh(new THREE.ShapeGeometry(petal, 6), blueInk, g); q.scale.setScalar(2.5 - ring * 0.6); q.rotation.x = -1.25 + ring * 0.38; g.rotation.y = (i / (9 - ring)) * Math.PI * 2 + ring * 0.4; flower.add(g); }
  const heart = kit.mesh(new THREE.SphereGeometry(0.55, 14, 10), kit.ink({ color: plate.second, round: true, density: 9 }), flower); heart.position.y = 0.25;

  // --- rain ---
  const drops = 260, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.3, 0.035), flat(plate.accent, 0.75), drops), fall = Array.from({ length: drops }, () => [rnd() * 40 - 20, rnd() * 16, rnd() * 30 - 14] as [number, number, number]); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let raining = 0, beat = 0;

  // --- what is lit, by level ---
  let level = 4, hero = 0, shapes = 0, moved = true, lag = 0, look = 0, busy = 0, talk = true, quiet = 0, met = false, muttered = false, before: Sign = 'eye';
  const eyeAt: [number, number, number] = [0, 0, 0], follow = { focus: eyeAt, yaw: 0.35, pitch: 0.5, dist: 3 } as View & { dist: number; pitch: number };
  const line = readout('says', ''), state = readout('level-note', '');
  function pick() { let best = 1e9; for (let i = 0; i < many; i++) { const d = Math.hypot(ants.x[i]! - 2, ants.z[i]! - 6.4); if (ants.alive[i] && ants.caste[i] === 0 && d < best) { best = d; hero = i; } } }
  function colour() {
    const team = level === 1, hx = ants.x[hero]!, hz = ants.z[hero]!, hc = Math.cos(ants.heading[hero]!), hs = Math.sin(ants.heading[hero]!), found = level === 3 ? ants.shapes() : null; let mates = 0;
    if (found) shapes = found.count;
    const four = [pale, red, blue, dark, new THREE.Color('#e08a2e')];
    for (let i = 0; i < many; i++) {
      const w = want[i]!; w.copy(tints[ants.caste[i]!]!);
      if (level < 2 || ants.caste[i]! < 3) w.copy(dark).lerp(light, shade[i]! ** 2 * (level < 2 ? 1 : 0.6));
      if (team && Math.hypot(ants.x[i]! - hx, ants.z[i]! - hz) < 2.4 && Math.cos(ants.heading[i]!) * hc + Math.sin(ants.heading[i]!) * hs > 0.6) { w.copy(blue); mates++; }
      if (level < 2 && i === hero) w.copy(red);
      if (level === 2) w.copy(pale);
      if (found) w.copy(found.of[i] ? four[1 + ((found.of[i]! - 1) % 4)]! : pale);
    }
    state.set(level === 0 ? 'The red one is only following its nose. Can you see the message from here?' : level === 1 ? `${mates} ants near the red one are walking its way. Nobody asked them to.` : level === 2 ? 'Blue sand smells. The scent leads the ants, and the ants lay more of it.' : level === 3 ? `${shapes} ${shapes === 1 ? 'shape' : 'shapes'} in the crowd, coloured apart. No ant is told which it is in.` : 'There it is.');
  }
  const dial = () => slider('level', 'Look at', { min: 0, max: 4, value: level, show: (v) => LEVELS[v]! }, go); let turned: HTMLElement | null = null;
  /** The visitor left the view, so the colony is seen whole again, and the slider says so. */
  function surface() { level = 4; colour(); moved = true; if (turned) { const d = dial(); turned.replaceWith(d); turned = d; } }
  function go(n: number) {
    level = n; quiet = 0; met = true; if (n < 2) pick();
    if (n < 2) { eyeAt[0] = ants.x[hero]!; eyeAt[2] = ants.z[hero]!; eyeAt[1] = height(eyeAt[0], eyeAt[2]) + 0.1; follow.dist = n ? 7.5 : 2.9; follow.pitch = n ? 0.75 : 0.62; kit.look(follow, surface); }
    else kit.look(n === 2 ? { focus: [3, 0, 2.6], yaw: 0.12, pitch: 0.8, dist: 15 } : n === 3 ? { focus: [innerWidth > 800 ? -2 : 0, 0, 1.8], yaw: 0, pitch: 1.1, dist: 31 } : { focus: [0, 0, 1], yaw: 0, pitch: 1.2, dist: 38.6 }, n === 4 ? undefined : surface);
    colour(); moved = true;
  }
  function read() {
    const r = ants.read(), pc = Math.round(r.score * 100);
    line.set(r.sign ? `A computer that can see only the ${ants.living} ants reads this as ${SAID[r.sign]}. It is ${pc} per cent sure.` : `${ants.living} ants, all busy. A computer that can see only the ants cannot read them yet.`);
    if (!r.sign) talk = false;
    else if (!talk && r.sign === ants.sign) { talk = true; [57, 64, 69, 72].forEach((m, i) => kit.sound.pluck(m, kit.sound.now + i * 0.13, 1.4, 0.14, i / 3 - 0.5)); }
    if (r.sign === 'IOU' && muttered && ants.sign === 'IOU') { muttered = false; kit.secret('I O U. A message needs somebody far enough away to read it. Until you came, this was only ants.'); }
  }
  function act(seconds = 14) { busy = Math.max(busy, seconds); quiet = 0; met = true; }
  function ask(s: Sign) { before = s; ants.ask(s); talk = false; act(30); if (level === 4) kit.look(whole()); }
  const whole = (): View => ({ focus: [innerWidth > 800 ? -3 : 0, 0, 2.6], yaw: 0, pitch: 1, dist: 35 });
  function touch(x: number, z: number) { if (Math.abs(x) > WIDE / 2 || Math.abs(z) > DEEP / 2) return; const n = ants.scatter(x, z, 2.6); act(20); for (let i = 0; i < Math.min(8, 2 + n / 30); i++) setTimeout(() => kit.sound.tick(0.05, 900 + Math.random() * 1800), i * 40); }
  dye(); place(0); read(); colour();

  return {
    update(dt, _t, here) {
      const run = !kit.calm || busy > 0; busy = Math.max(0, busy - dt);
      if (run) {
        lag = Math.min(lag + dt, 0.12);
        while (lag >= STEP) { ants.step(); lag -= STEP; }
        skin.walk.value += dt * 15; moved = true;
      }
      wet = Math.max(0, wet - dt * 0.09); show += ((level === 2 ? 1 : 0) - show) * (1 - Math.exp(-dt * 3));
      if (moved) { place(run ? lag : 0); if (++beat % 3 === 0 || !run) dye(); moved = !run && Math.abs(show - (level === 2 ? 1 : 0)) > 0.01; }
      look -= dt; if (look <= 0) { look = 0.4; read(); colour(); }
      const k = 1 - Math.exp(-dt * 6);
      for (let i = 0; i < many; i++) { have[i]!.lerp(want[i]!, k); crowd.instanceColor!.setXYZ(i, have[i]!.r, have[i]!.g, have[i]!.b); } crowd.instanceColor!.needsUpdate = true;
      if (level < 2 && here) { if (!ants.alive[hero]) pick(); const x = ants.x[hero]!, z = ants.z[hero]!, g = 1 - Math.exp(-dt * 2.5); eyeAt[0] += (x - eyeAt[0]) * g; eyeAt[2] += (z - eyeAt[2]) * g; eyeAt[1] += (height(eyeAt[0], eyeAt[2]) + 0.15 - eyeAt[1]) * g; }
      if (raining > 0) {
        raining -= dt; rain.visible = raining > 0;
        fall.forEach((d, i) => { d[1] -= dt * 26; if (d[1] < 0) { d[1] += 16; if (here && i % 9 === 0) kit.sound.tick(0.03, 2200 + (i % 7) * 300); } M.makeTranslation(d[0], d[1], d[2]); rain.setMatrixAt(i, M); }); rain.instanceMatrix.needsUpdate = true;
      }
      // It speaks for itself only to somebody who has met it, sees the whole of it, and has stopped fussing.
      if (here) {
        quiet = met && level === 4 && !ants.scrambled && raining <= 0 ? quiet + dt : 0;
        if (quiet > 28 && ants.sign !== 'IOU') { muttered = true; ants.ask('IOU'); talk = false; busy = 60; kit.say('Nobody asked them anything. But the ants are on the move.'); }
        if (level < 3 && ants.sign === 'IOU') { ants.ask(before); muttered = false; busy = 20; }
      }
    },
    controls() {
      const shuffle = button('scramble', ants.scrambled ? 'Put the smells back' : 'Shuffle the smells', () => { ants.scramble(!ants.scrambled); act(40); shuffle.textContent = ants.scrambled ? 'Put the smells back' : 'Shuffle the smells'; if (ants.scrambled) kit.letGo('a word the colony was in the middle of'); });
      return h('div', {},
        choice('ask', 'Ask the colony', ASK, ants.sign === 'IOU' ? before : ants.sign, ask), line.el,
        (turned = dial()), state.el,
        button('rain', 'Make it rain', () => { ants.rain(); raining = 3.2; wet = 1; act(30); }), button('finger', 'Poke them', () => touch(Math.random() * 16 - 8, Math.random() * 5 - 2)),
        button('cull', 'Take away a third', () => { const n = Math.ceil(ants.living / 3); ants.remove(n); act(); read(); moved = true; kit.letGo(`${n} ants, not one of them missed`); }),
        button('restore', 'All ants back', () => { ants.restore(); act(); read(); }), shuffle);
    },
    playing(open) { if (level === 4 && innerWidth > 800) kit.look(open ? whole() : null); },
    leave() { quiet = 0; met = false; },
  };
};
const TILT = new THREE.Matrix4().makeRotationX(-0.5);
