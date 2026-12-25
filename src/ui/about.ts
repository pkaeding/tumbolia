import { PEOPLE } from '../content/people';
import { h } from './dom';
const out = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
/** Who this is for, whose ideas they are, and where to read more. */
export function about(close: () => void) {
  const d: HTMLDialogElement = h('dialog', { class: 'about', 'aria-labelledby': 'about-title', onclose: close, onclick: (e) => { if (e.target === d) d.close(); } },
    h('div', { class: 'sheet', tabindex: '0' },
      h('h2', { id: 'about-title' }, 'Three strands'),
      h('p', {}, 'In 1979 Douglas Hofstadter published ', h('cite', {}, 'Gödel, Escher, Bach: an Eternal Golden Braid'), '. It is about how a self can come out of things that have none, and it gets there by way of a logician, an artist and a composer. This site is a love letter to it. The words, pictures, music and code here are new. If anything here made you stop, read the book.'),
      ...PEOPLE.map((p) => h('article', {}, p.picture && h('figure', {}, h('img', { src: p.picture.file, alt: p.picture.alt, width: p.picture.width, height: p.picture.height, loading: 'lazy' }), h('figcaption', {}, out(p.picture.url, p.picture.credit))),
        h('div', {}, h('h3', {}, p.name), h('p', { class: 'years' }, p.years), ...p.did.map((t) => h('p', {}, t))))),
      h('h3', {}, 'Keys'),
      h('dl', { class: 'keys' }, ...[['Further in, back out', 'I, O'], ['A little further, a little back', 'Up, Down'], ['Look round', 'Left, Right, or drag'], ['Map', 'M'], ['Sound', 'S'], ['Hide the words', 'H']].flatMap(([a, b]) => [h('dt', {}, a!), h('dd', {}, b!)])),
      h('p', {}, 'What you find and let go is kept in this browser and sent nowhere. ', out('https://github.com/pkaeding/tumbolia', 'The source, and the prompts that made it'), '. Its siblings are ', out('https://pkaeding.github.io/somnium/', 'Somnium'), ', a dream of the night sky, and ', out('https://pkaeding.github.io/ogygia/', 'Ogygia'), ', voyages to the ancient world.'),
      h('button', { type: 'button', onclick: () => d.close() }, 'Close')));
  return d;
}
