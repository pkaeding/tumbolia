import * as THREE from 'three';
import { Q } from '../../core/sequences';
import { middle, type Window } from '../../core/spectrum';
import * as W from '../../core/wood';
import { flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, more } from '../../ui/dom';
import { Butterfly } from './butterfly';
import { STORIES } from './stories';
import { copse, into, lay, Tree, type Node } from './tree';

type Kind = 'branch' | 'butterfly' | 'story';
interface Was { root: number; window: Window; story: number }
const RULES = [['1', 'once'], ['2', 'twice: G'], ['3', 'three times: H'], ['4', 'four times']] as const, NAMES = ['', 'A', 'G', 'H', 'J'];
const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F sharp', 'C sharp', 'A flat', 'E flat', 'B flat', 'F'];
const LONG = 260_000;

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit, C = (x: string) => new THREE.Color(x);
  kit.haze(30, 84);
  const teal = C(plate.accent), orange = C(plate.second);

  // --- the ground, and Q along the horizon ---
  const turf = kit.ink({ color: '#e9b89c', density: 3 }), land = new THREE.CircleGeometry(39, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  kit.mesh(land, turf).castShadow = false;
  const q = Q(3000), ridge = (from: number, count: number, radius: number, rise: number, tall: number, colour: string) => {
    const pos: number[] = [], at = (k: number, v: number): [number, number, number] => {
      const a = (k / (count - 1) - 0.5) * 2.5, n = from + k, end = Math.min(1, Math.min(k, count - 1 - k) / 16), high = (rise + (q[n]! - n / 2) * tall) * end, r = radius - v * 5.5, y = v === 0 ? high : v === 1 ? 0 : high * (0.42 + 0.1 * (q[n + 7]! - (n + 7) / 2) * tall); return [Math.sin(a) * r, Math.max(0, y), -Math.cos(a) * r];
    };
    for (let k = 0; k + 1 < count; k++) for (const [u, v] of [[0, 0.5], [0.5, 1]] as const) for (const [a, b] of [[0, u], [0, v], [1, u], [1, u], [0, v], [1, v]] as const) pos.push(...at(k + a, b));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = kit.mesh(g, kit.ink({ color: colour, density: 4, side: THREE.DoubleSide })); m.castShadow = false; return m;
  };
  ridge(96, 180, 34, 3.4, 0.13, '#c98a86'); ridge(420, 150, 23.8, 1.5, 0.045, '#dc9c84');

  // --- the wood ---
  const bark = kit.ink({ color: '#7a4257', round: true, density: 7 }), far = kit.ink({ color: '#a06a74', round: true, density: 6 }), green = [teal, C('#5fae9f'), orange, C('#f0a56b')];
  const rules = [1, 2, 3, 4].map((d) => W.nest(d, d === 1 ? LONG : LONG / 2)), few = quality.amount;
  const plan = [[-14, -9, 2, 1.0], [15, -10, 3, 1.05], [-20, -3, 3, 0.9], [21, -2, 2, 0.95], [-9, -15, 1, 0.8], [9.5, -16, 4, 0.9], [-24, -13, 4, 1], [25, -13, 1, 0.8], [-17, -19, 2, 0.75], [18, -20, 2, 0.75], [-27, 3, 2, 0.8], [27, 5, 3, 0.8]]
    .slice(0, Math.round(5 + 7 * few)).map(([x0, z0, deep, size], k) => { const s = Math.min(1, 19.5 / Math.hypot(x0!, z0!)), x = x0! * s, z = z0! * s; return { a: rules[deep! - 1]!, deep: deep!, levels: deep === 1 ? 5 : deep === 2 ? 7 : 9, x, z, y: 0, size: size! * 0.82, glass: k % 2 === 1 }; });
  scene.add(...copse(plan, far, kit.ink({ color: '#ffffff', density: 6 }), green));

  const blades = Math.round(260 * few), grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.75, 3).translate(0, 0.3, 0), kit.ink({ color: '#c9856f', density: 7 }), blades), put = new THREE.Matrix4(), lean = new THREE.Matrix4();
  for (let k = 0; k < blades; k++) { const w = Math.floor(k / 4) * 2.39996, d = 3.5 + 1.05 * Math.sqrt(Math.floor(k / 4) * 3.2), o = (k % 4) - 1.5, s = 0.7 + 0.5 * Math.abs(Math.sin(k * 5.3)); put.makeRotationZ(o * -0.3).premultiply(lean.makeRotationY(k * 1.3)).scale(new THREE.Vector3(s, s, s)).setPosition(Math.cos(w) * d + o * 0.12, 0, Math.sin(w) * d + 2); grass.setMatrixAt(k, put); }
  grass.castShadow = true; scene.add(grass);

  // --- the two at the gate ---
  let deep = 2, root = W.crown(2); const levels = () => (deep === 1 ? 7 : deep === 2 ? 9 : deep === 3 ? 11 : 13) - (few < 0.6 ? 1 : 0), a = () => rules[deep - 1]!;
  const inks = { wood: bark, bead: kit.ink({ color: '#ffffff', round: true, density: 6, glow: 0.55 }), leaf: kit.ink({ color: '#ffffff', density: 7 }) }, colours = { fork: C('#fff3e4'), one: C('#f7c9a3'), leaves: green, ink: plate.ink, hot: orange };
  const trees = [new Tree(inks, colours, false, 9), new Tree(inks, colours, true, 9)], cards: (THREE.Mesh | null)[] = [null, null];
  trees.forEach((t, k) => { t.group.position.set(k ? -8.6 : 8.6, 0, -1); scene.add(t.group); for (const m of t.touchables) kit.tap(m, (x) => { const n = t.nodes[x.instance ?? -1]; if (n) (k ? glimpse : touch)(n.n, n); }); });
  const plant = (kept: number) => trees.forEach((t, k) => t.plant(a(), root, levels(), kept, (m) => { if (cards[k]) scene.remove(cards[k]!); cards[k] = m; if (m) scene.add(m); }));
  plant(kit.calm ? 99 : 0);
  let chosen = 0, saying = '';

  // --- a sapling that holds the seed: the first few numbers of G ---
  const small = lay(rules[1]!, 3, 2, false), sapling = new THREE.Group(); scene.add(sapling);
  const [sx, sy, sz] = kit.chamber.seed, r = kit.chamber.seedRadius, stem = kit.mesh(new THREE.CylinderGeometry(0.07, 0.13, sy - r, 8), bark, sapling); stem.position.set(sx, (sy - r) / 2, sz);
  for (let k = 0; k < small.length; k++) { const angle = k * 2.39996, y = 0.7 + k * 0.28, l = 0.62 - k * 0.05, twig = kit.mesh(new THREE.ConeGeometry(0.16, l * 1.6, 4), kit.ink({ color: k % 2 ? plate.second : plate.accent, density: 7 }), sapling); twig.position.set(sx + Math.cos(angle) * l * 0.7, y + 0.3, sz + Math.sin(angle) * l * 0.7); twig.rotation.set(Math.sin(angle) * 0.9, 0, -Math.cos(angle) * 0.9); }

  // --- the butterfly ---
  const wings = new Butterfly(44, 25.5, few < 0.6 ? 170 : few < 0.9 ? 260 : 340, {
    up: ['#1f8a83', '#7cc4b3', '#0f5f66', '#bfe0cb', '#3aa89c', '#17747a'].map(C), down: ['#e2703a', '#f6b67f', '#b5432f', '#fbdcae', '#f08f58', '#cf5a35'].map(C), bone: C('#fff4e2'),
  });
  wings.group.position.set(0, 14.7, -25); scene.add(wings.group);
  for (const m of wings.touchables) kit.tap(m, (t) => go('butterfly', wings.height01(t.point)));
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1, 64), flat('#fff0d8', 0.5)); halo.scale.set(21, 21, 1); halo.position.set(0, 15, -27.5); scene.add(halo); (halo.material as THREE.MeshBasicMaterial).fog = false; halo.renderOrder = -50;

  // --- the fire where stories are told ---
  const camp = new THREE.Group(); camp.position.set(4, 0, -1); camp.scale.setScalar(0.92); scene.add(camp);
  for (let k = 0; k < 3; k++) { const s = kit.mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.5, 6), bark, camp), w = (k / 3) * Math.PI * 2; s.position.set(Math.cos(w) * 0.5, 1.1, Math.sin(w) * 0.5); s.rotation.set(-Math.sin(w) * 0.42, 0, Math.cos(w) * 0.42); }
  const kettle = kit.mesh(new THREE.SphereGeometry(0.42, 16, 12), kit.ink({ color: plate.accent, round: true, density: 8 }), camp); kettle.position.y = 1; kettle.scale.y = 0.85;
  const spout = kit.mesh(new THREE.ConeGeometry(0.12, 0.55, 8), kit.ink({ color: plate.accent, round: true, density: 8 }), camp); spout.position.set(0.48, 1.12, 0); spout.rotation.z = -0.95;
  const flames = [0, 1, 2].map((k) => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.17 - k * 0.03, 0.55, 5), flat(k === 1 ? '#ffd9a0' : plate.second)); f.position.set((k - 1) * 0.17, 0.3, 0.05 * k); camp.add(f); return f; });
  for (let k = 0; k < 2; k++) { const g = new THREE.Group(); g.position.set(k ? 1.6 : -1.5, 0, 0.1); camp.add(g); const robe = kit.mesh(new THREE.ConeGeometry(0.42, 1.25, 10), kit.ink({ color: k ? '#8b4a63' : plate.second, round: true, density: 8 }), g); robe.position.y = 0.62; const head = kit.mesh(new THREE.SphereGeometry(0.22, 14, 10), kit.ink({ color: '#fbe6d2', round: true, density: 9 }), g); head.position.y = 1.36; }
  kit.tap(camp, () => go('story'));

  // --- hoops round the seed: one for each thing still open ---
  const stack = new W.Stack(), was: Was[] = []; let story = 0;
  const paint: Record<Kind, string> = { branch: plate.accent, butterfly: plate.second, story: '#8b3a62' };
  const hoops = Array.from({ length: 12 }, (_, k) => { const m = kit.mesh(new THREE.TorusGeometry(1.2 + k * 0.17, 0.05, 6, 64), kit.ink({ color: '#ffffff', round: true, density: 9 })); m.position.set(sx, sy, sz); m.visible = false; m.castShadow = false; kit.tap(m, () => out()); return m; }), wide = new Float32Array(12);

  // --- music that leaves home and has to come back ---
  const TONIC = 48, at = (key: number) => TONIC + (key > 6 ? key - 12 : key);
  const chord = (key: number, notes: number[], when: number, long: number, level = 0.13) => notes.forEach((n, k) => kit.sound.pluck(at(key) + n, kit.sound.now + when + k * 0.045, long, level, (k - 1.5) * 0.25));
  const leaveFor = (from: number, to: number) => { [0, 4, 7, 12, 11, 7].forEach((n, k) => kit.sound.pluck(at(from) + 12 + n, kit.sound.now + k * 0.13, 0.7, 0.14)); chord(to, [7, 11, 14, 17], 0.85, 0.9); chord(to, [0, 7, 12, 16], 1.35, 2.2); };
  const comeTo = (from: number, to: number, home: boolean) => { chord(from, [0, 4, 7, 12], 0, 0.6); chord(to, [5, 9, 12, 17], 0.42, 0.7); chord(to, [7, 11, 14, 17], 0.84, 0.8); chord(to, home ? [-12, 0, 7, 12, 16, 24] : [0, 7, 12, 16], 1.3, home ? 4 : 1.8, 0.16); };

  // --- going in and coming out ---
  let trip: { m: THREE.Matrix4; t: number; way: 1 | -1; next: number; up: number } | null = null, told = 'Nothing is open. You are at home.', refresh: (() => void) | null = null;
  const branches = () => stack.frames.filter((f) => f.kind === 'branch').length, inside = () => stack.frames.filter((f) => f.kind === 'butterfly').length;
  /** The branch to step into: the one chosen, or one a little way up. */
  function target() { const l = trees[0]!.nodes, want = chosen && chosen !== root ? chosen : l.find((n) => n.level === 2)!.n, to = W.copyAt(a(), want); return l.find((n) => n.n === to) ?? l.find((n) => n.level > 0 && n.copy)!; }
  const may = (kind: Kind) => !trip && !(kind === 'branch' ? branches() >= 4 : kind === 'butterfly' ? inside() >= 3 || (!wings.done) : story >= STORIES.length);
  function go(kind: Kind, x = 0.36) {
    if (!may(kind)) return;
    const from = stack.key; was.push({ root, window: wings.window, story }); stack.push(kind); leaveFor(from, stack.key);
    if (kind === 'branch') { const n = target(); trip = { m: n.m, t: 0, way: 1, next: n.n, up: n.level }; told = `You step into the branch at ${n.n}. It is the whole tree again.`; chosen = 0; }
    else if (kind === 'butterfly') { const w = wings.within(x), [p, qq] = middle(w); wings.become(w, kit.calm); told = `A smaller butterfly, between the fluxes ${w.from.join('/')} and ${w.to.join('/')}. Its middle is ${p}/${qq}. The equation is being solved again.`; }
    else { told = STORIES[story]!.open; story++; }
    if (kit.calm && trip) arrive(); kit.say(told); refresh?.();
  }
  function out() {
    if (trip) return; const from = stack.key, done = stack.pop(); if (!done) return; const w = was.pop()!; comeTo(from, stack.key, !stack.depth);
    if (done.frame.kind === 'branch') {
      root = w.root; const n = lay(a(), root, levels(), false).find((x) => x.n === trees[0]!.nodes[0]!.n)!; plant(99); trip = { m: n.m, t: 1, way: -1, next: root, up: 0 }; told = `Out of the branch at ${n.n}, and back on the tree that grows from ${root}.`; chosen = 0; if (kit.calm) arrive(); else pose();
    } else if (done.frame.kind === 'butterfly') { wings.become(w.window, kit.calm); told = 'The wings fold, and open as the one you came from.'; }
    else { story = w.story; told = STORIES[story]!.close; }
    if (done.home) told += ' And you are home.';
    kit.say(told); refresh?.();
    // Said last, so that it is what stays on the page.
    if (new Set(done.home).size === 3) kit.secret('A branch, a butterfly and a story, each inside the other, and you shut every one behind you in the right order. Nothing was left open. Most people forget one.');
  }
  const pose = () => { if (trip) { const e = trip.t * trip.t * (3 - 2 * trip.t), m = into(trip.m, e); for (const t of trees) t.bough.matrix.copy(m); } };
  function arrive() { const { way, next, up } = trip!; trip = null; if (way === 1) { root = next; plant(kit.calm ? 99 : levels() - up); } else for (const t of trees) t.bough.matrix.identity(); refresh?.(); }

  // --- numbers finding their place ---
  function touch(n: number) {
    chosen = n; const v = a(), scale = [0, 2, 4, 7, 9]; if (n < 1) return;
    const path = W.lookups(v, deep, n); path.push(v[n]!, n);
    for (const t of trees) t.light(...path);
    path.slice(0, 5).forEach((x, k) => kit.sound.pluck(at(stack.key) + 12 + scale[x % 5]! + 12 * (Math.floor(x / 5) % 2), kit.sound.now + k * 0.12, 0.9, 0.15));
    saying = `${W.working(v, deep, NAMES[deep]!, n)}. So ${n} hangs from ${v[n]}.`; kit.say(W.inWords(v, deep, n)); refresh?.();
  }
  /** The tree in the glass has numbers of its own, and a rule nobody here will tell you. */
  function glimpse(n: number, node: Node) {
    chosen = n; for (const t of trees) t.light(n, node.parent); const below = trees[1]!.nodes.find((x) => x.n === node.parent);
    kit.sound.pluck(at(stack.key) + 12 + [0, 2, 4, 7, 9][n % 5]!, undefined, 0.9, 0.15); if (below) kit.sound.pluck(at(stack.key) + [0, 2, 4, 7, 9][below.n % 5]!, kit.sound.now + 0.14, 1.2, 0.15);
    saying = below ? `In the mirror, ${node.label} hangs from ${below.label}. By what rule?` : 'This is where the mirrored tree begins.'; kit.say(saying); refresh?.();
  }
  function rule(d: number) { deep = d; root = W.crown(d); chosen = 0; saying = ''; plant(kit.calm ? 99 : 0); }
  function reset() {
    if (stack.depth) kit.letGo(`a tune, ${stack.depth} ${stack.depth === 1 ? 'key' : 'keys'} from home`); while (stack.pop()); const first = was[0]; was.length = 0; if (trip) { trip = null; for (const t of trees) t.bough.matrix.identity(); }
    if (first) { story = 0; if (wings.window !== first.window) wings.become(first.window, true); if (root !== first.root) { root = first.root; plant(99); } told = 'Nothing is open. You are at home.'; }
  }

  // --- motes in the light ---
  const many = Math.round(60 * few), dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), flat('#fffaf0', 0.8), many), m4 = new THREE.Matrix4(); dust.frustumCulled = false; scene.add(dust);

  return {
    update(dt, t, here) {
      dt = Math.min(dt, 0.05); wings.update(dt, t, kit.calm, here ? 5 : 3);
      if (trip) { trip.t += trip.way * dt * 0.55; if (trip.t >= 1 || trip.t <= 0) arrive(); else pose(); }
      for (const x of trees) x.update(dt, t, kit.calm, kit.camera, root === W.crown(deep) ? 1 : 1.4);
      hoops.forEach((o, k) => { const f = stack.frames[k], want = f ? 1 : 0; wide[k]! += (want - wide[k]!) * (kit.calm ? 1 : 1 - Math.exp(-dt * 6)); o.visible = wide[k]! > 0.02; if (!o.visible) return; o.scale.setScalar(wide[k]!); if (f) (o.material as THREE.MeshLambertMaterial).color.set(paint[f.kind as Kind]); const s = kit.calm ? 0 : t * (0.25 + 0.05 * k) * (k % 2 ? 1 : -1); o.rotation.set(1.2 + k * 0.7 + s, k * 1.1 + s * 0.6, 0); });
      flames.forEach((f, k) => { const s = kit.calm ? 1 : 1 + 0.22 * Math.sin(t * 7 + k * 2.1) + 0.1 * Math.sin(t * 11 + k); f.scale.set(1, s, 1); });
      for (let k = 0; k < many; k++) { const u = kit.calm ? 0 : t * 0.14, w = k * 2.39996, d = 3 + (k % 17) * 1.1; dust.setMatrixAt(k, m4.makeRotationY(w + u).setPosition(Math.sin(w + u * 0.6) * d, 1.5 + ((k * 0.731 + u * 0.8) % 1) * 15, Math.cos(w * 1.3 + u * 0.4) * d - 4)); } dust.instanceMatrix.needsUpdate = true;
    },
    controls() {
      const note = readout('note', saying || told), open = h('ol', { 'data-toy': 'stack', 'aria-label': 'What is open, outermost first' }), key = readout('key', '');
      const in1 = button('branch', 'Into a branch', () => go('branch')), in2 = button('butterfly', 'Into a smaller butterfly', () => go('butterfly')), in3 = button('story', 'Begin a story', () => go('story')), back = button('out', 'Come back out', out);
      const grown = h('div', {});
      const paintAll = () => {
        note.set(told); open.replaceChildren(...stack.frames.map((f) => h('li', {}, f.kind === 'branch' ? 'inside a branch' : f.kind === 'butterfly' ? 'inside a butterfly' : 'inside a story')));
        key.set(stack.depth ? `The music is in ${KEYS[stack.depth % 12]}, ${stack.depth} ${stack.depth === 1 ? 'door' : 'doors'} from C, where it lives.` : 'The music is at home, in C.');
        in1.disabled = !may('branch'); in2.disabled = !may('butterfly') && wings.done; in3.disabled = !may('story'); back.disabled = !stack.depth || !!trip;
        in3.textContent = story ? 'Begin a story inside it' : 'Begin a story';
      };
      const numbered = () => { const l = trees[0]!.nodes, sum = readout('sum', saying); grown.replaceChildren(slider('grow', 'Numbers on the tree', { min: 1, max: Math.min(60, l.length), value: Math.min(60, l.length), show: (v) => (v >= Math.min(60, l.length) ? 'all' : String(v)) }, (v) => {
        const all = v >= Math.min(60, l.length); for (const t of trees) t.shown = all ? t.nodes.length : v; const n = l[v - 1]!; if (!all) { touch(n.n); sum.set(saying); }
      }), sum.el); };
      let last = root; refresh = () => { paintAll(); const s = grown.querySelector('[data-toy=sum]'); if (last !== root) { last = root; numbered(); } else if (s && s.textContent !== saying) s.textContent = saying; };
      numbered(); paintAll();
      return h('div', {}, in1, in2, in3, back, note.el, open, key.el, more('recursion', 'More about the numbers on the tree', grown,
        choice('rule', 'How many times does the rule for the tree ask itself?', RULES, String(deep) as '2', (v) => { if (stack.depth) reset(); rule(Number(v)); told = `The rule now asks itself ${RULES[deep - 1]![1].split(':')[0]}. Watch what grows.`; last = 0; refresh?.(); })));
    },
    leave() { for (const t of trees) t.light(); reset(); refresh = null; },
  };
};
