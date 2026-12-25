import { CHAMBERS } from '../content/order';
import { TUMBOLIA } from '../content/tumbolia';
import { h } from './dom';
import type { Kept } from './lost';

/** The whole loop, as a ring that you can walk. */
export function map(here: number, { been, found, tumbolia }: Kept, go: (i: number) => void, close: () => void) {
  const n = CHAMBERS.length;
  const dialog = h('dialog', { class: 'map', 'aria-labelledby': 'map-title', onclose: close, onclick: (e) => { if (e.target === dialog) dialog.close(); } },
    h('h2', { id: 'map-title' }, 'The way round'),
    h('p', {}, 'Each chamber is inside the one before it.'),
    h('ol', { class: 'ring' }, ...CHAMBERS.map((c, i) => {
      const a = (i / n) * 2 * Math.PI, li = h('li', {}, h('button', {
        type: 'button', 'aria-current': i === here ? 'location' : undefined, class: been.includes(c.id) ? 'been' : '',
        onclick: () => { dialog.close(); go(i); },
      }, h('i', {}), h('span', {}, c.name, found.includes(c.id) && h('b', { title: 'You found its secret' }, ' ✦', h('span', { class: 'aloud' }, 'secret found')))));
      li.style.cssText = `--x:${Math.sin(a).toFixed(4)};--y:${(-Math.cos(a)).toFixed(4)};--paper:${c.plate.paper};--ink:${c.plate.ink};--accent:${c.plate.accent}`;
      return li;
    })),
    tumbolia && h('button', { type: 'button', class: 'nowhere', onclick: () => { dialog.close(); go(-1); } }, TUMBOLIA.name),
    h('button', { type: 'button', class: 'close', onclick: () => dialog.close() }, 'Close'));
  return dialog;
}
