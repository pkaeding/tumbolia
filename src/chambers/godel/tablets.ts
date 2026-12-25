import * as THREE from 'three';
import { CODONS } from '../../core/godel';
import type { Kit } from '../../engine/kit';

/** One standing stone: what it says above the water, and what its reflection says. */
export interface Cell { up: string; down: string; w?: number; kind?: 'hole' | 'hot' | 'bad' | 'dim' }
export const cells = (s: string): Cell[] => [...s].map((c) => ({ up: c, down: CODONS[c] ?? '···' }));
interface Stone { row: number; col: number; cell: Cell; top: THREE.Group; low: THREE.Group; at: THREE.Vector3; size: number; k: number; wait: number; tone: string }

const DEEP = 0.34;
/** The sentence in the middle. Its reflection is never quite a reflection. */
export class Tablets {
  readonly group = new THREE.Group();
  private stones: Stone[] = []; private going: Stone[] = [];
  private pages = new Map<string, THREE.CanvasTexture>();
  private box = new THREE.BoxGeometry(1, 1, DEEP); private sheet = new THREE.PlaneGeometry(1, 1);
  private inks: Record<string, { body: THREE.Material; low: THREE.Material; ink: string; under: string }>;
  /** How far up numbers from below have come into the hole, 0 to 1, or -1. */
  private rise: { k: number; mesh: THREE.Mesh; to: THREE.Vector3; done: () => void } | null = null;

  constructor(private kit: Kit, readonly place: THREE.Vector3, private wide: number, private high: number) {
    this.group.position.copy(place); kit.scene.add(this.group); const { plate } = kit, P = new THREE.Color(plate.paper);
    const make = (c: string, t: number, line: string, ink: string, under: string, low = plate.accent) => ({ body: kit.ink({ color: P.clone().lerp(new THREE.Color(c), t), line, density: 9, glow: 0.4 }), low: kit.ink({ color: P.clone().lerp(new THREE.Color(low), 0.2), line: P.clone().lerp(new THREE.Color(low), 0.36), density: 9 }), ink, under });
    this.inks = {
      plain: make(plate.ink, 0.9, '#a08d58', plate.paper, plate.accent), hot: make(plate.accent, 0.95, '#2f5f96', plate.paper, plate.ink),
      bad: make(plate.second, 0.95, '#8d3f5d', plate.paper, plate.second, plate.second), hole: make(plate.second, 0.12, plate.second, plate.second, plate.second), dim: make(plate.ink, 0.3, '#514a3a', plate.ink, plate.accent),
    };
    void document.fonts.load('50px "Courier Prime"').then(() => { for (const [k, t] of this.pages) this.write(k, t); });
  }
  private page(text: string, colour: string, w: number) {
    const key = `${colour}|${w}|${text}`, old = this.pages.get(key); if (old) return old;
    const c = document.createElement('canvas'); c.height = 144; c.width = Math.round(Math.min(1152, 128 * w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.pages.set(key, t); this.write(key, t); return t;
  }
  private write(key: string, t: THREE.CanvasTexture) {
    const [colour, , ...rest] = key.split('|'), text = rest.join('|'), c = t.image as HTMLCanvasElement, g = c.getContext('2d')!, rows = text.split('\n'), wide = Math.max(...rows.map((r) => [...r].length), 1);
    const px = Math.min(112, (c.width * 0.92) / (wide * 0.6), (c.height * 0.9) / rows.length); g.clearRect(0, 0, c.width, c.height); g.font = `${px}px "Courier Prime", monospace`; g.fillStyle = g.strokeStyle = colour!; g.lineWidth = px * 0.035; g.textAlign = 'center'; g.textBaseline = 'middle';
    rows.forEach((r, i) => { const y = c.height / 2 + (i - (rows.length - 1) / 2) * px + px * 0.09; g.fillText(r, c.width / 2, y); g.strokeText(r, c.width / 2, y); }); t.needsUpdate = true;
  }
  private stone(row: number, col: number, cell: Cell, at: THREE.Vector3, size: number): Stone {
    const w = cell.w ?? 1, k = this.inks[cell.kind ?? 'plain']!, side = (text: string, colour: string, body: THREE.Material) => {
      const g = new THREE.Group(), b = this.kit.mesh(this.box, body, g); b.scale.set(w * 0.93, 1.24, 1);
      if (text) { const m = new THREE.Mesh(this.sheet, letters(this.page(text, colour, w))); m.scale.set(w * 0.93, 1.05, 1); m.position.z = DEEP / 2 + 0.012; m.renderOrder = 3; g.add(m); }
      this.group.add(g); return g;
    };
    return { row, col, cell, at, size, k: 0, wait: 0, tone: '', top: side(cell.up, k.ink, k.body), low: side(cell.down, k.under, k.low) };
  }
  /** Show these rows, the first at the top. Stones that say the same in the same place stay as they are. */
  show(rows: Cell[][]) {
    const widths = rows.map((r) => r.reduce((s, c) => s + (c.w ?? 1), 0)), size = Math.min(1.75, this.wide / Math.max(...widths), this.high / (rows.length * 1.3)), old = new Map(this.stones.map((s) => [`${s.row},${s.col}`, s])), next: Stone[] = [];
    rows.forEach((r, i) => {
      let x = -(widths[i]! * size) / 2; const y = (rows.length - 1 - i) * 1.32 * size + 0.72 * size;
      r.forEach((c, j) => {
        const w = (c.w ?? 1) * size, at = new THREE.Vector3(x + w / 2, y, 0), was = old.get(`${i},${j}`); x += w;
        if (was && was.cell.up === c.up && was.cell.down === c.down && was.cell.kind === c.kind && was.cell.w === c.w) { was.at = at; was.size = size; next.push(was); old.delete(`${i},${j}`); }
        else { const s = this.stone(i, j, c, at, size); s.wait = 0.12 + j * 0.035 + i * 0.08; if (this.kit.calm) s.k = 1; next.push(s); }
      });
    });
    for (const s of old.values()) { s.wait = 0; this.going.push(s); }
    this.stones = next;
  }
  /** Where the hole is, in the chamber's units. */
  hole(): THREE.Vector3 | null { const s = this.stones.find((x) => x.cell.kind === 'hole'); return s ? s.at.clone().add(this.place) : null; }
  /** A number comes up through the water and into the hole. */
  feed(number: string, done: () => void) {
    const to = this.stones.find((x) => x.cell.kind === 'hole'); if (!to || this.kit.calm) { done(); return; }
    this.rise?.mesh.removeFromParent();
    const text = (number.match(/.{1,18}/g) ?? []).slice(0, 4).join('\n'), m = new THREE.Mesh(this.sheet, letters(this.page(text, this.kit.plate.accent, 6))); m.renderOrder = 9; (m.material as THREE.Material).depthTest = false;
    this.group.add(m); this.rise = { k: 0, mesh: m, to: to.at.clone(), done };
  }
  get feeding() { return !!this.rise; }

  update(dt: number, t: number) {
    const pose = (s: Stone, e: number) => {
      const flip = (1 - e) * Math.PI * 0.55, bob = this.kit.calm ? 0 : Math.sin(t * 0.9 + s.at.x * 0.6 + s.row) * 0.025; s.top.visible = s.low.visible = e > 0.004;
      for (const [g, m] of [[s.top, 1], [s.low, -1]] as const) { g.position.set(s.at.x, m * (s.at.y * (0.2 + 0.8 * e) + bob + 0.02), s.at.z); g.rotation.x = -m * flip; g.scale.set(s.size, s.size * Math.max(0.02, e), s.size); }
    };
    for (const s of this.stones) { if ((s.wait -= dt) > 0) { pose(s, 0); continue; } s.k = Math.min(1, s.k + dt * 1.9); pose(s, 1 - (1 - s.k) ** 3); }
    for (const s of this.going) { s.k = this.kit.calm ? 0 : s.k - dt * 3.4; if (s.k > 0) pose(s, s.k); else { s.top.removeFromParent(); s.low.removeFromParent(); } }
    this.going = this.going.filter((s) => s.k > 0);
    const r = this.rise;
    if (r) {
      r.k += dt / 2.3; const e = Math.min(1, r.k), q = e * e * (3 - 2 * e), shrink = 1 - 0.86 * Math.max(0, (e - 0.55) / 0.45); r.mesh.position.set(r.to.x * q, -3.2 + (r.to.y + 3.2) * q, 0.6 + 1.4 * Math.sin(e * Math.PI)); r.mesh.scale.set(7 * shrink, 1.3 * shrink, 1);
      if (r.k >= 1) { r.mesh.removeFromParent(); this.rise = null; r.done(); }
    }
  }
}
const letters = (map: THREE.Texture) => { const m = new THREE.MeshBasicMaterial({ map }); m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
