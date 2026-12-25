import { CHAMBERS } from '../content/order';
import { TUMBOLIA } from '../content/tumbolia';
import { h } from './dom';
import { secrets, type Kept } from './lost';

/** The whole loop, as a ring that you can walk. */
export function map(here: number, kept: Kept, go: (i: number) => void, close: () => void) {
  const n = CHAMBERS.length, { been, found, tumbolia } = kept, stars = secrets(kept), all = stars >= n;
  const dialog = h('dialog', { class: 'map', 'aria-labelledby': 'map-title', onclose: close, onclick: (e) => { if (e.target === dialog) dialog.close(); } },
    h('h2', { id: 'map-title' }, 'The way round'),
    h('p', {}, all ? 'You found every secret. This was left for you:' : stars ? `Each chamber is inside the one before it. ✦ Secrets found: ${stars} of ${n}.` : 'Each chamber is inside the one before it, and each keeps a secret.'),
    h('ol', { class: 'ring' }, ...CHAMBERS.map((c, i) => {
      const a = (i / n) * 2 * Math.PI, li = h('li', {}, h('button', {
        type: 'button', 'aria-current': i === here ? 'location' : undefined, class: been.includes(c.id) ? 'been' : '',
        onclick: () => { dialog.close(); go(i); },
      }, h('i', {}, found.includes(c.id) && h('b', { title: 'You found its secret' }, '✦')), h('span', {}, c.name, found.includes(c.id) && h('span', { class: 'aloud' }, ', secret found'))));
      // On a tall screen the ring is a loop with straight sides: one at the top, then down the right and up the left.
      const half = (n - 1) / 2, down = i <= half ? i - 1 : n - 1 - i, tall = i ? [(i <= half ? 1 : -1) * (down >= half - 1 ? 0.55 : 1), -0.7 + (1.7 * down) / (half - 1)] : [0, -1];
      li.style.cssText = `--tx:${tall[0]!.toFixed(4)};--ty:${tall[1]!.toFixed(4)};--x:${Math.sin(a).toFixed(4)};--y:${(-Math.cos(a)).toFixed(4)};--paper:${c.plate.paper};--ink:${c.plate.ink};--accent:${c.plate.accent}`;
      return li;
    })),
    (tumbolia || all) && h('button', { type: 'button', class: 'nowhere', onclick: () => { dialog.close(); go(-1); } }, TUMBOLIA.name),
    h('button', { type: 'button', class: 'close', onclick: () => dialog.close() }, 'Close'));
  return dialog;
}
