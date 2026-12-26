import '@fontsource/gloock/400.css';
import '@fontsource/spectral/400.css';
import '@fontsource/spectral/400-italic.css';
import '@fontsource/spectral/600.css';
import '@fontsource/courier-prime/400.css';
import './ui/style.css';
import { Sound } from './audio/sound';
import { CHAMBERS } from './content/order';
import { HOME, split } from './engine/journey';
import type { Quality } from './engine/kit';
import { Theatre } from './engine/theatre';
import { App } from './ui/app';
import { parse } from './ui/route';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!, root = document.querySelector<HTMLElement>('#ui')!;
const query = new URLSearchParams(location.search), q = query.get('q');
const sound = new Sound(), app = new App(root, canvas, sound);
const first = Math.max(0, CHAMBERS.findIndex((c) => c.id === parse(location.hash)));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  const theatre = new Theatre(canvas, {
    sound, calm, say: (t) => app.say(t), letGo: (w) => app.letGo(w), secret: (t, id) => app.secret(t, id), arrive: (i) => app.arrive(i), drift: (x) => app.drift(x), stuck: () => app.stuck(),
  }, q === 'low' || q === 'medium' || q === 'high' ? (q as Quality['name']) : null, first + HOME);
  app.began = first + HOME;
  app.start(theatre, !query.has('in'));
  addEventListener('pointerdown', () => { if (sound.on && navigator.userActivation?.hasBeenActive) sound.wake(); });
  setTimeout(() => void theatre.stock(), 6000);
  let last = performance.now();
  const loop = (t: number) => { requestAnimationFrame(loop); const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; theatre.frame(dt); };
  requestAnimationFrame(loop);
  // For tests and the screenshot script.
  Object.assign(window, { tumbolia: { theatre, sound, app, where: () => ({ ...split(theatre.depth, CHAMBERS.length), id: CHAMBERS[split(theatre.depth, CHAMBERS.length).chamber]!.id, depth: theatre.depth }) } });
} catch (e) {
  console.error(e);
  root.replaceChildren(Object.assign(document.createElement('p'), { className: 'sorry', textContent: 'Tumbolia needs WebGL 2 to draw itself, and this browser would not give it any. Another browser may.' }));
}
