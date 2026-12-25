import * as THREE from 'three';
import { Garden, marked, ruleFrom, type Fruit } from '../../core/garden';
import { derive, moves, remainder, wellFormed, type Move } from '../../core/miu';
import { eye } from '../../engine/journey';
import { flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import { button, h, readout, type, more } from '../../ui/dom';
import { FLOOR, grounds, PLINTH } from './grounds';
import { Tree } from './tree';

const RULES = { 1: 'add U after a last I', 2: 'double what follows M', 3: 'turn III into U', 4: 'drop UU' } as const;
/** Strings made by hand before giving up counts as wisdom and not haste. */
const HONEST = 12, LONGEST = 34, MOST = 240;

export const build: Build = (kit) => {
  const { chamber, plate, scene } = kit, root = [0, -1.3, 0] as const;
  kit.haze(30, 88);
  const garden = new Garden({ root, wide: 11, low: -0.8, high: 8.6, eye: eye(chamber.home), seed: chamber.seed, clear: 2.3 }, MOST, LONGEST);
  const sprout = (n: number) => { for (let f = garden.ripe(); f && garden.fruits.size < n; f = garden.ripe()) { const some = garden.fresh(f.id).filter((m) => m.result.length < 19); for (const m of some.length ? some : garden.fresh(f.id)) garden.bear(f.id, m, false); } };
  sprout(52);
  grounds(kit);
  trunk();
  const tree = new Tree(kit, garden), home = garden.byText.get('MI')!; tree.chosen = home;
  let wild = false, next = 0, gaveUp = false, quest = false, note = 'MI is where everything here began.', trail: number[] = [];

  /** Three strands plaited together, rising from roots to the first fork. */
  function trunk() {
    const bark = [0.42, 0.34, 0.5].map((t) => kit.ink({ color: new THREE.Color(plate.paper).lerp(new THREE.Color(plate.ink), t), density: 8, round: true }));
    for (let s = 0; s < 3; s++) {
      const p = (t: number) => { const a = (s * 2 * Math.PI) / 3 + t * 6.2, flare = 0.62 + 2.6 * Math.exp(-t * 7), y = FLOOR - 0.3 + t * (root[1] - FLOOR + 0.1); return new THREE.Vector3(Math.cos(a) * flare * (1 - t * 0.45), y, Math.sin(a) * flare * (1 - t * 0.45)); };
      const pts = Array.from({ length: 26 }, (_, i) => p(i / 25)); kit.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.5, 10), bark[s]!);
    }
    // The bough that carries the way in, and its hook.
    const [x, y, z] = chamber.seed, r = chamber.seedRadius, bough = new THREE.CatmullRomCurve3([[0, -3.4, 0.2], [0.9, -2.2, 2.4], [2.1, 0.1, 5.6], [x - 0.35, 1.15, z - 0.9], [x + 0.25, 0.7, z + 0.15], [x, y + r + 0.34, z]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
    const g = new THREE.TubeGeometry(bough, 60, 0.3, 8), q = g.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 60; i++) { bough.getPointAt(i / 60, c); for (let k = 0; k <= 8; k++) { const j = i * 9 + k; v.fromBufferAttribute(q, j).sub(c).multiplyScalar(1 - 0.72 * (i / 60)).add(c); q.setXYZ(j, v.x, v.y, v.z); } }
    kit.mesh(g, bark[0]!); const cap = kit.mesh(new THREE.ConeGeometry(0.34, 0.5, 8), kit.ink({ color: plate.second, density: 8 })); cap.position.set(x, y + r + 0.16, z);
  }

  // --- what is said about MU when it is let go ---
  const page = document.createElement('canvas'); page.width = 512; page.height = 256; const tex = new THREE.CanvasTexture(page); tex.colorSpace = THREE.SRGBColorSpace;
  void document.fonts.load('200px Gloock').then(() => { const g = page.getContext('2d')!; g.font = '210px Gloock'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('MU', 256, 196); tex.needsUpdate = true; });
  const ghostInk = flat(plate.accent, 0); ghostInk.map = tex; const ghost = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), ghostInk); ghost.renderOrder = 8; ghost.visible = false; scene.add(ghost); let gone = -1;

  // --- butterflies, for company ---
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.1, 0.42, 0, -0.34, 0.3, 0, 0.02, 0, 0, 0.08, 0.28, 0, 0.3], 3)); wing.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
  const flies = Array.from({ length: kit.calm ? 0 : 7 }, (_, i) => { const g = new THREE.Group(), m = flat(i % 2 ? plate.accent : plate.second); const l = new THREE.Mesh(wing, m), r = new THREE.Mesh(wing, m); r.scale.x = -1; g.add(l, r); g.scale.setScalar(1.3); scene.add(g); return { g, l, r }; });

  const sing = (s: string, delay = 0) => [...s].slice(0, 12).forEach((c, i) => kit.sound.pluck((c === 'M' ? 50 : c === 'I' ? 69 : 62) + (c === 'M' ? 0 : [0, 3, 5, 7, 10][i % 5]!), kit.sound.now + delay + i * 0.075, 0.7, 0.13));
  function choose(f: Fruit, why: string) { if (tree.chosen !== f.id) { trail.push(tree.chosen); trail = trail.slice(-200); } tree.chosen = f.id; tree.pulse = 1; note = why; refresh(); }
  function apply(m: Move) {
    if (tree.busy) return;
    const got = garden.bear(tree.chosen, m, true);
    if (got === 'full') note = 'The tree can bear no more. Undo something, or begin again.';
    else if (got === 'too long') note = `That would be ${m.result.length} letters long, too heavy for a branch here.`;
    else { if (got.fresh) tree.add(got.fruit); sing(got.fruit.text, 0.25); choose(got.fruit, got.fresh ? `A new string. ${tally()}` : `${m.result} was on the tree already. You have followed its branch.`); return; }
    kit.say(note); refresh();
  }
  /** Every child at once, as when a fruit is tapped. */
  function unfold(id: number, byHand: boolean) {
    const f = garden.get(id); let n = 0;
    for (const m of garden.fresh(id)) { const got = garden.bear(id, m, byHand); if (typeof got === 'string') break; tree.add(got.fruit, n * 0.16); n++; }
    if (byHand) { sing(f.text); choose(f, n ? `It bore ${n} new ${n === 1 ? 'string' : 'strings'}. ${tally()}` : garden.full ? 'The tree can bear no more. Undo something, or begin again.' : 'It has borne all it can. Try a fruit further out.'); }
    return n;
  }
  const tally = () => `You have grown ${garden.tries}. None of them is MU.`;
  kit.tap(tree.fruit, (t) => { if (t.instance !== undefined && garden.fruits.has(t.instance) && !tree.busy) unfold(t.instance, true); });

  function undo() {
    const f = garden.get(tree.chosen), cut = garden.cut(tree.chosen);
    if (cut) { tree.drop(cut); kit.letGo(`the string ${cut.text}`); trail = trail.filter((i) => i !== cut.id); tree.chosen = garden.fruits.has(trail.at(-1) ?? -1) ? trail.pop()! : cut.parent; note = `${cut.text} is gone.`; }
    else if (trail.length) { tree.chosen = trail.pop()!; note = `Back to ${garden.get(tree.chosen).text}.`; }
    else note = f.parent < 0 ? 'MI cannot be undone. It is where you start.' : 'This one holds up others.';
    kit.sound.tick(); refresh();
  }
  function again() {
    kit.letGo(`a whole tree of ${garden.fruits.size} strings`); wild = false; trail = []; tree.chosen = home;
    for (let more = true; more;) { more = false; for (const f of [...garden.fruits.values()]) if (garden.cut(f.id)) { tree.drop(f); more = true; } }
    note = 'Only MI is left. Tap it.'; refresh();
  }
  function stop() {
    if (gaveUp) return;
    if (garden.tries < HONEST) { note = `You have grown ${garden.tries} so far. Grow ${HONEST - garden.tries} more before you give up, and give up properly.`; kit.say(note); refresh(); return; }
    gaveUp = true; wild = false; gone = 0; ghost.visible = true; kit.letGo('MU'); tree.reveal(true);
    kit.look({ focus: [1.5, -3.5, 1.5], yaw: 0, pitch: 1.02, dist: 37 });
    kit.sound.blend([62, 69, 74, 78].map((x, i) => ({ hertz: 440 * 2 ** ((x - 69) / 12), level: 0.5 / (i + 1) })), undefined, 3, 0.25);
    kit.secret('You stopped, and that was the way out. No rule of the garden could have told you to. Now look at the I’s, in threes.');
    refresh(); where.scrollIntoView({ block: 'start' });
  }

  // --- the panel ---
  const where = h('div', {}), said = readout('note', ''), asked = h('div', { 'data-toy': 'answer', role: 'status' });
  function refresh() {
    const f = garden.get(tree.chosen), held = where.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.toy : null;
    const list = moves(f.text).filter((m, i, a) => a.findIndex((x) => x.result === m.result) === i);
    said.set(note);
    const end = [
      h('h2', {}, 'Can you make MU?'),
      gaveUp ? h('div', {}, h('p', { 'data-toy': 'reason' }, 'You stopped, and saw the garden from above. On each fruit the I’s now stand in threes, with what is left over in white. Rose fruit has one over. Gold has two. A fruit with none over would belong in the third bed, and no rule can make one, because doubling one gives two, and doubling two gives four, which is three and one.'),
        button('threes', tree.revealed ? 'Show the letters' : 'Show the threes', () => { tree.reveal(!tree.revealed); refresh(); }), button('above', 'See it from above', () => kit.look({ focus: [1.5, -3.5, 1.5], yaw: 0, pitch: 1.02, dist: 37 })))
        : h('div', {}, h('p', { 'data-toy': 'tally' }, quest || garden.tries ? tally() : 'It has only two letters. The first is there already.'),
          button('quest', 'Go and look at the plinth', () => { quest = true; kit.look({ focus: [PLINTH[0], FLOOR + 2.4, PLINTH[2]], yaw: 0.35, pitch: 0.28, dist: 13 }); refresh(); }), button('stop', 'I give up', stop))];
    where.replaceChildren(...(gaveUp ? end : []),
      h('p', { 'data-toy': 'chosen', style: 'font-size:1.35rem;overflow-wrap:anywhere;margin-bottom:.4em' }, type(f.text)),
      h('div', { role: 'group', 'aria-label': `What the rules allow with ${f.text}` }, ...list.map((m) => { const [a, b, c] = marked(f.text, m); return h('button', { type: 'button', 'data-toy': `rule-${m.rule}-${m.at}`, title: `Gives ${m.result}`, style: 'display:block;text-align:left;width:100%;overflow-wrap:anywhere', onclick: () => apply(m) }, `Rule ${m.rule}: ${RULES[m.rule]}: `, h('code', {}, a, h('u', { style: 'text-decoration-color:var(--accent);text-decoration-thickness:3px' }, b), c)); })),
      button('unfold', 'Do all of these', () => { if (!tree.busy) unfold(tree.chosen, true); }), button('undo', 'Undo', undo),
      more('mu', 'More to play with', button('ripe', 'Take me to one that can still grow', () => { const f = garden.ripe(); if (f) choose(f, `${f.text} has not borne all it can.`); }),
      button('closer', 'Look closer', () => { const p = garden.get(tree.chosen).p; kit.look({ focus: p, yaw: Math.atan2(p[0], p[2]) * 0.8, pitch: 0.12, dist: 8.5 }); }), button('whole', 'See the garden', () => kit.look(null)),
      button('wild', wild ? 'Stop it growing' : 'Let it grow by itself', () => { wild = !wild; next = 0; note = wild ? 'It tries every rule on every string, and never tires.' : `${garden.fruits.size} strings hang on the tree. None is MU.`; refresh(); }), button('again', 'Begin again', again)),
      ...(gaveUp ? [] : end));
    if (held) (where.querySelector<HTMLElement>(`[data-toy="${held}"]`) ?? where.querySelector<HTMLElement>('button'))?.focus();
  }
  function ask(raw: string) {
    const s = raw.toUpperCase().replace(/\s/g, ''); asked.replaceChildren();
    if (!wellFormed(s)) { asked.append(h('p', {}, 'Only the letters M, I and U grow here.')); return; }
    const d = s.length > 60 ? null : derive(s), there = garden.byText.get(s);
    if (s.length > 60) { asked.append(h('p', {}, 'Sixty letters at most, please.')); return; }
    if (!d) { asked.append(h('p', {}, /^M[IU]*$/.test(s) ? 'No. It can never be grown, and that is certain. How could anyone know?' : 'No. Every string here has one M, at the front.')); return; }
    const colour = remainder(s) === 1 ? 'rose' : 'gold';
    asked.append(h('p', {}, `Yes. It would be a ${colour} fruit. ${d.length === 1 ? 'It is where everything starts.' : `Here is one way, in ${d.length - 1} ${d.length === 2 ? 'step' : 'steps'}. It may not be the shortest.`}`),
      h('ol', { style: 'padding-left:0;list-style:none;overflow-wrap:anywhere', 'data-toy': 'derivation' }, ...d.map((l, i) => h('li', {}, h('code', {}, l), i ? ` by rule ${ruleFrom(d[i - 1]!, l) ?? 0}` : ' to begin'))));
    if (there !== undefined) asked.append(button('find', 'It is on the tree. Show me', () => { choose(garden.get(there), `Here is ${s}.`); const p = garden.get(there).p; kit.look({ focus: p, yaw: Math.atan2(p[0], p[2]) * 0.8, pitch: 0.12, dist: 8.5 }); }));
  }

  return {
    update(dt, t, here) {
      if (wild && here) { next -= dt; if (next <= 0) { next = 0.55; const f = garden.ripe(); if (!f || garden.full || !unfold(f.id, false)) { wild = false; note = `The tree is full, with ${garden.fruits.size} strings. MU is not among them.`; kit.say(note); refresh(); } else kit.sound.tick(0.05, 900 + 60 * f.depth); } }
      tree.update(dt);
      flies.forEach(({ g, l, r }, i) => { const a = t * (0.16 + 0.02 * i) + i * 2.1, R = 7 + 3 * Math.sin(t * 0.13 + i), f = 0.9 * Math.sin(t * 9 + i); g.position.set(Math.sin(a) * R, -3 + 5 * Math.sin(t * 0.23 + i * 1.9) + Math.sin(t * 2 + i) * 0.3, Math.cos(a) * R); g.rotation.set(0.3, a + Math.PI / 2, 0); l.rotation.z = f; r.rotation.z = -f; });
      if (gone >= 0) { gone += dt / 9; const k = Math.min(1, gone); ghost.position.set(PLINTH[0], FLOOR + 4.3 + k * 9, PLINTH[2]); ghost.quaternion.copy(kit.camera.quaternion); ghost.scale.setScalar(1 + k * 0.8); ghostInk.opacity = Math.min(1, k * 8) * (1 - k); if (k === 1) { gone = -1; ghost.visible = false; } }
    },
    controls() {
      refresh(); const box = h('input', { type: 'text', 'data-toy': 'string', maxlength: 70, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
      return h('div', {}, where, said.el, more('mu-ask', 'Ask whether something could ever be grown', h('form', { onsubmit: (e) => { e.preventDefault(); ask(box.value); } }, h('label', {}, 'Any row of the letters M, I and U', box), h('button', { type: 'submit', 'data-toy': 'ask', style: 'margin-top:.5em' }, 'Ask')), asked));
    },
    leave() { wild = false; },
  };
};
