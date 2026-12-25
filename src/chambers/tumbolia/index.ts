import * as THREE from 'three';
import { CHAMBERS } from '../../content/order';
import { flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import { button, h, readout } from '../../ui/dom';
import { read, secrets, write } from '../../ui/lost';
import { block } from './block';

/** What the bulbs that are nobody's remember. */
const OTHERS = ['the smell of a house you no longer live in', 'the word that was on the tip of a tongue', 'a yawn, stifled', 'the other glove', 'an echo', 'Tuesday',
  'the last note of a song, once it was over', 'a knot, untied', 'the hole in a doughnut', 'your lap, when you stand up', 'a fist, when the hand opens', 'the punchline', 'a promise to ring back', 'the dark, when someone put the light on'];

export const build: Build = (kit) => {
  const { scene, plate, quality } = kit, whirl = new THREE.Group(); scene.add(whirl); kit.haze(20, 58);
  const profile = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const glassShape = profile([[0, 1], [0.35, 0.94], [0.62, 0.72], [0.72, 0.4], [0.64, 0.05], [0.42, -0.3], [0.28, -0.62], [0.26, -0.8]]);
  const capShape = profile([[0.27, -0.78], [0.31, -0.86], [0.27, -0.94], [0.31, -1.02], [0.27, -1.1], [0.14, -1.26], [0, -1.28]]);
  const wireShape = new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI * 1.25);

  // Everyone else's.
  const n = Math.round(520 * quality.amount), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const glass = new THREE.InstancedMesh(glassShape, kit.ink({ round: true, density: 5, color: '#2c2847' }), n), caps = new THREE.InstancedMesh(capShape, kit.ink({ color: plate.second, round: true, density: 8 }), n);
  const spot = (i: number) => { const t = (i + 4) / (n + 4), a = i * 0.41, near = t < 0.3, r = near ? 7 + 20 * t : 27 + 13 * t; return new THREE.Vector3(Math.cos(a) * r, near ? Math.sign(Math.sin(i * 1.7)) * (3.4 + 3.6 * Math.abs(Math.sin(i * 2.9))) : Math.sin(i * 1.7) * 15, Math.sin(a) * r); };
  for (let i = 0; i < n; i++) { const s = 0.45 + 0.4 * Math.abs(Math.sin(i * 5.3)); m.compose(spot(i), q.setFromEuler(e.set(i * 1.3, i * 2.1, i * 0.7)), new THREE.Vector3(s, s, s)); glass.setMatrixAt(i, m); caps.setMatrixAt(i, m); glass.setColorAt(i, new THREE.Color('#ffffff')); }
  whirl.add(glass, caps);

  // Flames without candles.
  const flameShape = profile([[0, -0.5], [0.2, -0.38], [0.27, -0.12], [0.2, 0.2], [0.08, 0.5], [0, 0.72]]);
  const flames = Array.from({ length: 16 }, (_, i) => { const f = new THREE.Mesh(flameShape, flat(i % 3 ? plate.accent : plate.second)); const a = i * 2.4, r = 5 + i * 0.55; f.position.set(Math.cos(a) * r, Math.sin(i * 2.2) * 6, Math.sin(a) * r); f.scale.setScalar(0.8); whirl.add(f); return f; });

  // The one candle.
  const candle = new THREE.Group(); scene.add(candle); candle.position.y = -1.6;
  const wax = kit.mesh(profile([[0, -2.2], [0.75, -2.2], [0.7, 0.9], [0.62, 1.05], [0.3, 0.98], [0, 0.95]]), kit.ink({ color: plate.ink, line: plate.paper, round: true, density: 7 }), candle);
  const dish = kit.mesh(profile([[0, -2.45], [1.5, -2.4], [1.8, -2.1], [1.72, -2.05], [1.3, -2.22], [0, -2.25]]), kit.ink({ color: plate.second, round: true, density: 7 }), candle);
  const light = new THREE.Mesh(flameShape, flat(plate.accent)); light.position.y = 1.75; light.scale.setScalar(1.25); candle.add(light);
  const halo = new THREE.Group(); halo.position.y = 1.9; candle.add(halo);
  for (let i = 0; i < 9; i++) { const r = 1.15 + i * 0.36, w = 0.075 - i * 0.007; halo.add(new THREE.Mesh(new THREE.RingGeometry(r - w, r + w, 64), flat(plate.accent, 0.95 - i * 0.09))); }
  let lit = true, gone = 0;
  const flown = new THREE.Mesh(flameShape, flat(plate.accent)); flown.visible = false; scene.add(flown);
  const blow = () => { if (!lit) return; lit = false; gone = 0.001; flown.visible = true; kit.sound.tick(0.05, 500); kit.secret('You blew out a candle in Tumbolia. The flame did not have far to go.'); };
  for (const o of [wax, dish, light]) kit.tap(o, blow);

  // For whoever has found everything.
  let gift: ReturnType<typeof block> | null = null; const VIEW = { focus: [-0.6, 0.2, -0.6] as const, yaw: 0.72, pitch: 0.6, dist: 19 };
  function offer() { if (gift || secrets(read()) < CHAMBERS.length) return; gift = block(kit); candle.position.set(9, -0.5, -4); candle.scale.setScalar(0.7);
    // Clear the air in front of the walls.
    m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) if (spot(i).length() < 17) { glass.setMatrixAt(i, m); caps.setMatrixAt(i, m); } glass.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
    flames.forEach((f) => f.position.setLength(Math.max(11, f.position.length()))); }
  offer();

  // Yours.
  interface Mine { g: THREE.Group; glass: THREE.Mesh; glow: THREE.Mesh; what: string; from: string; on: number; a: number }
  const mine: Mine[] = []; const told = readout('told');
  const name = (id: string) => CHAMBERS.find((c) => c.id === id)?.name ?? 'here';
  function remember(x: Mine) { x.on = 1; told.set(`${x.what[0]!.toUpperCase()}${x.what.slice(1)}. From ${name(x.from)}.`); if (told.el.isConnected) return; kit.say(told.el.textContent!); }
  function gather() {
    for (const x of mine.splice(0)) whirl.remove(x.g);
    read().lost.slice(-26).reverse().forEach((l, i) => {
      const g = new THREE.Group(), a = i * 2.39996 + 0.9, r = (gift ? 8 : 5.4) + i * 0.28;
      const body = kit.mesh(glassShape, kit.ink({ round: true, density: 6, color: '#3a3560' }), g); kit.mesh(capShape, kit.ink({ color: plate.accent, round: true, density: 8 }), g);
      const glow = new THREE.Mesh(wireShape, flat(plate.accent)); glow.position.y = 0.25; g.add(glow);
      g.position.set(Math.cos(a) * r, (i % 2 ? -1 : 1) * (2.9 + 1.6 * Math.abs(Math.sin(i * 1.9))), Math.sin(a) * r); g.rotation.set(i, i * 2, 0.5 * i); g.scale.setScalar(1.15); whirl.add(g);
      const x: Mine = { g, glass: body, glow, what: l.what, from: l.from, on: 0, a }; mine.push(x); kit.tap(g, () => remember(x));
    });
  }
  const lamp = new Map<number, number>(), dim = new THREE.Color('#ffffff'), bright = new THREE.Color(plate.accent).multiplyScalar(5);
  kit.tap(glass, (t) => { if (t.instance === undefined) return; lamp.set(t.instance, 1); const what = OTHERS[t.instance % OTHERS.length]!; kit.sound.blend([{ hertz: 440 * 2 ** ((t.instance * 7 % 24) / 12), level: 1 }], undefined, 1.8, 0.08); kit.say(`${what[0]!.toUpperCase()}${what.slice(1)}.`); });
  gather();

  let old = read().lost.length;
  return {
    update(dt, t) {
      const now = read; if (Math.floor(t) !== Math.floor(t - dt)) { const k = now().lost.length; if (k !== old) { old = k; gather(); } if (!gift) { offer(); if (gift) gather(); } }
      if (gift?.update(dt, t)) { [48, 60, 64, 67, 72].forEach((n, i) => kit.sound.pluck(n, kit.sound.now + i * 0.16, 2.4, 0.14, i / 4 - 0.5)); kit.say('A Y, an O and a U. Three shadows, and only one thing casting them. It took somebody to stand here and read it.'); }
      if (!kit.calm) {
        whirl.rotation.y += dt * 0.03; whirl.position.y = Math.sin(t * 0.2) * 0.4;
        flames.forEach((f, i) => { f.scale.set(0.8 + 0.06 * Math.sin(t * 5 + i), 0.8 + 0.12 * Math.sin(t * 3.1 + i * 2), 0.8); });
        for (const x of mine) { x.g.rotation.x += dt * 0.11; x.g.rotation.z += dt * 0.07; }
        light.scale.y = 1.25 + 0.08 * Math.sin(t * 4.3);
      }
      halo.quaternion.copy(kit.camera.quaternion); light.visible = halo.visible = lit;
      for (const x of mine) { x.on = Math.max(0, x.on - dt * 0.28); (x.glass.material as THREE.MeshLambertMaterial).color.set('#3a3560').lerp(bright, x.on * 0.4); x.glow.scale.setScalar(1 + x.on * 0.5); }
      for (const [i, v] of lamp) { glass.setColorAt(i, dim.set('#ffffff').lerp(bright, v)); glass.instanceColor!.needsUpdate = true; if (v <= 0) lamp.delete(i); else lamp.set(i, Math.max(0, v - dt * 0.4)); }
      if (gone > 0) {
        gone += dt / 5; const a = gone * 7, r = gone * 8; flown.position.set(Math.cos(a) * r, 0.2 + gone * 3, Math.sin(a) * r); flown.scale.setScalar(1.25 - gone * 0.4);
        if (gone > 1.6) { gone = 0; flown.visible = false; lit = true; }
      }
    },
    controls() {
      const list = h('ul', {});
      const fill = () => list.replaceChildren(...read().lost.map((l, i) => ({ l, i })).slice(-26).reverse().map(({ l, i }) => h('li', {}, `${l.what}, from ${name(l.from)} `, button(`free-${i}`, 'Forget it', () => {
        write((k) => { k.lost.splice(i, 1); }); fill(); gather(); told.set('Gone. Even from here.');
      }))));
      fill();
      const still = gift && button('still', gift.still ? 'Let it turn' : 'Ask it to keep still', () => { gift!.hold(!gift!.still); still!.textContent = gift!.still ? 'Let it turn' : 'Ask it to keep still'; if (gift!.still) kit.look(innerWidth > 820 ? VIEW : { ...VIEW, focus: [-0.6, -1, -0.6], dist: 25 }); });
      return h('div', {}, still && h('p', {}, 'You found all eleven secrets, so this block is yours. The walls show nothing but its shadows.'), still, button('blow', 'Blow out the candle', blow), told.el, h('h2', {}, 'What you let go'), list);
    },
  };
};
