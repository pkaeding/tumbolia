import type { Plate } from '../../content/types';
import * as T from '../../core/tiling';

const NS = 'http://www.w3.org/2000/svg', NAMES: Record<T.Side, string> = { low: 'Feet', right: 'Front', high: 'Back and ears', left: 'Tail' };
const svg = (tag: string, attrs: Record<string, string | number>) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); return e; };

/** The middle creature and its neighbours, with beads to pull by finger, mouse or arrow keys. */
export function editor(plate: Plate, design: () => T.Design, how: () => T.Symmetry, move: (side: T.Side, k: number, p: T.P2) => void) {
  const el = svg('svg', { viewBox: '-0.62 -1.52 2.24 2.04', class: 'editor', 'data-toy': 'editor', role: 'group', 'aria-label': 'The shape of the gold creature. Each bead can be moved with the arrow keys.' }) as SVGSVGElement;
  el.style.cssText = `display:block;width:100%;max-height:15rem;margin:0 0 .7rem;background:${plate.paper};touch-action:none;`;
  const tiles = svg('g', { transform: 'scale(1,-1)' }), beads = svg('g', { transform: 'scale(1,-1)' }); el.append(tiles, beads);
  const paths: { i: number; j: number; path: Element }[] = [];
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { const path = svg('path', { fill: T.isFigure(i, j) ? plate.accent : plate.second, stroke: plate.paper, 'stroke-width': 0.018, opacity: i === 0 && j === 0 ? 1 : 0.62 }); tiles.append(path); paths.push({ i, j, path }); }
  let circles: { side: T.Side; k: number; c: Element }[] = [], held: { side: T.Side; k: number } | null = null, shape = '';
  const point = (e: PointerEvent): T.P2 => { const m = el.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, -p.y]; };
  function draw() {
    const d = design(), now = T.SIDES.map((s) => d[s].length).join();
    for (const { i, j, path } of paths) path.setAttribute('d', `M${T.tile(d, how(), i, j).map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join('L')}Z`);
    if (now !== shape) {
      shape = now; circles = T.SIDES.flatMap((side) => d[side].map((_, k) => {
        const c = svg('circle', { r: 0.034, fill: plate.ink, stroke: plate.paper, 'stroke-width': 0.012, tabindex: 0, role: 'button', 'aria-label': `${NAMES[side]}, bead ${k + 1}`, 'data-toy': `bead-${side}-${k}` });
        (c as SVGElement).style.cursor = 'grab';
        c.addEventListener('pointerdown', (e) => { held = { side, k }; el.setPointerCapture((e as PointerEvent).pointerId); e.preventDefault(); });
        c.addEventListener('keydown', (e) => {
          const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[(e as KeyboardEvent).key]; if (!by) return;
          const p = design()[side][k]!; move(side, k, [p[0] + by[0] * 0.04, p[1] + by[1] * 0.04]); e.preventDefault(); e.stopPropagation();
        });
        return { side, k, c };
      }));
      beads.replaceChildren(...circles.map((x) => x.c));
    }
    for (const { side, k, c } of circles) { const p = d[side][k]!; c.setAttribute('cx', p[0].toFixed(3)); c.setAttribute('cy', p[1].toFixed(3)); }
  }
  el.addEventListener('pointermove', (e) => { if (held) move(held.side, held.k, point(e)); });
  for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, () => { held = null; });
  draw(); return { el, draw };
}
