import * as THREE from 'three';
import * as R from '../../core/record';
import type { Build } from '../../engine/kit';
import { button, choice, h, readout, slider, more } from '../../ui/dom';
import { force } from './burst';
import { BED, PART, PLATTER, cutter, disc, phonograph } from './machines';
import { crash, drone } from './noise';
import { room } from './room';

const NAME: Record<R.PartName, string> = { horn: 'horn', plate: 'glass plate', spring: 'spring', box: 'box', arm: 'arm that rebuilds it' };
const KEYS = ['horn', 'plate', 'spring', 'box'] as const;
type Mode = 'steady' | 'escape';
/** What is happening. Times are in seconds. */
type Scene = { is: 'rest' } | { is: 'cutting' | 'carrying' | 'playing' | 'bursting' | 'mending'; t: number };
const CUTTING = 2.6, CARRY = 1.3, HANG = 5.2, MEND = 2.8;

export const build: Build = (kit) => {
  const { plate } = kit; kit.haze(20, 58);
  const shaken = force(plate.accent), shakenCutter = force(plate.accent), place = room(kit), player = phonograph(kit, shaken), machine = cutter(kit, shakenCutter), record = disc(kit);
  kit.scene.add(record.group); record.group.position.copy(PLATTER);
  const design: R.Design = { horn: 1.1, plate: 2.6, spring: 18, box: 40, felt: 0 }, shown: R.Design = { ...design };
  player.shape(shown);
  let mode: Mode = 'steady', now: Scene = { is: 'rest' }, target: R.Design = design, cut: R.Disc = R.cut(R.steady(design)), playing: R.Playing | null = null, victim: 'player' | 'cutter' = 'player';
  let aimed = false, evaded = false, spin = 0, spread = 0, sound: ReturnType<typeof drone> = null, wentToo = 0;
  record.draw(cut.hz);

  // --- words and pictures for the panel --------------------------------------
  const state = readout('state', ''), measure = readout('measure', '');
  const curve = h('canvas', { width: 330, height: 120, role: 'img', 'aria-label': 'How near each tone brings your player to breaking' }), grid = h('canvas', { width: 330, height: 196, role: 'img', 'aria-label': 'Eight players against eight records. Every place on the diagonal is a break.' });
  const others = Array.from({ length: 7 }, (_, n) => R.listed(n));
  const own = (): R.Player => ({ ...design, arm: mode === 'escape' });
  function measured() {
    const p = own(), d = R.discFor(p, R.cut(R.steady(p), 300).hz), share = R.repertoire(p);
    measure.set(`${d.strain >= 1 ? `Its weak spot is the ${NAME[d.aim]}, which shakes most at ${d.hz.toFixed(0)} swings a second.` : 'No tone can break it now.'} It plays ${share === 1 ? 'every record' : `${Math.floor(share * 100)} records in 100`} well.`);
    paint(); }
  function paint() {
    const c = curve.getContext('2d'), p = own(); if (!c) return; const W = 330, H = 120, y = (s: number) => H - 14 - Math.min(1, s / 3) * (H - 26), x = (hz: number) => (Math.log(hz / R.LOW) / Math.log(R.HIGH / R.LOW)) * W;
    c.clearRect(0, 0, W, H); c.font = '12px "Courier Prime", monospace'; const s = R.sweep(660);
    c.beginPath(); s.forEach((hz, i) => c[i ? 'lineTo' : 'moveTo'](x(hz), y(R.strain(p, hz)))); c.lineTo(W, H - 14); c.lineTo(0, H - 14); c.fillStyle = `${plate.second}66`; c.fill();
    c.beginPath(); s.forEach((hz, i) => c[i ? 'lineTo' : 'moveTo'](x(hz), y(R.strain(p, hz)))); c.strokeStyle = plate.ink; c.lineWidth = 1.6; c.stroke();
    c.setLineDash([5, 4]); c.strokeStyle = plate.accent; c.beginPath(); c.moveTo(0, y(1)); c.lineTo(W, y(1)); c.stroke(); c.setLineDash([]); c.fillStyle = plate.accent; c.fillText('breaks', 2, y(1) - 5);
    c.fillStyle = plate.ink; for (const hz of [25, 50, 100, 200, 400]) c.fillText(String(hz), x(hz) - 8, H - 2);
    const g = grid.getContext('2d'); if (!g) return; const t = R.table([...others, p]), n = t.length, k = 20; g.clearRect(0, 0, W, 196); g.font = '12px "Courier Prime", monospace'; g.fillStyle = plate.ink; g.fillText('records', 74, 12);
    t.forEach((row, i) => { g.fillStyle = plate.ink; g.fillText(i === n - 1 ? 'yours' : `player ${i + 1}`, 0, 34 + i * k); g.fillText(i === n - 1 ? 'its' : String(i + 1), 78 + i * 26, 192); row.forEach((b, j) => { g.strokeStyle = `${plate.ink}55`; g.strokeRect(74 + j * 26, 20 + i * k, 22, 16); if (b) { g.fillStyle = i === j ? plate.accent : `${plate.second}`; g.fillRect(76 + j * 26, 22 + i * k, 18, 12); } }); });
    g.fillStyle = plate.accent; g.fillText('broken', 288, 34);
  }

  // --- what happens -----------------------------------------------------------
  const go = button('cut', '', () => start('player'));
  const label = () => { const healing = now.is === 'bursting' || now.is === 'mending'; go.disabled = healing; go.textContent = healing ? 'Coming together again' : now.is !== 'rest' ? 'Stop' : mode === 'steady' ? 'Cut the record for it' : evaded ? 'Cut it again, better aimed' : 'Cut the record for it'; };
  function start(whom: 'player' | 'cutter') {
    if (now.is !== 'rest') { if (now.is !== 'bursting' && now.is !== 'mending') halt(); return; }
    kit.sound.wake(); victim = whom; kit.look(null);
    if (whom === 'cutter') { cut = R.cut(R.steady(R.CUTTER)); playing = R.run(R.CUTTER, cut.hz); target = design; now = { is: 'cutting', t: 0 }; state.set('The Cutter turns its lens on itself, and begins.'); label(); return; }
    aimed = mode === 'escape' && evaded; const m = mode === 'escape' ? R.escapist(design) : R.steady(design);
    // The first time, the Cutter looks at the escape artist as it stands. The second time it asks what it turns into.
    cut = aimed ? R.cut(m, 300) : R.cut(R.steady(design)); target = m(cut.hz); playing = R.run({ ...target, arm: mode === 'escape' }, cut.hz);
    now = { is: 'cutting', t: 0 }; state.set(`Cutting a record of one note, ${cut.hz.toFixed(0)} swings a second. It is aimed at the ${NAME[cut.aim]}.`); label();
  }
  function halt() { sound?.stop(); sound = null; kit.letGo(`a record of ${cut.hz.toFixed(0)} hertz, not finished`); target = design; now = { is: 'mending', t: MEND }; state.set('Stopped, just in time.'); label(); }
  function burst() {
    sound?.stop(0.02); sound = null; crash(kit.sound); now = { is: 'bursting', t: 0 };
    const depth = Math.min(1, playing!.broke!.at / R.SWELL), gone = place.fragile(cut.hz, depth); gone.forEach((s) => { s.broken = true; }); wentToo = gone.length;
    const too = wentToo ? ` ${wentToo === 1 ? 'One glass' : `${wentToo} glasses`} on the shelves went with it.` : '';
    if (victim === 'cutter') { state.set('The Cutter has broken, with its own record half made.'); kit.letGo('the record that the Cutter could not finish'); kit.secret('You asked for the Cutter’s own record. It can cut the one that breaks anybody, except that one.'); }
    else { state.set(`The ${NAME[playing!.broke!.name]} went first, after ${playing!.broke!.at.toFixed(1)} seconds. The record is not even scratched.${too}`); kit.letGo(mode === 'escape' ? 'an escape artist' : `a player that shook at ${cut.hz.toFixed(0)} hertz`); }
    label();
  }
  function survive() {
    sound?.stop(0.4); sound = null; const share = R.truth({ ...target, arm: mode === 'escape' }, cut.hz);
    if (share < 0.75) state.set(`It survived, but only ${Math.round(share * 100)} per cent of the note came out. It lived because it can’t really play that record.`);
    else if (mode === 'escape') { evaded = true; state.set('It read the record first, and turned into a player that this one cannot hurt. The Cutter is thinking.'); }
    else state.set('It survived, narrowly.');
    target = design; now = { is: 'mending', t: MEND }; label();
  }
  for (const m of player.meshes) kit.tap(m, () => start('player'));
  for (const m of machine.meshes) kit.tap(m, () => start('cutter'));
  kit.tap(record.group, () => start('player'));

  const home = new THREE.Vector3(), up = new THREE.Vector3(), smooth = THREE.MathUtils.smoothstep;
  let since = 0;
  function follow(dt: number) {
    // Sliders and the escape artist's rebuilding both arrive here: the shape follows the numbers.
    let moved = false; since += dt; if (since < 0.04) return;
    for (const k of KEYS) { const far = target[k] - shown[k]; if (Math.abs(far) > 1e-3 * R.RANGE[k][1]) { shown[k] += kit.calm ? far : far * (1 - Math.exp(-since * 6)); moved = true; } else if (far) { shown[k] = target[k]; moved = true; } }
    if (moved) player.shape(shown); since = 0;
  }
  measured(); label();

  return {
    update(dt, t, here) {
      const time = kit.calm ? 0 : t; follow(dt); place.open(kit.camera.position); player.arm.visible = mode === 'escape'; shaken.time.value = shakenCutter.time.value = time;
      const work = victim === 'cutter' ? shakenCutter : shaken, idle = victim === 'cutter' ? shaken : shakenCutter; idle.shake.value.fill(0); idle.spread.value = 0;
      let depth = 0, ride = 0;
      if (now.is !== 'rest') now.t += dt;
      if (now.is === 'cutting') {
        // Cutting its own record, the Cutter must shake at that tone, and the groove deepens as it goes.
        const own = victim === 'cutter', long = own ? playing!.seconds : CUTTING; ride = 0; record.draw(cut.hz, Math.min(own ? 0.6 : 1, now.t / long)); spin += dt * 7;
        if (own) { depth = Math.min(1, now.t / R.SWELL); if (here && !sound) sound = drone(kit.sound, cut.hz); }
        if (now.t >= long) { if (own) burst(); else { record.draw(cut.hz, 1); now = { is: 'carrying', t: 0 }; } }
      } else if (now.is === 'carrying') { ride = smooth(now.t, 0, CARRY); if (now.t >= CARRY) { now = { is: 'playing', t: 0 }; if (here) sound = drone(kit.sound, cut.hz); state.set(mode === 'escape' ? 'It looks the record over, and rebuilds itself.' : 'Playing. The groove gets deeper as it goes.'); } }
      else if (now.is === 'playing') { ride = 1; depth = Math.min(1, now.t / R.SWELL); if (now.t >= playing!.seconds) { if (playing!.broke) burst(); else survive(); } }
      else ride = victim === 'cutter' && now.is !== 'rest' ? 0 : 1;

      if (depth && playing) {
        const i = Math.floor((now as { t: number }).t * 60); let top = 0;
        for (const [k, f] of Object.entries(playing.frames)) { const v = Math.min(1.15, f[Math.min(i, f.length - 1)] ?? 0); top = Math.max(top, v); if (victim === 'cutter') work.shake.value.fill(top); else work.shake.value[PART[k as R.PartName]] = v; }
        if (victim === 'player') work.shake.value[PART.rest] = top * 0.35; if (kit.calm) work.shake.value = work.shake.value.map((v) => v * 0.6); sound?.level(top);
        player.group.position.set(victim === 'player' ? Math.sin(time * 27) * 0.05 * top : 0, 0, 0);
      } else { work.shake.value = work.shake.value.map((v) => (v < 0.01 ? 0 : v * Math.exp(-dt * 5))); player.group.position.set(0, 0, 0); }

      if (now.is === 'bursting') { spread = 0.86 * (1 - Math.exp(-now.t * (kit.calm ? 0.8 : 3.2))) + 0.035 * now.t; if (now.t > HANG) now = { is: 'mending', t: 0 }; }
      else if (now.is === 'mending') { spread *= Math.exp(-dt * (0.6 + now.t * 2.4)); if (now.t >= MEND) { spread = 0; for (const s of place.fragile(cut.hz, 1)) s.broken = false; now = { is: 'rest' }; if (victim === 'cutter') { cut = R.cut(R.steady(design)); record.draw(cut.hz, 1); victim = 'player'; } label(); } }
      work.spread.value = spread; for (const m of player.meshes) m.castShadow = victim !== 'player' || spread < 0.02;
      place.glass(cut.hz, now.is === 'playing' || now.is === 'cutting' ? depth : 0, time, spread);

      // The record goes from the Cutter to the player in one long throw, and turns when it is played.
      if (now.is === 'playing' || (now.is === 'bursting' && victim === 'player')) spin += dt * (now.is === 'playing' ? 3.4 : 1.1); else if (now.is === 'rest' && !kit.calm) spin += dt * 0.5;
      home.copy(BED).lerp(PLATTER, ride); home.y += Math.sin(ride * Math.PI) * 5.5; home.z += Math.sin(ride * Math.PI) * 3; record.group.position.copy(home); record.group.rotation.set(Math.sin(ride * Math.PI * 2) * 0.7, -spin, Math.sin(ride * Math.PI) * 1.3); record.group.scale.setScalar(0.7 + 0.3 * ride);
      const busy = now.is === 'cutting', p = busy ? ((now as { t: number }).t / (victim === 'cutter' ? playing!.seconds : CUTTING)) : 0;
      machine.wheel.rotation.z = kit.calm && !busy ? 0 : (machine.wheel.rotation.z - dt * (busy ? 9 : 0.4)); up.set(BED.x + (busy ? 1.55 - p * 0.95 : 1.1), BED.y + (busy ? 0.05 + 0.03 * Math.sin(time * 30) : 1.5), BED.z - 0.2); machine.head.position.lerp(up, 1 - Math.exp(-dt * 9));
    },
    controls() {
      label(); measured(); const set = (k: keyof R.Design) => (v: number) => { design[k] = v; evaded = false; label(); measured(); };
      return h('div', {}, go, state.el, measure.el,
        slider('horn', 'Horn', { min: 0.4, max: 2.4, step: 0.02, value: design.horn, show: (v) => `${v.toFixed(2)} m` }, set('horn')),
        slider('plate', 'Glass plate', { min: 1, max: 6, step: 0.1, value: design.plate, show: (v) => `${v.toFixed(1)} mm` }, set('plate')),
        slider('felt', 'Felt', { min: 0, max: 100, step: 5, value: design.felt * 100, show: (v) => (v ? `${v}%` : 'none') }, (v) => set('felt')(v / 100)),
        choice('mode', 'What kind of player', [['steady', 'Steady'], ['escape', 'Escape artist']], mode, (v) => { if (now.is === 'cutting' || now.is === 'carrying' || now.is === 'playing') halt(); mode = v; evaded = false; label(); measured(); state.set(v === 'escape' ? 'This one reads each record before it plays, and rebuilds itself to suit.' : ''); }),
        button('self', 'Ask the Cutter for its own record', () => start('cutter')),
        more('record', 'More to play with',
        slider('spring', 'Spring', { min: 2, max: 60, step: 1, value: design.spring, show: (v) => `${v} N/mm` }, set('spring')),
        slider('box', 'Box', { min: 10, max: 80, step: 1, value: design.box, show: (v) => `${v} litres` }, set('box')),
          h('p', {}, 'How hard each note shakes your player, from low notes on the left to high ones on the right. Where the line is highest, the Cutter aims.'), curve,
          h('p', {}, 'Eight players down the side, and eight records along the top. A mark means that the record breaks the player. Record 5 was cut for player 5, and so on, so there is always a mark all the way down the diagonal.'), grid));

    },
    leave() { sound?.stop(); sound = null; if (now.is !== 'rest') { now = { is: 'rest' }; spread = 0; target = design; victim = 'player'; } },
  };
};
