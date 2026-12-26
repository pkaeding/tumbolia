import * as THREE from 'three';
import { history, spell, type History, type Snap, type Tile } from '../../core/trace';
import { ACIDS, CODE, generation, isStrand, LAND, opposite, SELF_COPIERS, type Acid, type Base } from '../../core/typogenetics';
import { copiesOf, Jar, JAR } from '../../core/soup';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, more } from '../../ui/dom';
import { Hall, type Hung } from './hall';
import { Machine } from './machine';
import { BASES, GAP, tile, Tiles } from './tiles';

const DOES: Record<Acid, string> = { cut: 'cut through, to the right', del: 'take this letter out', swi: 'cross over to the partner', mvr: 'step right', mvl: 'step left', cop: 'start copying', off: 'stop copying', ina: 'put in an A', inc: 'put in a C', ing: 'put in a G', int: 'put in a T', rpy: 'go right to a C or T', rpu: 'go right to an A or G', lpy: 'go left to a C or T', lpu: 'go left to an A or G' };
const PAIR = Object.fromEntries(ACIDS.map((a) => [a, Object.keys(CODE).find((k) => CODE[k]?.[0] === a)!]));
const NOTE: Record<Base, number> = { A: 69, C: 72, G: 67, T: 64 }, MOST = 28;
type Land = keyof typeof LAND;
interface Sprite { base: Base; at: THREE.Vector3; to: THREE.Vector3; turn: number; want: number; wait: number; hop: number }
interface Beat { long: number; start?(): void; tick?(u: number): void }

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit;
  kit.haze(25, 66);
  const COLOUR: Record<Base, string> = { A: plate.accent, C: '#58a3b5', G: plate.second, T: '#d2f0e6' };
  const near = BASES.map((b) => tile(b, 10)), far = BASES.map((b) => tile(b, 3)), skin = (b: Base) => kit.ink({ color: COLOUR[b], density: 6, glow: 0.5 });
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  // --- the great wheel that is the bench ---
  const steel = kit.ink({ color: '#1b3a52', line: '#3d7088', density: 4 }), brass = kit.ink({ color: plate.second, density: 7 }), bone = kit.ink({ color: '#5f93a0', density: 7 });
  const top = kit.mesh(new THREE.CylinderGeometry(12.4, 12.4, 0.5, 96), steel); top.position.y = -1.15;
  for (const [r, m] of [[12.1, brass], [7.4, bone], [3.1, bone]] as const) { const ring = kit.mesh(new THREE.TorusGeometry(r, 0.07, 6, 96).rotateX(Math.PI / 2), m); ring.position.y = -0.88; }
  const gear = new THREE.Group(), teeth = 56, tooth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.7, 0.62), brass, teeth), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1), Y = V(0, 1, 0), Z = V(0, 0, 1);
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; tooth.setMatrixAt(i, M.compose(V(Math.cos(a) * 12.95, 0, Math.sin(a) * 12.95), Q.setFromAxisAngle(Y, -a), S)); }
  tooth.castShadow = true; gear.add(tooth); const rim = kit.mesh(new THREE.CylinderGeometry(12.75, 12.75, 0.42, 96, 1, true), brass, gear); rim.position.y = 0; gear.position.y = -1.2; scene.add(gear);
  const shaft = kit.mesh(new THREE.CylinderGeometry(1.5, 1.9, 40, 24), kit.ink({ color: '#1b3a52', line: '#3d7088', density: 5, round: true })); shaft.position.y = -21.4;
  const lower: THREE.Group[] = [[7.5, -6.5, 4.5, -2, 30], [5, -10, -5.5, 2.5, 22], [9, -15.5, 2, 0, 36]].map(([r, y, x, z, n]) => {
    const g = new THREE.Group(); g.position.set(x!, y!, z!); kit.mesh(new THREE.CylinderGeometry(r!, r!, 0.6, 60), steel, g); const hub = kit.mesh(new THREE.CylinderGeometry(r! * 0.22, r! * 0.22, 1.2, 24), brass, g); hub.position.y = 0.2;
    const c = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.6, 0.6), steel, n!); for (let i = 0; i < n!; i++) { const a = (i / n!) * Math.PI * 2; c.setMatrixAt(i, M.compose(V(Math.cos(a) * (r! + 0.35), 0, Math.sin(a) * (r! + 0.35)), Q.setFromAxisAngle(Y, -a), S)); } g.add(c); scene.add(g); return g;
  });
  // Rails that the strand stands on.
  for (const z of [-0.42, 0.42]) { const rail = kit.mesh(new THREE.BoxGeometry(21.6, 0.16, 0.18), brass); rail.position.set(0, -0.6, z); }
  for (let i = 0; i < 9; i++) { const foot = kit.mesh(new THREE.BoxGeometry(0.35, 0.34, 1.3), bone); foot.position.set(-10 + i * 2.5, -0.8, 0); }
  // Trays of loose letters.
  const tray = (b: Base) => V([-7.6, -3, 3, 7.6][BASES.indexOf(b)]!, -0.5, 5.4);
  const loose = new Tiles(scene, near, skin, 14, quality.shadow > 0), white = new THREE.Color(1, 1, 1); let seedling = 5; const rnd = () => (seedling = (seedling * 48271) % 2147483647) / 2147483647;
  for (const b of BASES) {
    const c = tray(b), dish = kit.mesh(new THREE.CylinderGeometry(1.75, 1.45, 0.4, 32), bone); dish.position.set(c.x, -0.72, c.z); const lip = kit.mesh(new THREE.TorusGeometry(1.72, 0.09, 6, 36).rotateX(Math.PI / 2), brass); lip.position.set(c.x, -0.5, c.z);
    for (let i = 0; i < 12; i++) loose.put(b, M.compose(V(c.x + (rnd() - 0.5) * 1.9, -0.32 + i * 0.045, c.z + (rnd() - 0.5) * 1.9), Q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.6, rnd() * 6.3)), V(0.78, 0.78, 0.78)), white);
  }
  loose.done();
  // Two rings that hold the glass ball.
  const hoops = [1.35, 1.7].map((r, i) => { const o = kit.mesh(new THREE.TorusGeometry(r, 0.075, 8, 64), i ? brass : bone); o.position.set(...kit.chamber.seed); return o; });
  const stem = kit.mesh(new THREE.CylinderGeometry(0.05, 0.05, 24, 6), brass); stem.position.set(kit.chamber.seed[0], kit.chamber.seed[1] + 13.7, kit.chamber.seed[2]);

  // --- the strand on the bench ---
  const bench = new THREE.Group(); scene.add(bench);
  const stage = new Tiles(bench, near, skin, 90, quality.shadow > 0), machine = new Machine(kit, bench), open = { on: false };
  const hall = new Hall(kit, far, skin, Math.round(120 * quality.amount));
  const sprites = new Map<number, Sprite>();
  let strand: string = SELF_COPIERS[0].strand, land: Land = 'last', speed = 1, story: History | null = null, beats: Beat[] = [], beat = 0, u = 0, going = false, single = false, auto = !kit.calm, turning = 0, footX = 0, size = 1, sizeTo = 1, lift = 0, by = false;
  const say = readout('doing', ''), made = readout('made', '');
  const x = (i: number, n: number) => i - (n - 1) / 2;
  const put = (id: number, base: Base, to: THREE.Vector3, want = 0, wait = 0, from?: THREE.Vector3) => {
    const s = sprites.get(id); if (s) { s.to.copy(to); s.want = want; s.wait = wait; return; }
    const at = from?.clone() ?? tray(base).divideScalar(size); sprites.set(id, { base, at, to: to.clone(), turn: 0, want, wait, hop: 0 });
  };
  function lay(jump = false) {
    const n = strand.length; sizeTo = Math.min(1, 20.5 / n); if (jump) size = sizeTo;
    for (const id of [...sprites.keys()]) if (id >= n || sprites.get(id)!.base !== strand[id]) sprites.delete(id);
    [...strand].forEach((b, i) => put(i, b as Base, V(x(i, n), 0, 0), 0, i * 0.03, jump ? V(x(i, n), 0, 0) : undefined));
  }
  function reset() { beats = []; beat = 0; u = 0; story = null; going = false; machine.group.visible = false; turning = 0; say.set(''); lay(); }

  function show(s: Snap, before: Snap | null) {
    const n = s.own.length; if (s.flipped) for (const p of sprites.values()) { p.at.x *= -1; p.at.y = GAP - p.at.y; p.turn += Math.PI; }
    const from = before?.at ?? s.at;
    s.own.forEach((t, i) => t && put(t.id, t.base, V(x(i, n), 0, 0), 0)); s.other.forEach((t, i) => t && put(t.id, t.base, V(x(i, n), GAP, 0), Math.PI, sprites.has(t.id) ? 0 : Math.abs(i - from) * 0.09));
    s.shed.forEach((p, k) => p.forEach((t, i) => put(t.id, t.base, V(n / 2 + 1 - (p.length - i) + p.length * 0.6 - 2, 0, -2.3 - k * 1.2), 0)));
    const kept = new Set([...s.own, ...s.other, ...s.shed.flat(), ...others].flatMap((t) => (t ? [t.id] : []))); for (const [id, p] of sprites) if (!kept.has(id)) { p.to.set(p.at.x, -9, 4); p.wait = 0; if (p.at.y < -8) sprites.delete(id); }
    if (s.flipped) turning = -Math.PI;
    footX = x(Math.max(-0.8, Math.min(n - 0.2, s.at)), n);
    const here = s.own[s.at]; if (here) kit.sound.pluck(NOTE[here.base], kit.sound.now, 0.9, 0.13, footX / 14); else kit.sound.tick(0.06, 500);
  }
  let others: Tile[] = [];
  const row = (p: readonly Tile[], z: number) => p.forEach((t, i) => put(t.id, t.base, V(x(i, p.length), 0, z), 0, i * 0.02));

  /** The whole show for one generation, as a list of beats. Everything in it comes from the interpreter. */
  function plan() {
    lay(); story = history(strand, land); beats = []; beat = 0; u = 0; others = []; let pot: Tile[][] = [story.first];
    if (!story.acts.length) beats.push({ long: 1.2, start: () => say.set('These letters spell no machine that can land here.') });
    story.acts.forEach((a, k) => {
      const rest = pot.filter((_, i) => i !== a.on), chosen = pot[a.on]!;
      beats.push({ long: k ? 0.7 : 0.15, start: () => { others = rest.flat(); row(chosen, 0); rest.forEach((p, i) => row(p, -2.3 - i * 1.2)); } });
      beats.push({ long: 0.24 * a.enzyme.length + 0.2, start: () => { machine.build(a.enzyme); machine.show(0); machine.light(null, false); machine.group.visible = true; machine.group.position.x = footX = 0; lift = 1; }, tick: (v) => {
        const i = Math.min(a.enzyme.length - 1, Math.floor(v * a.enzyme.length)), acid = a.enzyme[i]!; machine.show(i + 1); say.set(`The letters ${PAIR[acid]} mean: ${DOES[acid]}.`); if (!k) for (const q of [2 * i, 2 * i + 1]) { const p = sprites.get(q); if (p) p.hop = 1; } } });
      beats.push({ long: 1.1, start: () => say.set(`The parts fold up into a machine. This one likes to start at the letter ${machine.likes}.`), tick: (v) => machine.fold(v * v * (3 - 2 * v)) });
      beats.push({ long: 0.8, start: () => { machine.fold(1); show(a.snaps[0]!, null); say.set(`So it begins at the ${land} ${machine.likes}.`); } });
      a.snaps.slice(1).forEach((s, i) => beats.push({ long: 0.62 + 0.09 * Math.abs(s.at - a.snaps[i]!.at), start: () => { machine.light(i, s.copying); show(s, a.snaps[i]!); say.set(`Now it does this: ${DOES[s.acid!]}.${s.own[s.at] ? '' : ' It is off the end, and its work is done.'}`); } }));
      const after = [...pot.slice(0, a.on), ...a.pieces, ...pot.slice(a.on + 1)];
      beats.push({ long: 1.3, start: () => { others = after.flat(); lift = 2; after.forEach((p, i) => row(p, -1.9 * i)); for (const id of [...sprites.keys()]) if (!others.some((t) => t.id === id)) sprites.delete(id); say.set(`The rows come apart. ${after.length === 1 ? 'One is' : `${after.length} are`} left.`); } });
      pot = after;
    });
    const last = story.pot, text = strand, mine = by;
    beats.push({ long: 0.6, start: () => finish(last, text, mine) });
  }
  function finish(pot: Tile[][], text: string, mine: boolean) {
    machine.group.visible = false; say.set(''); const words = pot.map(spell), stay = words.indexOf(text), at = (p: Tile[]) => p.map((t) => bench.localToWorld((sprites.get(t.id)?.at ?? V()).clone()));
    pot.forEach((p, i) => { if (i !== stay && p.length) hall.hang(spell(p), at(p)); });
    const keep = stay < 0 ? null : pot[stay]!.map((t) => sprites.get(t.id)!); sprites.clear(); keep?.forEach((s, i) => sprites.set(i, s)); lay();
    const twins = words.filter((w) => w === text).length;
    made.set(twins > 1 ? `${text} has made a copy of itself. ${twins} of them now, and ${hall.hanging.length} hang in the workshop.` : `Left behind: ${words.slice(0, 5).join(', ') || 'nothing'}.`);
    if (twins > 1) [60, 64, 67, 72].forEach((m, i) => kit.sound.pluck(m, kit.sound.now + i * 0.09, 1.6, 0.12, i / 2 - 0.7));
    const child = SELF_COPIERS.find((c) => c.land === land && words.includes(c.strand));
    if (mine && text.length === SELF_COPIERS[1].strand.length + 1 && text.startsWith(SELF_COPIERS[1].strand)) made.set(`This one leaves only scraps: ${words.join(', ')}. Try the same with the other row that copies itself.`);
    if (mine && twins < 2 && child) kit.secret('It cannot copy itself, and its child can. The fault was left behind in the parent.');
  }
  function run(one = false) { by = by || !auto; stopJar(); if (!beats.length || beat >= beats.length) plan(); single = one; going = true; }
  function change(s: string, why?: string) {
    if (!isStrand(s) || s.length > MOST) return; auto = false; by = true; stopJar();
    if (copiesOf(strand, land) > 1 && copiesOf(s, land) < 2) kit.letGo('a strand that could copy itself');
    strand = s; reset(); box.value = s; machines(); made.set(why ?? '');
  }

  // --- the jar ---
  let jar: Jar | null = null, slip = JAR.slip, wait = 0, start: 'one' | 'blind' | 'both' = 'one', marks: number[] = [], hung: Hung[] = [];
  const graph = h('canvas', { width: 330, height: 60, hidden: true, role: 'img', 'aria-label': 'How many strands are spelled like the copier, turn by turn' }), tally = readout('tally', '');
  const COPIER = SELF_COPIERS[0].strand;
  function dress(s: Hung) { const ok = s.text === COPIER; s.shade = ok ? 1 : 0.4; s.odd = []; if (!ok && s.text.length === COPIER.length) { const d = [...s.text].flatMap((c, i) => (c === COPIER[i] ? [] : [i])); if (d.length < 4) { s.odd = d; s.shade = 0.7; } } }
  function openJar() {
    auto = false; reset(); hall.clear(); marks = []; const room = hall.room, j = jar = new Jar([], { ...JAR, slip, room }, 1 + Math.floor(Math.random() * 1e9)), blind = (n: number) => Array.from({ length: n }, () => j.scribble(COPIER.length));
    j.strands = start === 'one' ? Array<string>(4).fill(COPIER) : start === 'blind' ? blind(room) : [...blind(room - 1), COPIER];
    hung = j.strands.map((s) => { const q = hall.hang(s, [V(0, 0.5, 0)]); dress(q); return q; }); wait = 2; count(); jarButton.textContent = 'Stop the jar';
    kit.look({ focus: [0, 4.4, -3], yaw: kit.chamber.home.yaw, pitch: 0.2, dist: 33 });
  }
  function stopJar() { if (!jar) return; if (jar.strands.length) kit.letGo(`a jar of ${jar.strands.length} strands, still going`); jar = null; jarButton.textContent = 'Let them breed'; frame(); }
  function count() { if (!jar) return; const n = jar.strands.length, k = jar.strands.filter((s) => s === COPIER).length; marks.push(k); tally.set(n ? `Turn ${jar.turn}: ${n} rows of letters, and ${k} of them are the kind that copies itself.` : `Turn ${jar.turn}: the jar is empty.`); draw(); }
  function draw() { const c = graph.getContext('2d'); graph.hidden = !marks.length; if (!c || !marks.length) return; c.clearRect(0, 0, 330, 60); c.fillStyle = plate.ink; c.fillRect(0, 58, 330, 2); c.fillStyle = plate.accent; const w = Math.min(8, 330 / marks.length); marks.forEach((k, i) => c.fillRect(i * w, 58 - (k / hall.room) * 56, Math.max(1, w - 1), (k / hall.room) * 56)); }
  function turnJar(t: number) {
    if (!jar) return; jar.next(); const was = hung, used = new Set<number>();
    hung = jar.strands.map((s, i) => { const p = jar!.from[i]!, q = was[p]!; if (!used.has(p)) { used.add(p); q.text = s; dress(q); return q; } const k = hall.hang(s, hall.places(q, t)); k.now = 1.3; dress(k); return k; });
    was.forEach((q, i) => { if (!used.has(i)) hall.drop(q); }); count(); kit.sound.pluck(57 + (jar.turn % 5) * 3, kit.sound.now, 0.8, 0.08);
    if (!jar.strands.length) { kit.letGo('a jar of strands, down to the last letter'); jar = null; jarButton.textContent = 'Let them breed'; frame(); }
  }
  /** With the panel open there is less room, so stand where the whole strand can be seen. */
  function frame() { const { yaw, pitch } = kit.chamber.home; if (!jar) kit.look(open.on ? (innerWidth > 820 ? { focus: [0.9, 1.6, 0], yaw, pitch, dist: 30 } : { focus: [0.2, -0.8, 0], yaw, pitch, dist: 26.5 }) : null); }
  const jarButton = button('jar', 'Let them breed', () => (jar ? stopJar() : openJar()));

  // --- what the panel shows ---
  const box = h('input', { type: 'text', 'data-toy': 'strand', 'aria-label': 'The strand, in the letters A, C, G and T', maxlength: MOST, spellcheck: 'false', autocomplete: 'off', value: strand, oninput: () => { const s = box.value.toUpperCase().replace(/[^ACGT]/g, ''); if (s !== box.value) box.value = s; if (s) change(s); } });
  const parts = readout('parts', '');
  function machines() { const e = history(strand, land).acts.map((a) => a.enzyme.join(' ')); parts.set(e.length ? `These letters build ${e.length === 1 ? 'one machine' : `${e.length} machines`}, out of these parts: ${e.join(' / ')}` : 'These letters build no machine that can walk on them.'); }

  // At first there are eight strands, three generations from one.
  lay(true); { let pot: string[] = [strand]; for (let g = 0; g < 4; g++) pot = pot.flatMap((s) => generation(s, LAND[land])); pot.slice(1).forEach((s) => hall.hang(s, null)); }
  machines(); stage.crowds.forEach((c, k) => kit.tap(c, (t) => {
    const id = stage.keys[k]![t.instance ?? 0] ?? 0, i = beats.length ? -1 : id; if (beats.length) { change(strand, 'Stopped, so that you can change it.'); return; }
    if (i < strand.length) { const b = 'ACGT'['ACGT'.indexOf(strand[i]!) + 1] ?? 'A'; change(strand.slice(0, i) + b + strand.slice(i + 1)); kit.sound.pluck(NOTE[b as Base]); }
  }));
  if (auto) { run(); by = false; for (let k = 0; k < 330 && beat < 9; k++) advance(1 / 30); }

  function advance(dt: number) {
    if (going && beats.length) {
      const b = beats[beat]!; if (u === 0) b.start?.(); u += (dt * speed) / b.long; b.tick?.(Math.min(1, u));
      if (u >= 1) { u = 0; beat++; if (beat >= beats.length) { beats = []; beat = 0; going = false; if (auto && hall.hanging.length < Math.min(40, hall.room)) run(); } else if (single && beat > 1) going = false; }
    }
    const k = 1 - Math.exp(-dt * 8 * Math.max(1, speed)); size += (sizeTo - size) * k; bench.scale.setScalar(size); bench.position.y = 0.5 * (size - 1);
    turning *= Math.exp(-dt * 5 * Math.max(1, speed)); const spin = Math.abs(turning) < 0.002 ? 0 : turning;
    stage.clear();
    for (const [id, s] of sprites) {
      s.wait -= dt * speed; if (s.wait <= 0) { s.at.lerp(s.to, k); s.turn += (s.want - s.turn) * k; if (s.at.y < -8) { sprites.delete(id); continue; } } s.hop *= Math.exp(-dt * 6);
      const far2 = s.at.distanceTo(s.to), y = s.at.y + s.hop * 0.35 + (s.wait <= 0 ? Math.min(1.6, far2 * 0.18) : 0); if (s.wait > 0 && s.to.y > 0.5 && s.at.z > 3) continue;
      Q.setFromAxisAngle(Z, s.turn + spin); const c = Math.cos(spin), w = Math.sin(spin), dy = y - GAP / 2;
      M.compose(V(s.at.x * c - dy * w, GAP / 2 + s.at.x * w + dy * c, s.at.z), Q, S); stage.put(s.base, M, white, id);
    }
    stage.done(); machine.step(footX, dt * Math.max(1, speed));
    lift += ((lift > 1 ? 2.01 : 0) - lift) * (1 - Math.exp(-dt * 4)); machine.group.position.y = lift > 1.5 ? (lift - 1.5) * 6 : lift * 2.5;
  }
  let still = 0;
  return {
    update(dt, t, here) {
      if (dt > 0) advance(Math.min(dt, 0.1)); if (!here && jar) stopJar();
      if (jar) { wait -= dt * Math.max(0.6, speed); if (wait <= 0) { wait = 1.7; turnJar(kit.calm ? 0 : t); } }
      if (!kit.calm) { gear.rotation.y = t * 0.02; lower.forEach((g, i) => { g.rotation.y = t * 0.06 * (i % 2 ? -1.5 : 1); }); hoops[0]!.rotation.set(0.6 * Math.sin(t * 0.4), 0.6 * Math.cos(t * 0.31), 0); hoops[1]!.rotation.set(0.7 * Math.cos(t * 0.27), 0.7 * Math.sin(t * 0.35), 0); still = 9; }
      // The rings rock and never turn edge on, so that nothing bars the way in.
      else { hoops[0]!.rotation.set(0.5, 0.4, 0); hoops[1]!.rotation.set(-0.5, 0.5, 0); }
      if (hall.all.some((q) => q.age < 3 || q.fallen || Math.abs(q.now - q.shade) > 0.01)) still = 3;
      if (still > 0) { still--; hall.update(dt, kit.calm ? 0 : t); }
    },
    controls() {
      const mode = choice('land', 'The machine starts at the', [['first', 'first letter it likes'], ['last', 'last']], land, (v) => { land = v; change(strand); });
      const go = (c: (typeof SELF_COPIERS)[number]) => { land = c.land; (mode.querySelector(`input[value=${land}]`) as HTMLInputElement).checked = true; change(c.strand, 'Now press Run.'); };
      draw(); box.value = strand;
      return h('div', {}, box,
        button('copier', 'One that copies itself', () => go(SELF_COPIERS[0])),
        button('run', 'Run', () => { auto = false; by = true; run(); }), button('step', 'Step', () => { auto = false; by = true; run(true); }), say.el, made.el,
        more('typo', 'Other ways to change the letters', parts.el, button('random', 'Any old strand', () => change(Array.from({ length: 12 + 2 * Math.floor(Math.random() * 5) }, () => 'ACGT'[Math.floor(Math.random() * 4)]).join(''))),
        button('longer', 'One letter more', () => change(`${strand}A`)), button('flip', 'Its other half', () => change(opposite(strand), opposite(strand) === strand ? 'Its other half is spelled just the same.' : 'This is what its partner would spell.')),
        button('copier-2', 'Another that copies itself', () => go(SELF_COPIERS[1])),
        mode, slider('speed', 'Speed', { min: 0.5, max: 8, step: 0.5, value: speed, show: (v) => `${v}×` }, (v) => { speed = v; })),
        more('typo-jar', 'Let a whole crowd of them loose', h('p', {}, 'Some rows copy themselves and some don’t. Every turn, some fall apart. What is left after a while?'), choice('start', 'Begin with', [['one', 'four that copy themselves'], ['blind', 'random letters'], ['both', 'random letters, and one that copies itself']], start, (v) => { start = v; if (jar) openJar(); }),
        slider('slip', 'Copying mistakes in a hundred letters', { min: 0, max: 5, step: 0.5, value: slip * 100, show: (v) => v.toFixed(1) }, (v) => { slip = v / 100; if (jar) jar.rules = { ...jar.rules, slip }; }),
        jarButton, tally.el, graph));
    },
    playing(on) { open.on = on; frame(); },
    leave() { stopJar(); },
  };
};
