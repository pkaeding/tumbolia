import * as THREE from 'three';
import { tone } from '../../core/shepard';
import { stair } from '../../core/stair';
import { eye } from '../../engine/journey';
import type { Build } from '../../engine/kit';
import { button, h, readout, slider } from '../../ui/dom';

const NAMES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];

export const build: Build = (kit) => {
  const { plate, scene, quality } = kit;
  const E = eye(kit.chamber.home), S = stair(E, [-4.6, -2.3, -4.6], 3, 2.75, 0.72), n = S.count;
  kit.haze(27, 62);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stone = kit.ink({ density: 5 }), cap = kit.ink({ color: '#fbf5e6', density: 5 }), roof = kit.ink({ color: plate.accent, density: 5 });
  const steps: THREE.Group[] = [];

  // Every part is a periodic pattern scaled about the eye, so whatever is built matches at the join.
  for (let k = 0; k < n; k++) {
    const { p, scale: s } = S.at(k), g = new THREE.Group(), w = S.width, corner = k % S.perSide === 0;
    g.position.set(...p); g.scale.setScalar(s); scene.add(g); steps.push(g);
    const wide = w * 1.045;
    const lip = kit.mesh(box, kit.ink({ color: '#fbf5e6', density: 5 }), g); lip.scale.set(wide + 0.12, 0.16, wide + 0.12); lip.position.y = -0.08;
    const deep = corner ? 46 : 1.6 + 0.9 * Math.abs((k % S.perSide) - S.perSide / 2);
    const body = kit.mesh(box, stone, g); body.scale.set(wide, deep, wide); body.position.y = -0.16 - deep / 2;
    if (corner) for (let j = 0; j < 9; j++) {
      const band = kit.mesh(box, cap, g); band.scale.set(wide + 0.22, 0.2, wide + 0.22); band.position.y = -4.2 - j * 4.4;
      for (const [x, z, r] of [[0, wide / 2, 0], [wide / 2, 0, Math.PI / 2]] as const) {
        const window = new THREE.Mesh(arch(), dark); window.position.set(x * 1.004, -7.2 - j * 4.4, z * 1.004); window.rotation.y = r; g.add(window);
      }
    }
    kit.tap(g, () => play(k, true));
  }

  // The climbers. Two go down, for company.
  const people = Array.from({ length: 9 }, (_, i) => {
    const down = i >= 7, g = new THREE.Group(), robe = down ? kit.ink({ color: plate.second, round: true, density: 9 }) : roof;
    const coat = kit.mesh(new THREE.ConeGeometry(0.3, 1.02, 12), robe, g); coat.position.y = 0.51;
    const head = kit.mesh(new THREE.SphereGeometry(0.17, 14, 10), cap, g); head.position.y = 1.08;
    const hood = kit.mesh(new THREE.ConeGeometry(0.215, 0.42, 12), robe, g); hood.position.set(0, 1.24, -0.03);
    scene.add(g); return { g, k: down ? (i - 7) * 6 + 2.5 : (i * n) / 7, down };
  });

  // Far towers, sinking into the page.
  const many = Math.round(70 * quality.amount), shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.12, 1, 10), kit.ink({ round: true, density: 6 }), many);
  const tops = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 2.6, 10), kit.ink({ color: plate.accent, round: true, density: 6 }), many);
  const m = new THREE.Matrix4();
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996, r = 19 + 18 * Math.sqrt((i + 1) / many), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const facing = (x + z) / r, top = -7 - 7 * Math.max(0, facing) + 6 * Math.sin(i * 7.1), w = 0.7 + 0.6 * Math.abs(Math.sin(i * 3.3));
    m.makeScale(w, 60, w).setPosition(x, top - 30, z); shaft.setMatrixAt(i, m);
    m.makeScale(w, w, w).setPosition(x, top + 1.3 * w, z); tops.setMatrixAt(i, m);
  }
  scene.add(shaft, tops);

  // --- the tune ---
  let climbing = false, pace = 2.2, step = 0, lit = -1, next = 0, laps = 0, opened = false;
  const glow = new Float32Array(n), note = readout('note', ''), bars = h('canvas', { width: 330, height: 74, hidden: true, role: 'img', 'aria-label': 'Nine voices, loud in the middle and silent at both ends' });
  function play(k: number, touched = false) {
    lit = k; glow[k] = 1;
    kit.sound.blend(tone(k / 12).map((x) => ({ hertz: x.hz, level: x.gain })), undefined, touched ? 0.9 : 0.92 / pace, 0.5);
    note.set(`${NAMES[k % 12]}${climbing && laps ? `, ${laps} ${laps === 1 ? 'octave' : 'octaves'} above where we began` : ''}`); draw();
  }
  function draw() {
    const c = bars.getContext('2d'); bars.hidden = lit < 0; if (!c) return;
    c.clearRect(0, 0, 330, 74); if (lit < 0) return;
    c.fillStyle = plate.ink; c.fillRect(0, 71, 330, 2);
    tone(lit / 12).forEach((x) => { const o = Math.log2(x.hz / 27.5) / 9; c.fillStyle = plate.accent; c.fillRect(6 + o * 312, 70 - x.gain * 300, 9, x.gain * 300); });
  }
  const colour = new THREE.Color('#fbf5e6'), hot = new THREE.Color(plate.accent);

  return {
    update(dt, _t, here) {
      for (const q of people) {
        const v = kit.calm ? 0 : dt * (climbing ? pace : 0.8);
        q.k = (q.k + (q.down ? -v : v) + n) % n;
        const i = Math.floor(q.k), f = q.k - i, go = Math.min(1, Math.max(0, (f - 0.35) / 0.65)), e = go * go * (3 - 2 * go);
        const a = S.at(i), b = S.at(Math.min(n, i + 1)), across = S.at(i + e);
        q.g.position.set(across.p[0], a.p[1] + (b.p[1] - a.p[1]) * Math.min(1, e * 1.6) + Math.sin(e * Math.PI) * 0.22, across.p[2]);
        q.g.scale.setScalar(across.scale); q.g.rotation.y = a.heading + (q.down ? Math.PI : 0);
      }
      if (climbing) { next -= dt; if (next <= 0) { next += 1 / pace; play(step); step++; if (step === n) { step = 0; laps++; } } }
      steps.forEach((g, k) => {
        glow[k]! *= Math.exp(-dt * 3.2);
        ((g.children[0] as THREE.Mesh).material as THREE.MeshLambertMaterial).color.copy(colour).lerp(hot, glow[k]!);
      });
      if (here && !opened && kit.camera.position.distanceTo(new THREE.Vector3(...E)) > 13 && kit.camera.position.length() < 32 && kit.camera.position.length() > 20) { opened = true; kit.secret('The stair never joined. It only seemed to, from the one place where you stood.'); }
    },
    controls() {
      const go = button('climb', climbing ? 'Stop' : 'Climb', () => {
        climbing = !climbing; next = 0; go.textContent = climbing ? 'Stop' : 'Climb';
        if (!climbing) { kit.letGo(laps ? `a tune that had climbed ${laps} octaves` : 'a tune, partway up'); laps = 0; }
      });
      draw();
      return h('div', {}, go, button('trick', 'Look from the side', () => kit.look({ focus: [0, 0, 0], yaw: 2.5, pitch: 0.3, dist: 24 })), button('back', 'Stand in the one place', () => kit.look(null)),
        slider('pace', 'Steps a second', { min: 1, max: 8, step: 0.2, value: pace, show: (v) => v.toFixed(1) }, (v) => { pace = v; }), note.el, bars);
    },
    leave() { climbing = false; laps = 0; },
  };
};

const dark = new THREE.MeshBasicMaterial({ color: '#1d2a4d' });
let door: THREE.ShapeGeometry | undefined;
function arch() {
  if (door) return door;
  const s = new THREE.Shape(); s.moveTo(-0.42, -0.8); s.lineTo(0.42, -0.8); s.lineTo(0.42, 0.5); s.absarc(0, 0.5, 0.42, 0, Math.PI, false); s.lineTo(-0.42, -0.8);
  return (door = new THREE.ShapeGeometry(s, 10));
}
