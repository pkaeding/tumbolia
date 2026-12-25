import * as THREE from 'three';
import { arithmoquine, describesItself, parse, quine, tidy, toNumber, write } from '../../core/godel';
import { AXIOMS, both, fill, gName, HOLES, holds, isProofOf, isSquare, PROOFS, proofNumber, reason, runSelf, SELF, spoil, system, threes, type Deed } from '../../core/summit';
import { flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, type, more } from '../../ui/dom';
import { cells, Tablets, type Cell } from './tablets';
import { water } from './water';
import { marks, Wheels, type Mark } from './wheels';

type Step = '1' | '2' | '3' | '4' | '5';
type End = keyof typeof PROOFS;
const HEAD: Record<Step, string> = { 1: 'Give each sign a number', 2: 'Now a proof is a number', 3: 'A sentence with a hole in it', 4: 'Feed it its own number', 5: 'It speaks' };
const DEEP = 7, MOST = 12;

export const build: Build = (kit) => {
  const { chamber, plate, scene } = kit, P = new THREE.Color(plate.paper);
  kit.haze(26, 74); kit.sun.position.set(-7, 15, 24);
  const wheels = new Wheels(kit), pool = water(kit), stones = new Tablets(kit, new THREE.Vector3(0, 0, 3.6), 11.4, 3.75);
  AXIOMS.forEach((a) => wheels.add(marks(a), plate.ink, true));

  // The hand that carries the globe, and what the water makes of both.
  const [sx, sy, sz] = chamber.seed, r = chamber.seedRadius, brass = kit.ink({ color: P.clone().lerp(new THREE.Color(plate.ink), 0.7), line: P, density: 8, round: true }), drowned = kit.ink({ color: P.clone().lerp(new THREE.Color(plate.accent), 0.3), density: 8, round: true });
  for (const [m, ink] of [[1, brass], [-1, drowned]] as const) {
    const hand = kit.mesh(new THREE.CylinderGeometry(0.06, 0.26, sy - r, 8), ink); hand.position.set(sx, (m * (sy - r)) / 2, sz); if (m < 0) hand.rotation.x = Math.PI;
    const cradle = kit.mesh(new THREE.TorusGeometry(r + 0.14, 0.075, 8, 56), ink); cradle.position.set(sx, m * sy, sz);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, ray = kit.mesh(new THREE.ConeGeometry(0.07, i % 2 ? 0.45 : 0.9, 5), ink), R = r + 0.3 + (i % 2 ? 0.2 : 0.42); if (Math.abs(a - 1.5 * Math.PI) < 0.1 && m > 0) { ray.visible = false; } ray.position.set(sx + Math.cos(a) * R, m * sy + Math.sin(a) * R, sz); ray.rotation.z = a - Math.PI / 2; }
  }
  const moon = kit.mesh(new THREE.SphereGeometry(r, 40, 24), kit.ink({ color: P.clone().lerp(new THREE.Color(plate.accent), 0.2), line: P.clone().lerp(new THREE.Color(plate.accent), 0.75), density: 7, round: true })); moon.position.set(sx, -sy, sz);

  // The loop: out of the hole, down through the water and round to the beginning of the same sentence.
  const way = new THREE.CatmullRomCurve3([[1.75, 0.2, 0.5], [3.4, -0.5, 1.4], [5.9, -1.6, 1.2], [4.9, -4, 0.8], [0, -5, 0.8], [-5.1, -4, 0.8], [-6.5, -0.4, 0.7], [-5.9, 2.6, 0.5], [-4.35, 3.15, 0.35]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const BEADS = 64, beads = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13), flat(plate.second), BEADS), bead = new THREE.Object3D(); beads.position.copy(stones.place); beads.frustumCulled = false; beads.visible = false; scene.add(beads); let drawn = 0;
  const cord = new THREE.Mesh(new THREE.TubeGeometry(way, 120, 0.035, 5), flat(plate.second)); cord.position.copy(stones.place); cord.visible = false; scene.add(cord);
  const looping = () => step === '5' || (step === '4' && hole === UNCLE && fed);
  function loop(dt: number, t: number) {
    drawn = looping() ? (kit.calm ? 1 : Math.min(1, drawn + dt / 3)) : 0; beads.visible = cord.visible = drawn > 0; cord.geometry.setDrawRange(0, Math.floor(drawn * 120) * 30); if (!drawn) return;
    for (let i = 0; i < BEADS; i++) { const k = ((i + (kit.calm ? 0 : (t * 1.6) % 1)) / BEADS), on = k < drawn; way.getPointAt(Math.min(1, k), bead.position); bead.rotation.set(t, t * 0.7 + i, 0); bead.scale.setScalar(on ? 0.75 + 0.9 * Math.max(0, 1 - Math.abs(k - ((t * 0.22) % 1.2)) * 12) : 1e-4); bead.updateMatrix(); beads.setMatrixAt(i, bead.matrix); }
    beads.instanceMatrix.needsUpdate = true;
  }

  // --- where the visitor has got to ---
  let step: Step = '1', text = '∀a:~Sa=0', sum = 'Change it above, and see which sum does it below.', wrong = '';
  let end: End = 'S0=S0', presses = 0, spoilt: { number: bigint; what: string } | null = null;
  let hole = 0, n = 2, fed = false, suppose: 'false' | 'true' | 'not' = 'false', level = 0;
  const UNCLE = 3, names = [...HOLES.map((x) => x.says), 'has no proof once it is put into its own hole'];

  /** The uncle, or G when something is in the hole. PROOF and QUINE are stand-ins, so they have no digits to show. */
  const uncle = (inHole: Cell, all?: Cell['kind']): Cell[][] => [cells('~∃a:∃a′:'), [...cells('<'), { up: `PROOF${level ? gName(level).slice(1) : ''}\n{a, a′}`, down: '· · ·', w: 3.4 }, ...cells('∧')], [{ up: 'QUINE {', down: '· · ·', w: 3.2 }, inHole, { up: ', a′}', down: '· · ·', w: 1.7 }, ...cells('>')]].map((r) => r.map((c) => (all && c !== inHole ? { ...c, kind: all } : c)));
  const gMarks = (k: number): Mark[] => [...marks('~∃a:∃a′:<'), { up: 'PROOF' + (k ? gName(k).slice(1) : ''), down: '···' }, ...marks('∧'), { up: 'QUINE', down: '···' }, { up: 'u' + (k ? gName(k).slice(1) : ''), down: '123' }, ...marks('>')];
  const pieces = (t: string, name: string, c: Cell): Cell[] => t.split(new RegExp(`${name}(?!′)`)).flatMap((p, i) => [...(i ? [c] : []), ...cells(p)]);
  function rows(): Cell[][] {
    if (step === '1') return [cells(text)];
    if (step === '2') {
      const v = verdict(); if (!v.lines.length) return [[{ up: '?', down: '?', kind: 'bad' }]];
      return v.lines.map((l, i) => (l === null ? [{ up: 'no such signs', down: '? ? ?', w: 5, kind: 'bad' as const }] : cells(l).map((c) => (i === v.fault ? { ...c, kind: 'bad' as const } : v.fault >= 0 && i > v.fault ? { ...c, kind: 'dim' as const } : c))));
    }
    if (step === '5') return uncle({ up: 'u', down: '123…\n…666', w: 1.4 }, 'hot');
    if (hole === UNCLE) return uncle(fed && step === '4' ? { up: 'u', down: '123…\n…666', w: 1.4, kind: 'hot' } : { up: 'a′′', down: '262\n163\n163', w: 1.4, kind: 'hole' });
    const H = HOLES[hole]!;
    if (step === '3') return [pieces(H.text, H.hole, { up: 'S'.repeat(n) + '0', down: '123'.repeat(n) + '666', w: Math.max(1.3, (n + 1) * 0.42), kind: 'hole' })];
    return [pieces(H.text, H.hole, fed ? { up: 'SSS…S0', down: '123…\n…666', w: 2.4, kind: 'hot' } : { up: H.hole, down: H.hole === 'a' ? '262' : '262\n163', w: 1.2, kind: 'hole' })];
  }
  const proof = () => proofNumber(PROOFS[end]), verdict = () => isProofOf(spoilt?.number ?? proof(), toNumber(end));
  const chord = (...m: number[]) => m.forEach((x, i) => kit.sound.pluck(x, kit.sound.now + i * 0.07, 1.6, 0.13));
  function show(ring = true) { stones.show(rows()); if (ring) { const w = 6; for (let i = 0; i < 3; i++) pool.ripple((i - 1) * w * 0.6, stones.place.z, 5 + i); } refresh(); }
  function to(s: Step) { step = s; fed = false; if (s === '4' || s === '3') hole = 0; if (s === '5') { wheels.rush = 2.2; wheels.all.forEach((w) => { w.glow.value = 1; }); chord(45, 52, 57, 61, 64, 69, 73); kit.say('I cannot be proved here.'); } else chord(57 + Number(s) * 2, 64 + Number(s) * 2); show(); }
  function deed(d: Deed) { const b = both(text, d); if (!b) return; text = b.text; sum = `Below: ${b.sum} = ${b.number}`; wrong = ''; chord(62, 69); show(); }
  function feed() {
    if (stones.feeding || fed) return;
    const number = hole === UNCLE ? 'u' : arithmoquine(HOLES[hole]!.text)!.number.toString(); chord(45, 50, 57);
    stones.feed(number, () => { fed = true; const p = stones.hole(); if (p) pool.ripple(p.x, p.z, 9); chord(57, 62, 69, 74); show(); });
    pool.ripple(stones.hole()?.x ?? 0, stones.place.z, 4); refresh();
  }
  function grow() {
    if (level >= MOST) return;
    wheels.add(gMarks(level), plate.second, kit.calm); level++; wheels.rush = 1.1; pool.ripple(0, 1, 16); pool.ripple(0, 1, 11); chord(45 + level, 52 + level, 57 + level, 64 + level); show(false);
    if (level === DEEP) { kit.letGo('the last axiom anyone would ever need'); kit.secret('Seven sentences taken on trust, and an eighth already waiting. Add them all at once, without end, by any rule a machine can follow, and there is still another.'); }
  }
  function shrink() { if (!level) return; wheels.trim(AXIOMS.length); kit.letGo(`${level} ${level === 1 ? 'axiom' : 'axioms'} taken on trust`); level = 0; show(); }

  kit.tap(stones.group, () => { if (step === '1') deed('not'); else if (step === '2') { harm(); } else if (step === '3') { n = (n + 1) % 13; show(); } else if (step === '4') { if (fed) { fed = false; show(); } else feed(); } else grow(); });
  for (const w of wheels.all) kit.tap(w.g, () => { wheels.rush = Math.min(3, wheels.rush + 1); w.glow.value = 1; chord(50 + wheels.all.indexOf(w) * 3); });
  function harm() { spoilt = spoil(proof(), presses++); kit.sound.tick(0.2, 500); show(); }

  // --- the panel ---
  const root = h('div', {}), told = readout('told');
  const long = (s: string, id: string) => h('p', { 'data-toy': id, style: 'overflow-wrap:anywhere;font-family:"Courier Prime",monospace;font-size:.95rem' }, s);
  const p = (s: string, id?: string) => h('p', id ? { 'data-toy': id } : {}, s);
  function body(): (Node | string)[] {
    switch (step) {
      case '1': {
        const box = h('input', { type: 'text', 'data-toy': 'sentence', value: text, maxlength: 60, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'signs-help' });
        const eq = parse(text)?.kind === 'equal';
        return [p('Every sign has a code of three digits. Put the codes in a row and the whole sentence is one long number. Here 0 is nought, S means “the next number after”, and ~ means “it is not true that”. So S0 is 1.'), long(toNumber(text).toString().replace(/(...)(?=.)/g, '$1 '), 'number'),
          button('not', text.startsWith('~') ? 'Take ~ away' : 'Put ~ in front', () => deed('not')), button('after', 'S on both sides', () => deed('after'), { disabled: !eq }), button('turn', 'Turn it round', () => deed('turn'), { disabled: !eq }), long(sum, 'sum'),
          ...['0=0', '(S0+S0)=SS0', '∀a:~Sa=0'].map((s, i) => button(`sample-${i}`, s, () => { text = s; wrong = ''; sum = ''; show(); })),
          more('godel', 'Write one yourself', h('form', { onsubmit: (e) => { e.preventDefault(); const f = parse(box.value); if (f) { text = write(f); wrong = ''; sum = ''; show(); } else { wrong = `“${tidy(box.value)}” is not a well-made sentence. Every plus and times needs its round brackets.`; refresh(); } } },
            h('label', {}, 'A sentence of your own', box), h('p', { id: 'signs-help', style: 'font-size:.92rem' }, 'Use 0 S a = + * ( ) ~ : < > and & | for and, or. E is “there is”, V is “for all”, and \' makes a new letter.'), h('button', { type: 'submit', 'data-toy': 'write' }, 'Stand it on the water')), wrong ? p(wrong, 'wrong') : '')];
      }
      case '2': {
        const v = verdict(), lines = v.lines;
        return [p('A proof is a list of lines. Each line is either something we agreed on at the start (an axiom) or follows from the lines above by a rule. Give the whole list a number too. Now checking a proof is only a sum, and a machine can do it.'),
          choice<End>('proof', 'A proof of', [['S0=S0', '1 = 1'], ['(S0+S0)=SS0', '1 + 1 = 2']], end, (x) => { end = x; spoilt = null; show(); }),
          h('ol', { style: 'padding-left:1.4em;overflow-wrap:anywhere' }, ...lines.map((l, i) => h('li', {}, type(l ?? 'no such signs'), l === null || (v.fault >= 0 && i >= v.fault) ? (i === v.fault ? ' ✗' : '') : `, ${reason(lines as string[], i)}`))),
          long((spoilt?.number ?? proof()).toString(), 'proof-number'), p((spoilt ? `You changed ${spoilt.what}. ` : '') + v.says, 'verdict'),
          button('spoil', 'Spoil it', harm), button('mend', 'Mend it', () => { spoilt = null; chord(60, 67); show(); }, { disabled: !spoilt }),
          p('So “this number is a proof of that number” is a plain fact about two numbers, just like “this number is twice that number”. And facts about numbers are what these sentences are for.')];
      }
      case '3': {
        const H = HOLES[hole];
        return [p('Now take a sentence and leave a hole where a number could go. Put in different numbers, and sometimes what it says is true and sometimes it isn’t.'), holesFor([0, 1, 2, UNCLE]),
          ...(H ? [slider('fill', 'Put a number in', { min: 0, max: 12, value: n, show: String }, (x) => { n = x; stones.show(rows()); say3(); }), told.el]
            : [p('This is the one we want. It says of a number: take the formula with that number, put the number into its own hole, and nothing proves the result. Hofstadter calls it the uncle.'), p('PROOF is the check you did in step two and QUINE is the filling of holes, both written as formulas about numbers. In full they would run for pages, so these two words are abbreviations, and their reflections are only dots.')])];
      }
      case '4': {
        const q = hole === UNCLE ? null : arithmoquine(HOLES[hole]!.text)!;
        return [p('The sentence has a hole for a number. But the sentence also is a number. So…'), holesFor([0, 2, UNCLE]), q ? long(`Its number is ${threes(q.number)}`, 'own') : p('Its number is u. We cannot print u, because PROOF and QUINE are only abbreviations here. But it is one definite number.', 'own'),
          button('feed', fed ? 'Take it out again' : 'Feed it its own number', () => { if (fed) { fed = false; show(); } else feed(); }),
          fed ? p(q ? `Now it has ${threes(q.number)} S’s in a row and says “my own formula’s number ${HOLES[hole]!.says}”. ${hole === 2 ? 'That is false: its number is not one.' : isSquare(q.number) ? 'That is false.' : 'That is true, and we checked.'} No one could write it out, but it is a sentence like any other.`
            : 'Read it slowly. It says that nothing proves the sentence you get by putting u into the hole of formula u. You have just put u into the hole of formula u. It is talking about itself.', 'fed') : ''];
      }
      case '5': return [p(`This is ${gName(level)}, and what it says is: I cannot be proved in ${system(level)}. ${level ? '' : 'TNT is the name of the set of rules that we are using.'}`, 'g'),
        choice<'false' | 'true' | 'not'>('suppose', 'Suppose…', [['false', 'it is false'], ['true', 'it is true'], ['not', '~G is proved']], suppose, (x) => { suppose = x; refresh(); }),
        p({ false: 'Then it can be proved, for that is what it denies. So the system has proved something false. If you trust the system never to do that, this cannot be.', true: 'Then it cannot be proved, exactly as it says. Nothing breaks. It is a true sentence that the system will never prove, and you know that only as far as you trust the system.', not: 'Then the system claims that some number is the number of a proof of G. Yet try 0, try 1, try 2: it can check that each one is not. A system that says such things may never contradict itself outright, but it is not telling the truth about the counting numbers.' }[suppose], 'then'),
        h('h2', {}, 'Then add it to the rules'), p(level ? `You have taken ${level} on trust. The system is now ${system(level)}, its proofs include new ones, so PROOF has changed, u has changed, and here is ${gName(level)}.` : 'If G is true, take it as a sixth axiom and be done with it. Watch the wheels.', 'tower'),
        button('add', level >= MOST ? 'And so on, for ever' : `Add ${gName(level)} as an axiom`, grow, { disabled: level >= MOST }), level ? button('shrink', 'Trust only the first five', shrink) : ''];
    }
  }
  const say3 = () => { const H = HOLES[hole]; if (H) told.set(`${n} ${H.says}. ${holds(fill(H.text, H.hole, n), n) ? 'True.' : 'False.'}`); };
  const holesFor = (which: number[]) => choice('hole', 'It says of a number that it…', which.map((i) => [String(i), names[i]!] as const), String(hole), (x) => { hole = Number(x); fed = false; show(); });
  function refresh() {
    const on = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null, toy = on?.dataset.toy ?? on?.closest<HTMLElement>('[data-toy]')?.dataset.toy; say3();
    root.replaceChildren(choice<Step>('step', 'Building the sentence', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], step, to), h('h2', { 'data-toy': 'head' }, HEAD[step]), ...body(),
      ...(step !== '5' ? [button('next', 'Next step', () => to(String(Number(step) + 1) as Step), { class: 'main' })] : []));
    if (toy) { const el = root.querySelector<HTMLElement>(`[data-toy="${toy}"]`); (el?.matches('fieldset') ? el.querySelector<HTMLElement>('input:checked') : el && !(el as HTMLButtonElement).disabled ? el : root.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true }); }
  }

  function words() {
    const out = h('div', { 'data-toy': 'quined', role: 'status' }), box = h('input', { type: 'text', 'data-toy': 'phrase', value: 'yields falsehood when preceded by its quotation', maxlength: 120, autocomplete: 'off' });
    const go = () => { const s = box.value.trim(); if (!s) return; out.replaceChildren(h('p', { style: 'font-size:1.12rem' }, quine(s)), p(describesItself(quine(s)) ? 'The phrase speaks of itself with its quotation in front. That is this very sentence. It has no “I” or “this sentence” in it, and still it talks about itself.' : 'This sentence speaks of the phrase inside the quotation marks, and not of the whole of itself. Try a phrase that ends “when preceded by its quotation”.')); };
    const print = h('div', { 'data-toy': 'printed', role: 'status' });
    return h('details', { 'data-toy': 'words' }, h('summary', {}, 'The same trick, in words'),
      p('W. V. Quine found a way to do it in English. Take a phrase, and put the phrase in quotation marks in front of itself.'), h('form', { onsubmit: (e) => { e.preventDefault(); go(); } }, h('label', {}, 'A phrase', box), h('button', { type: 'submit', 'data-toy': 'quine', style: 'margin-top:.5em' }, 'Precede it by its quotation')),
      ...['is a sentence with no beginning', 'cannot be proved when preceded by its quotation'].map((s, i) => button(`phrase-${i}`, s, () => { box.value = s; go(); })), out,
      p('Here it is as a program: a phrase, and the same phrase in quotes. It is real JavaScript, with “print” for the way out.'), h('pre', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, SELF),
      button('run', 'Run it, and compare', () => { const got = runSelf(); print.replaceChildren(p('It printed:'), h('pre', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, got), p(got === SELF ? `The same ${SELF.length} characters, one for one.` : 'Not the same. Something is wrong with your browser, or with us.')); }), print);
  }

  stones.show(rows());
  // On a phone the words cover the water, so lift the picture while they are open.
  let lifted = false; const lift = () => { const on = root.isConnected && innerWidth <= 820; if (on !== lifted) { lifted = on; kit.look(on ? { focus: [0, -4.4, 0], yaw: 0, pitch: 0.21, dist: 30 } : null); } };
  return {
    update(dt, t, here) {
      if (here) lift();
      wheels.update(dt, kit.calm); stones.update(dt, t); pool.update(dt, t); loop(dt, t); },
    controls() { refresh(); return h('div', {}, words(), root); },
  };
};
