import * as THREE from 'three';
import { BAR, BARS, FORWARD, LENGTH } from '../../core/crab';
import { homeAfter, place, strikes, type Crab, type Join, type Side } from '../../core/ribbon';
import { InkMaterial, flat } from '../../engine/ink';
import type { Build } from '../../engine/kit';
import type { P3, View } from '../../engine/journey';
import { button, choice, h, readout, slider } from '../../ui/dom';
import { crab, sea } from './creatures';
import { COUNT, frameAt, nearestNote, LANE, strip, type Shape } from './strip';

/** Ink that shines piece by piece, by the geometry's `aGlow`. */
class RaisedInk extends InkMaterial {
  hot = { value: new THREE.Color() };
  override onBeforeCompile(s: THREE.WebGLProgramParametersWithUniforms) {
    super.onBeforeCompile(s); s.uniforms.uHotInk = this.hot;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <project_vertex>', '#include <project_vertex>\nvGlow = aGlow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform vec3 uHotInk;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uHotInk * 1.2, clamp(vGlow * 1.3, 0.0, 1.0));\n#include <opaque_fragment>');
  }
  override customProgramCacheKey() { return 'ink-raised'; }
}
const NAMES: Record<string, string> = { b: ' flat', '#': ' sharp' };
const spoken = (name: string) => name[0] + (NAMES[name[1]!] ?? '');
type Who = 'first' | 'second' | 'both';
const OPEN: Record<Join, Shape> = { cut: { curl: 0, twist: 0 }, plain: { curl: 1, twist: 0 }, twist: { curl: 1, twist: 1 } };

/** Where to stand while the ribbon is flat. */
const FLAT: View = { focus: [0, 5, 6], yaw: 0, pitch: 0.14, dist: 28 };

export const build: Build = (kit) => {
  const { plate, scene } = kit;
  kit.haze(20, 58);
  const drift = sea(kit), ribbon = strip({ low: '#125660', high: '#7a3324', rim: plate.accent, note: plate.ink, stave: '#c9b78f' });
  const paper = kit.mesh(ribbon.paper.geometry, kit.ink({ color: '#ffffff', vertexColors: true, density: 7, line: '#74897f' }));
  const raised = new RaisedInk(plate, { color: '#ffffff', vertexColors: true, density: 9 }); raised.hot.value.set('#ffb15c');
  const notes = kit.mesh(ribbon.notes.geometry, raised); paper.frustumCulled = notes.frustumCulled = false;
  const shape: Shape = { curl: 1, twist: 1 }; ribbon.lay(shape);

  const crabs = ([['first', '#e8ad4f', plate.accent, 74], ['second', plate.second, '#d9c08e', 74]] as const).map(([id, shell, trim]) => {
    const it = crab(kit, shell, trim); it.g.matrixAutoUpdate = false; scene.add(it.g);
    // The line each crab is reading.
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 2.5), flat(shell, 0.8, true)), halo = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.6), flat(shell, 0.16, true));
    for (const x of [line, halo]) { x.rotation.x = -Math.PI / 2; x.position.set(0, 0.24, -1.35); it.g.add(x); }
    kit.tap(it.g, () => { if (riding === id) stopRide(); else ride(id); });
    return { id, it, snap: 0, name: id === 'first' ? 'brass' : 'green' };
  });

  // --- the walk -------------------------------------------------------------
  let join: Join = 'twist', want: Join = 'twist', who: Who = 'both', walked = 46, pace = 5, playing = false, strolling = !kit.calm, sent = 46, clock = -1, played = 0;
  let riding: Crab | null = null, rideFrom = 0, looked = 0, told = '', dirty = true;
  const state = readout('state', ''), named = readout('named', '');
  const lift = ribbon.notes.lift, piece = (index: number, side: Side) => index + (side === 'front' ? 0 : COUNT);
  const active = (c: Crab) => who === 'both' || who === c;

  // The ride: the engine reads this view every frame for as long as it is wanted, so letting go of it is noticed.
  const eye = { focus: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0, far: 6 };
  const view: View = { get focus(): P3 { return eye.focus; }, get yaw() { return eye.yaw; }, get pitch() { return eye.pitch; }, get dist() { looked = 0; return eye.far; } };
  const go = button('play', 'Play', () => (playing ? stop() : play())), rider = button('ride', 'Ride with the brass crab', () => (riding ? stopRide() : ride('first')));
  function label() { go.textContent = playing ? 'Stop' : 'Play'; rider.textContent = riding ? 'Get off' : 'Ride with the brass crab'; }
  function play() { playing = true; walked = sent = 0; played = 0; clock = -1; if (riding) rideFrom = 0; label(); }
  function stop() { playing = strolling = false; if (played > 0) kit.letGo(walked > LENGTH && join === 'twist' ? 'a tune, on its way back' : 'a tune, halfway to meeting itself'); told = ''; label(); }
  function ride(c: Crab) { if (!playing) play(); riding = c; rideFrom = walked; looked = 0; if (who !== 'both' && who !== c) who = 'both'; aim(); kit.look(view); label(); }
  function stopRide() { riding = null; kit.look(null); label(); }

  const SIZE = 1.45, f = frameAt(0, shape), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), at = new THREE.Vector3(), m = new THREE.Matrix4();
  /** Puts a crab's axes in X (its way), Y (up from the paper) and Z (behind it), and its feet in `at`. */
  function stand(c: Crab) {
    const p = place(join, c, walked), side = p.side === 'front' ? 1 : -1, way = c === 'first' ? 1 : -1;
    frameAt(p.x / LENGTH, shape, f); X.copy(f.t).multiplyScalar(way); Y.copy(f.n).multiplyScalar(side); Z.crossVectors(X, Y);
    at.copy(f.p).addScaledVector(Z, LANE * f.scale).addScaledVector(Y, 0.08 * f.scale); return p;
  }
  function aim() {
    if (!riding) return; stand(riding);
    const d = new THREE.Vector3().addScaledVector(Y, 3.1).addScaledVector(X, -5).addScaledVector(Z, 1.2);
    eye.focus = [at.x + X.x * 1.3 - Z.x * 0.7, at.y + X.y * 1.3 - Z.y * 0.7, at.z + X.z * 1.3 - Z.z * 0.7]; eye.far = d.length(); eye.pitch = Math.asin(THREE.MathUtils.clamp(d.y / eye.far, -0.98, 0.98)); eye.yaw = Math.atan2(d.x, d.z);
  }
  const ring = (index: number, side: Side) => { lift[piece(index, side)] = 1; dirty = true; };
  kit.tap(notes, (t) => { const n = nearestNote(t.point, shape); sing(n.index, n.side); });
  function sing(index: number, side: Side = 'front') { const n = FORWARD[index]!; kit.sound.wake(); kit.sound.pluck(n.pitch, undefined, 0.7 + n.long * 0.15); ring(index, side); named.set(`${spoken(n.name)}, bar ${Math.floor(n.at / BAR) + 1} from the front, bar ${Math.floor((LENGTH - n.at - n.long) / BAR) + 1} from the end.`); }

  function settle(dt: number) {
    // Cut, turn one end over, join: never twist a closed ring.
    if (want === join && shape.curl === OPEN[join].curl && shape.twist === OPEN[join].twist) return false;
    const goal = OPEN[want], wrong = want !== 'cut' && Math.abs(shape.twist - goal.twist) > 1e-4, step = kit.calm ? 1 : dt * 0.62;
    const to = (a: number, b: number) => (Math.abs(b - a) <= step ? b : a + Math.sign(b - a) * step);
    if (wrong && shape.curl > 0) shape.curl = to(shape.curl, 0); else if (wrong) shape.twist = to(shape.twist, goal.twist); else { if (goal.curl && shape.curl === 0) kit.look(null); shape.curl = to(shape.curl, goal.curl); if (want === 'cut') shape.twist = to(shape.twist, 0); }
    if (shape.curl === goal.curl && shape.twist === goal.twist) {
      join = want; walked = sent = 0; clock = -1; told = '';
      kit.say(join === 'cut' ? 'The ribbon is flat. It has two sides and two ends.' : join === 'plain' ? 'Joined without the twist. It has two sides, and the colours clash at the join.' : 'Joined with the twist. It has one side, and the colours meet.');
    }
    ribbon.lay(shape); return true;
  }

  return {
    update(dt, t, here) {
      drift(kit.calm ? 8 : t + 40);
      const morphing = settle(Math.min(dt, 0.1));
      if (!morphing && (playing || strolling)) {
        const now = kit.sound.now, rate = playing ? pace : 3;
        let d = clock < 0 ? 0 : (now - clock) * rate; if (d < 0 || d > rate * 1.5) d = dt * rate; clock = now;
        const before = walked; walked += d;
        for (const c of crabs) if (active(c.id)) {
          for (const s of strikes(join, c.id, before, walked)) { ring(s.index, s.side); c.snap = 1; if (playing) played++; }
          // Notes are booked a little ahead on the sound's own clock.
          if (playing && here && clock >= 0) for (const s of strikes(join, c.id, Math.max(sent, walked), walked + rate * 0.25))
            kit.sound.pluck(s.note.pitch, now + (s.at - walked) / rate, Math.min(2.4, 0.35 + (s.note.long / rate) * 1.3), 0.2, who === 'both' ? (c.id === 'first' ? -0.55 : 0.55) : 0);
        }
        sent = Math.max(sent, walked + rate * 0.25);
        if (join === 'cut' && walked >= LENGTH) { walked = 0; sent = 0; if (playing) { playing = false; strolling = false; kit.say('The paper ran out, and the tune stopped with it.'); label(); } }
        if (here && playing) {
          const p = place(join, 'first', walked), bar = Math.min(BARS, Math.floor((walked % LENGTH) / BAR) + 1);
          const text = `Bar ${bar} of ${BARS}. The brass crab is ${p.side === 'front' ? 'on the front, playing forwards' : 'underneath, playing backwards'}.`; if (text !== told) { told = text; state.set(text); }
        }
      }
      if (riding) {
        aim(); looked += 1;
        if (looked > 4) { riding = null; label(); }
        else if (join === 'twist' && walked - rideFrom >= homeAfter('twist')) { rideFrom = Infinity; kit.secret('Twice round to come home once. You rode over both sides of the paper and never crossed an edge.'); }
      }
      for (const c of crabs) {
        stand(c.id); c.snap *= Math.exp(-dt * 7); c.it.g.visible = active(c.id);
        c.it.pose(walked, c.snap, playing || strolling);
        m.makeBasis(X, Y, Z).scale(new THREE.Vector3().setScalar(f.scale * SIZE)).setPosition(at); c.it.g.matrix.copy(m); c.it.g.matrixWorldNeedsUpdate = true;
      }
      if (dirty) { ribbon.ring(); dirty = false; for (let i = 0; i < lift.length; i++) if (lift[i]! > 0.004) { lift[i]! *= Math.exp(-dt * 2.4); dirty = true; } else lift[i] = 0; }
    },
    controls() {
      label();
      return h('div', {}, go, rider, state.el, named.el,
        choice('join', 'How the ends are joined', [['twist', 'Half twist'], ['plain', 'No twist'], ['cut', 'Cut open']], want, (v) => { if (v === 'cut' && want !== 'cut') kit.letGo('a join in a ribbon'); if (riding) stopRide(); want = v; kit.look(FLAT); }),
        choice('who', 'Who plays', [['both', 'Both'], ['first', 'Forwards'], ['second', 'Backwards']], who, (v) => { who = v; if (riding && !active(riding)) stopRide(); }),
        slider('pace', 'Quavers a second', { min: 2, max: 16, step: 0.5, value: pace }, (v) => { pace = v; }),
        slider('note', 'Hear one note', { min: 1, max: COUNT, value: 1, show: (v) => `${v} of ${COUNT}` }, (v) => sing(v - 1))
      );
    },
    leave() { playing = false; riding = null; strolling = !kit.calm; clock = -1; },
  };
};
