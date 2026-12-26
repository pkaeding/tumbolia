import type { Sound } from '../audio/sound';
import { CHAMBERS } from '../content/order';
import { TUMBOLIA } from '../content/tumbolia';
import type { Chamber } from '../content/types';
import { HOME, split, towards } from '../engine/journey';
import type { Theatre } from '../engine/theatre';
import { about } from './about';
import { h } from './dom';
import { read, write, secrets } from './lost';
import { map } from './map';
import { link, parse } from './route';

type Tab = 'play' | 'why' | 'dig' | 'talk';
const TABS: [Tab, string][] = [['play', 'Play'], ['why', 'Why'], ['dig', 'Dig'], ['talk', 'Listen in']];
/** Lines of a listing that follow one another are shown as one. */
const text = (lines: string[]) => lines.reduce<string[]>((out, l) => { if (l.startsWith('> ') && out.at(-1)?.startsWith('> ')) out[out.length - 1] += `\n${l.slice(2)}`; else out.push(l); return out; }, []).map((l) => (l.startsWith('> ') ? h('pre', {}, l.slice(2)) : l.startsWith('# ') ? h('h2', {}, l.slice(2)) : h('p', {}, l)));

/** Everything on the page that is not the picture. */
export class App {
  private theatre!: Theatre;
  private here = 0;
  private tab: Tab | null = null;
  private title = h('h1', {});
  private count = h('p', { class: 'count' });
  private wonder = h('p', { class: 'wonder' });
  private tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Layers' });
  private panel = h('section', { class: 'panel', hidden: true, tabindex: '0', 'aria-label': 'What you opened' });
  private aloud = h('div', { class: 'aloud', 'aria-live': 'polite' });
  private message = h('p', {});
  private offer = h('button', { type: 'button', class: 'offer', hidden: true, onclick: () => { this.unsay(); this.theatre.slip(true); } }, 'Follow them');
  private toast = h('div', { class: 'toast', hidden: true }, h('div', {}, this.message, this.offer), h('button', { type: 'button', 'aria-label': 'Close this message', onclick: () => this.unsay() }, '×'));
  private soundButton = h('button', { type: 'button', onclick: () => this.sounds(!this.sound.on) });
  private card = h('section', { class: 'card', 'aria-label': 'About this chamber' }, this.count, this.title, this.wonder, this.tabs, this.panel);
  private bar = h('nav', { class: 'bar', 'aria-label': 'Travel' },
    h('button', { type: 'button', class: 'in', onclick: () => this.theatre.inward() }, 'Further in'),
    h('button', { type: 'button', class: 'out', onclick: () => (this.theatre.away ? this.theatre.slip(false) : this.theatre.outward()) }, 'Back out'),
    h('button', { type: 'button', class: 'mapper', onclick: () => this.map() }, 'Map'), this.soundButton,
    h('button', { type: 'button', class: 'who', 'aria-label': 'About this place', onclick: () => { const d = about(() => d.remove()); this.root.append(d); d.showModal(); } }, '?'));
  private said = 0;

  constructor(private root: HTMLElement, private canvas: HTMLCanvasElement, private sound: Sound) {
    root.append(this.card, this.bar, this.toast, this.aloud);
    this.sounds(true, false);
    for (const [id, name] of TABS) this.tabs.append(h('button', { type: 'button', 'data-tab': id, 'aria-expanded': 'false', onclick: () => this.open(this.tab === id ? null : id) }, name));
  }
  start(theatre: Theatre, welcome: boolean) {
    this.theatre = theatre;
    theatre.onReady = () => { if (this.tab === 'play') this.fill(); };
    this.pointers(); this.keys(); this.stillness();
    addEventListener('hashchange', () => { const id = parse(location.hash); if (id && (this.theatre.away || id !== CHAMBERS[this.here]!.id)) this.to(CHAMBERS.findIndex((c) => c.id === id)); });
    if (welcome) this.welcome();
  }
  private welcome() {
    document.body.classList.add('hushed'); this.theatre.aside(innerWidth > 820 ? 0.2 : 0, innerWidth > 820 ? 0 : 0.2);
    const go = (on: boolean) => { this.sounds(on); if (on) this.sound.wake(); gate.close(); };
    const gate = h('dialog', { class: 'gate', 'aria-labelledby': 'gate-title', onclose: () => { document.body.classList.remove('hushed'); gate.remove(); this.open(null); this.canvas.focus({ preventScroll: true }); } },
      h('h2', { id: 'gate-title' }, 'Tumbolia'),
      h('p', {}, 'Where do hiccups go when they stop? Where is a flame once you blow it out?'),
      h('p', {}, 'Scroll or pinch to go further in. Drag to look around. Touch whatever looks as if it wants to be touched.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', autofocus: true, onclick: () => go(true) }, 'Go in'), h('button', { type: 'button', onclick: () => go(false) }, 'Go in without sound')));
    this.root.append(gate); gate.showModal();
  }
  private sounds(on: boolean, wake = true) {
    this.sound.on = on; if (on && wake) this.sound.wake();
    this.soundButton.textContent = on ? 'Sound on' : 'Sound off'; this.soundButton.setAttribute('aria-pressed', String(on));
  }

  /** Dress the page for a chamber. */
  private dress(c: Chamber) {
    this.chamber = c; const s = document.documentElement.style;
    s.setProperty('--paper', c.plate.paper); s.setProperty('--ink', c.plate.ink); s.setProperty('--accent', c.plate.accent);
    document.documentElement.classList.toggle('dark', c.plate.dark);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.plate.paper);
    document.title = `${c.name} · Tumbolia`;
    if (location.hash !== link(c.id)) history.replaceState(null, '', link(c.id));
    this.count.textContent = c.strands.map((x) => ({ G: 'Gödel', E: 'Escher', B: 'Bach' })[x]).join(' · ');
    this.title.textContent = c.name; this.wonder.textContent = c.wonder;
    this.canvas.setAttribute('aria-label', `${c.name}. ${c.seen}`);
    this.card.classList.remove('fresh'); void this.card.offsetWidth; this.card.classList.add('fresh');
    // What was said in the last chamber stays there, unless it was a parting word.
    if (performance.now() - this.said > 1500) this.unsay();
    this.open(null); this.aloud.textContent = `${c.name}. ${c.wonder}`;
  }
  private chamber: Chamber = CHAMBERS[0]!;
  drift(into: boolean) {
    document.body.classList.toggle('drifting', into);
    if (into) { write((k) => { k.tumbolia = true; }); this.dress(TUMBOLIA); }
  }
  /** The world cannot be drawn. Load the page afresh, which keeps the place and the notes, but not over and over. */
  stuck() {
    const KEY = 'tumbolia-afresh', last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last > 60_000) { sessionStorage.setItem(KEY, String(Date.now())); location.reload(); }
    else this.say('This place could not be drawn. Check your connection, and then load the page again.', 20_000, true);
  }
  /** Doing nothing, after enough has been let go, shows the way to Tumbolia. It is only ever an offer: nobody is moved who did not ask to be. */
  private stillness() {
    const LEAST = 3, AFTER = Number(new URLSearchParams(location.search).get('still') ?? 40) * 1000;
    let since = performance.now(); const stir = () => { since = performance.now(); };
    for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const) addEventListener(e, stir, { passive: true });
    const watch = setInterval(() => {
      // Somebody with a panel or a message open is reading. Leave them be.
      if (document.hidden || this.theatre.away || this.tab || !this.toast.hidden || document.querySelector('dialog[open]')) stir();
      if (performance.now() - since < AFTER || read().lost.length < LEAST) return;
      clearInterval(watch); this.say('It is quiet. The things you let go of have drifted off somewhere.');
      this.offer.hidden = false;
    }, 1000);
  }

  arrive(i: number) {
    this.here = i; if (this.theatre?.away) return;
    const c = CHAMBERS[i]!, k = write((x) => { if (!x.been.includes(c.id)) x.been.push(c.id); });
    this.dress(c);
    // A lap is only a lap if every chamber was passed: `depth` has moved by a whole turn since we began.
    const { lap } = split(this.theatre.depth - this.began, CHAMBERS.length);
    if (Math.abs(lap) > this.lapsShown && k.been.length === CHAMBERS.length && lap !== 0) {
      this.lapsShown = Math.abs(lap); write((x) => { x.laps++; });
      this.say(lap > 0 ? 'You have been here before. You only ever went inward.' : 'You have been here before. You only ever went outward.', 9000, true);
    }
  }
  /** Set by main, before the first frame. */
  began = HOME;
  private lapsShown = 0;

  open(tab: Tab | null) {
    if ((this.tab === 'play') !== (tab === 'play')) this.theatre?.here?.playing?.(tab === 'play');
    this.tab = tab;
    for (const b of this.tabs.children) b.setAttribute('aria-expanded', String((b as HTMLElement).dataset.tab === tab));
    this.panel.hidden = tab === null;
    this.card.classList.toggle('open', tab !== null);
    const wide = innerWidth > 820;
    this.theatre?.aside(tab && wide ? 0.14 : wide ? 0.06 : 0, tab && !wide ? 0.2 : wide ? 0 : 0.07);
    if (tab) this.fill();
  }
  private fill() {
    const c = this.chamber; this.panel.replaceChildren(...this.words(c)); this.panel.scrollTop = 0;
  }
  private words(c: Chamber): Node[] {
    switch (this.tab) {
      case 'play': return [c.play.length > 1 ? h('ol', { class: 'steps' }, ...c.play.map((s) => h('li', {}, s))) : h('p', {}, c.play[0]!), this.theatre.here?.controls?.() ?? '', c.hint ? this.hidden(c, c.hint) : ''].map((x) => (typeof x === 'string' ? document.createTextNode(x) : x));
      case 'why': return [...(c.idea ? [h('p', { class: 'idea' }, c.idea)] : []), ...text(c.why), h('p', { class: 'ask' }, c.ask)];
      case 'dig': return [h('p', { class: 'deep' }, 'This is the deep end, for when you want more. Nothing else here depends on it.'), ...text(c.dig), h('h2', {}, 'Where to go next'), h('ul', {}, ...c.sources.map((s) => h('li', {}, s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : s.title)))];
      case 'talk': return [h('h2', {}, c.dialogue.title), h('dl', {}, ...c.dialogue.lines.flatMap((l) => [h('dt', {}, l.who), h('dd', {}, l.says)])),
        h('details', {}, h('summary', {}, 'What was that dialogue doing?'), h('p', {}, c.dialogue.trick))];
      default: return [];
    }
  }
  /** What is still hidden here, for whoever wants a nudge. */
  private hidden(c: Chamber, hint: string) {
    return read().found.includes(c.id) ? h('p', { class: 'hidden-here' }, '✦ You found what was hidden here.') : h('details', { class: 'hidden-here', ontoggle: (e) => (e.currentTarget as HTMLElement).scrollIntoView({ block: 'nearest' }) }, h('summary', {}, 'Something is hidden here. A hint?'), h('p', {}, hint));
  }
  private hush = 0;
  /** `keep` holds the floor: nothing said in the meantime replaces it. */
  /** Say something over the picture. It stays until it is closed, or something else is said, or the visitor goes elsewhere: people read, and think, at their own pace. With `keep`, nothing lesser may replace it for `ms`. */
  say(what: string, ms = 5000, keep = false) {
    if (!keep && performance.now() < this.hush) { this.aloud.textContent = what; return; }
    if (keep) this.hush = performance.now() + ms;
    this.message.textContent = what; this.offer.hidden = true; this.toast.classList.toggle('long', what.length > 80); this.toast.hidden = false; this.aloud.textContent = what; this.said = performance.now();
  }
  unsay() { this.toast.hidden = true; this.hush = 0; }
  secret(what: string, id: string) {
    if (read().found.includes(id)) return;
    const k = write((x) => { x.found.push(id); }), last = id !== 'tumbolia' && secrets(k) === CHAMBERS.length;
    this.say(last ? `${what} And that was the last of the eleven. Look at the map: something has been left for you.` : what, last ? 14000 : 9000, true);
    this.panel.querySelector('.hidden-here')?.replaceWith(this.hidden(this.chamber, ''));
  }
  letGo(what: string) { write((k) => { k.lost.push({ what, from: this.chamber.id }); }); }
  to(i: number) { this.theatre.go(towards(this.theatre.depth, i, CHAMBERS.length)); }
  private map() { const d = map(this.theatre.away ? -1 : this.here, read(), (i) => (i < 0 ? this.theatre.slip(true) : this.to(i)), () => d.remove()); this.root.append(d); d.showModal(); }

  private pointers() {
    const c = this.canvas, down = new Map<number, { x: number; y: number }>(); let moved = 0, spread = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = down.size > 1 ? 99 : 0; spread = 0; this.theatre.hold(true); });
    c.addEventListener('pointermove', (e) => {
      const p = down.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') c.style.cursor = this.theatre.hoverAt(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (down.size === 2) {
        const [a, b] = [...down.values()] as [typeof p, typeof p], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (spread) this.theatre.scroll(Math.log(d / spread) * 0.55); spread = d;
      } else { moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) this.theatre.drag(dx, dy); }
    });
    const up = (e: PointerEvent) => { if (!down.delete(e.pointerId)) return; if (!down.size) { this.theatre.hold(false); if (moved <= 6 && e.type === 'pointerup') { this.theatre.hold(true); this.theatre.hold(false); this.theatre.tapAt(e.clientX, e.clientY); } } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.theatre.scroll(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0011); }, { passive: false });
    c.addEventListener('dblclick', () => this.theatre.settle());
  }
  private keys() {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const el = e.target as HTMLElement; if (el.closest('input, textarea, select, [contenteditable]')) return;
      const act: Record<string, () => void> = {
        i: () => this.theatre.inward(), PageDown: () => this.theatre.inward(), o: () => (this.theatre.away ? this.theatre.slip(false) : this.theatre.outward()), PageUp: () => (this.theatre.away ? this.theatre.slip(false) : this.theatre.outward()),
        m: () => this.map(), h: () => document.body.classList.toggle('bare'), s: () => this.sounds(!this.sound.on), Escape: () => { this.unsay(); this.open(null); this.theatre.look(null); this.theatre.settle(); },
      };
      if (el === this.canvas || el === document.body) Object.assign(act, {
        ArrowUp: () => this.theatre.scroll(0.08), ArrowDown: () => this.theatre.scroll(-0.08), ArrowLeft: () => this.theatre.drag(24, 0), ArrowRight: () => this.theatre.drag(-24, 0),
      });
      const f = act[e.key]; if (f) { f(); e.preventDefault(); }
    });
  }
}
