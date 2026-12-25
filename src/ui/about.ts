import { PEOPLE, type Picture } from '../content/people';
import { PUNCTUATION, toNumber } from '../core/godel';
import { h } from './dom';
const out = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const plate = (p?: Picture) => p && h('figure', {}, h('img', { src: p.file, alt: p.alt, width: p.width, height: p.height }), h('figcaption', {}, out(p.url, p.credit)));
/** Who this is for, whose ideas they are, and where to read more. */
export function about(close: () => void) {
  const d: HTMLDialogElement = h('dialog', { class: 'about', 'aria-labelledby': 'about-title', onclose: close, onclick: (e) => { if (e.target === d) d.close(); } },
    h('div', { class: 'sheet', tabindex: '0' },
      h('h2', { id: 'about-title' }, 'Three strands'),
      h('p', {}, 'In 1979 Douglas Hofstadter published ', h('cite', {}, 'Gödel, Escher, Bach: an Eternal Golden Braid'), '. It is about how a self can come out of things that have none, and it gets there by way of a logician, an artist and a composer. This site is a love letter to it. The words, pictures, music and code here are new. If anything here made you stop, read the book.'),
      ...PEOPLE.map((p) => h('article', {}, plate(p.picture), p.rules && h('figure', {}, h('div', { class: 'number', role: 'img', 'aria-label': 'One very long number, set as a block of digits' }, p.rules.map(toNumber).join(PUNCTUATION))),
        h('div', {}, h('h3', {}, p.name), h('p', { class: 'years' }, p.years), ...p.did.map((t) => h('p', {}, t)), plate(p.second)))),
      h('h3', {}, 'Keys'),
      h('dl', { class: 'keys' }, ...[['Further in, back out', 'I, O'], ['A little further, a little back', 'Up, Down'], ['Look round', 'Left, Right, or drag'], ['Map', 'M'], ['Sound', 'S'], ['Hide the words', 'H']].flatMap(([a, b]) => [h('dt', {}, a!), h('dd', {}, b!)])),
      h('p', {}, 'What you find and let go is kept in this browser and sent nowhere. ', out('https://github.com/pkaeding/tumbolia', 'The source, and the prompts that made it'), '. Its siblings are ', out('https://pkaeding.github.io/somnium/', 'Somnium'), ', a dream of the night sky, and ', out('https://pkaeding.github.io/ogygia/', 'Ogygia'), ', voyages to the ancient world.'),
      h('button', { type: 'button', onclick: () => d.close() }, 'Close')));
  return d;
}
