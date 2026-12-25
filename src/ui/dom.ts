type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;
/** Makes an element. `on…` keys are listeners, `true` is a bare attribute, `false` leaves it out. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v !== undefined) el.setAttribute(k, String(v));
  }
  for (const c of kids) if (c || c === '') el.append(c);
  return el;
}
/** A button. `id` becomes data-toy, which tests use to find it. */
export const button = (id: string, label: string, onclick: () => void, attrs: Attrs = {}) => h('button', { type: 'button', 'data-toy': id, onclick, ...attrs }, label);
/** A labelled slider with its value written out. */
export function slider(id: string, label: string, o: { min: number; max: number; step?: number; value: number; show?: (v: number) => string }, change: (v: number) => void) {
  const show = o.show ?? String, out = h('output', {}, show(o.value));
  const input = h('input', { type: 'range', 'data-toy': id, min: o.min, max: o.max, step: o.step ?? 1, value: o.value, 'aria-valuetext': show(o.value),
    oninput: () => { const v = Number(input.value); out.textContent = show(v); input.setAttribute('aria-valuetext', show(v)); change(v); } });
  return h('label', { class: 'slider' }, h('span', {}, label), out, input);
}
/** One choice from a few. */
export function choice<T extends string>(id: string, label: string, options: readonly (readonly [T, string])[], value: T, change: (v: T) => void) {
  return h('fieldset', { class: 'choice', 'data-toy': id }, h('legend', {}, label), ...options.map(([v, text]) => {
    const input = h('input', { type: 'radio', name: id, value: v, onchange: () => change(v) }); input.checked = v === value;
    return h('label', {}, input, h('span', {}, text));
  }));
}
const opened = new Set<string>();
/** Controls for whoever wants more, folded away until asked for. Stays as it was left. */
export function more(id: string, label: string, ...kids: Child[]) {
  const d: HTMLDetailsElement = h('details', { class: 'more', 'data-more': id, open: opened.has(id), ontoggle: () => { if (d.open) opened.add(id); else opened.delete(id); } },
    h('summary', { onclick: () => requestAnimationFrame(() => d.open && d.scrollIntoView({ block: 'nearest' })) }, label), ...kids);
  return d;
}
/** A line of text that is also read aloud when it changes. */
export function readout(id: string, text = '') { const el = h('p', { class: 'readout', 'data-toy': id, role: 'status' }, text); return { el, set: (t: string) => { if (el.textContent !== t) el.textContent = t; } }; }
/** A formal string, in type. */
export const type = (s: string) => h('code', {}, s);
