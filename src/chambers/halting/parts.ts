import * as THREE from 'three';
import type { Plate } from '../../content/types';
import { flat } from '../../engine/ink';

/** A toothed wheel lying in the xy plane, with spokes cut out of it. */
export function gear(r: number, teeth: number, deep: number) {
  const s = new THREE.Shape(), tooth = Math.min(0.13 * r, (r * 2.2) / teeth), inner = r - tooth;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, d = (Math.PI * 2) / teeth;
    for (const [f, q] of [[0, inner], [0.28, inner], [0.38, r], [0.72, r], [0.82, inner]] as const) { const x = Math.cos(a + f * d) * q, y = Math.sin(a + f * d) * q; if (i === 0 && f === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  }
  s.closePath();
  const spokes = 5, o = inner * 0.8, u = inner * 0.32;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.16, b = ((i + 1) / spokes) * Math.PI * 2 - 0.16, hole = new THREE.Path();
    hole.absarc(0, 0, o, a, b, false); hole.absarc(0, 0, u, b - 0.12, a + 0.12, true); hole.closePath(); s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -deep / 2); return g;
}
/** Many short branches in one mesh. Rings are shared at the joints, so a chain of them is one smooth stem. A heading is measured from +y towards +x. */
export function tubes(g: THREE.BufferGeometry, room: number, sides = 6) {
  const per = sides * 2, ring = Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * Math.PI * 2), Math.sin((i / sides) * Math.PI * 2)] as const);
  const [p, n, c] = [0, 1, 2].map(() => new THREE.BufferAttribute(new Float32Array(room * per * 3), 3)) as [THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute], ix = new Uint32Array(room * sides * 6);
  for (let t = 0, k = 0; t < room; t++) for (let i = 0; i < sides; i++) { const a = t * per + i, b = t * per + ((i + 1) % sides); ix.set([a, b, a + sides, b, b + sides, a + sides], k); k += 6; }
  g.setAttribute('position', p); g.setAttribute('normal', n); g.setAttribute('color', c); g.setIndex(new THREE.BufferAttribute(ix, 1));
  return {
    lay(t: number, a: THREE.Vector3, ha: number, b: THREE.Vector3, hb: number, r: number, col: THREE.Color) {
      for (const [e, q, w] of [[0, a, ha], [1, b, hb]] as const) for (let i = 0; i < sides; i++) {
        const [u, v] = ring[i]!, k = t * per + e * sides + i, x = Math.cos(w) * u, y = -Math.sin(w) * u;
        p.setXYZ(k, q.x + x * r, q.y + y * r, q.z + v * r); n.setXYZ(k, x, y, v); c.setXYZ(k, col.r, col.g, col.b);
      }
      p.needsUpdate = n.needsUpdate = c.needsUpdate = true;
    },
    count(k: number) { g.setDrawRange(0, k * sides * 6); },
  };
}
/** A spiral ramp round the y axis, climbing `turnBy` in each turn. */
export function ramp(top: number, turnBy: number, inner: number, outer: number, thick = 0.14) {
  const n = Math.round((top / turnBy) * 40), at: number[] = [], ix: number[] = [];
  for (let i = 0; i <= n; i++) { const y = (i / n) * top, a = (y / turnBy) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); for (const [r, d] of [[inner, 0], [outer, 0], [outer, 0], [outer, -thick], [outer, -thick], [inner, -thick]] as const) at.push(s * r, y + d, c * r); }
  for (let i = 0; i < n; i++) for (const j of [0, 2, 4]) { const a = i * 6 + j, b = a + 1, c = a + 6, d = b + 6; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const bellShape = () => new THREE.LatheGeometry([[0, 0.05], [0.35, 0], [0.62, -0.2], [0.78, -0.6], [0.92, -1.15], [1.3, -1.6], [1.38, -1.75], [1.2, -1.75]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40);

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d')!, t }; };
const FONT = '"Courier Prime", monospace', loaded = () => document.fonts.load(`700 40px ${FONT}`);

/** A small enamel plate with words on it. `wide` is its width in the scene. */
export function sign(text: string[], w: number, h: number, plate: Plate, wide: number, framed = true) {
  const { c, x, t } = canvas(w, h), mat = flat('#ffffff', 1); mat.map = t;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * h) / w), mat); let last = '';
  const write = (lines: string[]) => {
    const key = lines.join('\n'); if (key === last) return; last = key; text = lines;
    x.clearRect(0, 0, w, h); if (framed) { x.fillStyle = '#f3f7f9'; x.fillRect(3, 3, w - 6, h - 6); x.strokeStyle = plate.ink; x.lineWidth = 5; x.strokeRect(5, 5, w - 10, h - 10); }
    x.fillStyle = plate.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = (h * 0.62) / lines.length; x.font = `700 ${size}px ${FONT}`; const long = Math.max(...lines.map((l) => x.measureText(l).width)); if (long > w - 26) { size *= (w - 26) / long; x.font = `700 ${size}px ${FONT}`; }
    lines.forEach((l, i) => x.fillText(l, w / 2, (h * (i + 0.5)) / lines.length + size * 0.07)); t.needsUpdate = true; c.dataset.text = key;
  };
  write(text); void loaded().then(() => { last = ''; write(text); }); m.userData.write = write; m.renderOrder = 3; return m;
}

/** A wheel with 0 to 9 round its rim, its axle along x, showing 0 to the front. */
export function digits(plate: Plate) {
  const { x, t } = canvas(1280, 128);
  const paint = () => {
    x.fillStyle = '#f6f9fa'; x.fillRect(0, 0, 1280, 128); x.fillStyle = plate.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 118px ${FONT}`;
    for (let d = 0; d < 10; d++) { x.save(); x.translate(64 + d * 128, 64); x.rotate(Math.PI / 2); x.fillText(String(d), 0, 10); x.restore(); x.fillRect(d * 128 - 2, 0, 4, 128); }
    x.fillRect(0, 0, 1280, 5); x.fillRect(0, 123, 1280, 5); t.needsUpdate = true;
  };
  paint(); void loaded().then(paint);
  const geometry = new THREE.CylinderGeometry(0.42, 0.42, 0.62, 40, 1, false); geometry.rotateZ(Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ map: t }); t.wrapS = THREE.RepeatWrapping; t.offset.x = 0;
  geometry.rotateX(Math.PI / 10); return { geometry, material };
}

/** The long sheet on the machine's front: a program, with the line it is on marked. */
export function sheet(plate: Plate) {
  const W = 704, H = 864, { x, t } = canvas(W, H), mat = new THREE.MeshBasicMaterial({ map: t }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 6.5), mat);
  let args: [string, number, string, boolean] = ['', 0, '', false];
  const write = (source: string, line: number, name: string, going: boolean) => {
    args = [source, line, name, going]; const lines = source.split('\n'), rows = 24, size = 31, first = Math.max(0, Math.min(lines.length - rows + 1, line - 12));
    x.fillStyle = '#f6f9fa'; x.fillRect(0, 0, W, H); x.fillStyle = plate.ink; x.fillRect(0, 0, W, 66); x.fillStyle = '#f6f9fa'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `700 36px ${FONT}`; x.fillText(name, 22, 37);
    x.textAlign = 'right'; x.fillText(going ? 'RUNNING' : 'READY', W - 22, 37); x.textAlign = 'left';
    lines.slice(first, first + rows).forEach((l, i) => { const y = 92 + i * size, on = first + i + 1 === line; if (on) { x.fillStyle = plate.accent; x.fillRect(8, y - size / 2, W - 16, size); } x.fillStyle = plate.ink; x.font = `${on ? 700 : 400} 23px ${FONT}`; x.fillText(l, 20, y + 2); });
    t.needsUpdate = true;
  };
  void loaded().then(() => write(...args)); return { mesh, write };
}
