/** The tree in the MIU garden: which strings have been grown, by whom, and where each one hangs. */
import { AXIOM, countI, moves, type Move, type Rule } from './miu';
export type V = readonly [number, number, number];
export interface Fruit { readonly id: number; readonly text: string; readonly parent: number; readonly rule: Rule | 0; readonly depth: number; readonly p: V; /** The way the branch was heading when it got here. */ readonly heading: V; readonly byHand: boolean }
export interface Bounds { /** The foot of the crown. */ root: V; wide: number; low: number; high: number; /** A line of sight to keep clear. */ eye: V; seed: V; clear: number }

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const len = (a: V) => Math.hypot(...a), unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far p is from the straight line between a and b. */
export function off(p: V, a: V, b: V) {
  const d = add(b, a, -1), t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (len(d) ** 2 || 1)));
  return far(p, add(a, d, t));
}
export const reach = (depth: number) => 1.7 + 3.1 * 0.62 ** depth;

export class Garden {
  readonly fruits = new Map<number, Fruit>();
  readonly byText = new Map<string, number>();
  /** Strings made by the visitor's own hand, and never MU. */
  tries = 0;
  private free: number[];
  constructor(readonly bounds: Bounds, readonly most: number, readonly longest: number) {
    this.free = Array.from({ length: most }, (_, i) => most - 1 - i);
    this.put({ text: AXIOM, parent: -1, rule: 0, depth: 0, p: bounds.root, heading: [0, 1, 0], byHand: false });
  }
  private put(f: Omit<Fruit, 'id'>): Fruit { const id = this.free.pop()!, x = { ...f, id }; this.fruits.set(id, x); this.byText.set(x.text, id); return x; }
  get full() { return !this.free.length; }
  get(id: number) { return this.fruits.get(id)!; }
  children(id: number) { return [...this.fruits.values()].filter((f) => f.parent === id); }
  /** Does one move. Gives the fruit, new or already there, or why not. */
  bear(id: number, m: Move, byHand: boolean): { fruit: Fruit; fresh: boolean } | 'too long' | 'full' {
    const old = this.byText.get(m.result); if (old !== undefined) return { fruit: this.get(old), fresh: false };
    if (m.result.length > this.longest) return 'too long';
    if (this.full) return 'full';
    const from = this.get(id), spot = this.place(from);
    if (byHand) this.tries++;
    return { fruit: this.put({ text: m.result, parent: id, rule: m.rule, depth: from.depth + 1, byHand, ...spot }), fresh: true };
  }
  /** Moves that would add something new. */
  fresh(id: number): Move[] {
    const seen = new Set<string>();
    return moves(this.get(id).text).filter((m) => m.result.length <= this.longest && !this.byText.has(m.result) && !seen.has(m.result) && !!seen.add(m.result));
  }
  /** Takes away a fruit that bears nothing. The axiom stays. */
  cut(id: number): Fruit | null {
    const f = this.fruits.get(id); if (!f || f.parent < 0 || this.children(id).length) return null;
    this.fruits.delete(id); this.byText.delete(f.text); this.free.push(id); return f;
  }
  /** The shortest string that still has something new to bear. */
  ripe(): Fruit | null { let best: Fruit | null = null; for (const f of this.fruits.values()) if ((!best || f.text.length < best.text.length) && this.fresh(f.id).length) best = f; return best; }

  /** The roomiest of many places within reach. The same garden always grows the same way. */
  private place(from: Fruit): { p: V; heading: V } {
    const b = this.bounds, L = reach(from.depth), n = 90, turn = from.id * 1.7 + this.fruits.size * 0.61;
    const all = [...this.fruits.values()], lean = all.reduce((c, f) => [c[0] + f.p[0] / all.length, c[1] + f.p[2] / all.length], [0, 0]) as [number, number];
    let best: V | null = null, top = -Infinity;
    for (let j = 0; j < n * 4; j++) {
      const i = j % n, more = 1 + 0.45 * Math.floor(j / n);
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963 + turn, way: V = [r * Math.cos(a), y, r * Math.sin(a)];
      const p = add(from.p, way, L * more), flat = Math.hypot(p[0], p[2]);
      const out = Math.max(0, flat - b.wide) + Math.max(0, b.low - p[1]) + Math.max(0, p[1] - b.high * (1 - 0.35 * (flat / b.wide) ** 2)), block = Math.max(0, b.clear - off(p, b.eye, b.seed)) + Math.max(0, 1.9 - off(p, b.eye, b.root));
      let room = 3.2; for (const f of this.fruits.values()) { const d = far(f.p, p); if (d < room) room = d; }
      const along = way[0] * from.heading[0] + way[1] * from.heading[1] + way[2] * from.heading[2];
      const score = room * 1.6 - Math.max(0, 1.7 - room) * 8 - more * 0.9 + 0.55 * along + 0.05 * flat - 0.12 * (lean[0] * p[0] + lean[1] * p[2]) - (from.depth < 2 ? 3 * Math.abs(way[1] - 0.45) : 0) - out * 4 - block * 5;
      if (score > top) { top = score; best = p; }
    }
    return { p: best!, heading: unit(add(best!, from.p, -1)) };
  }
}

/** The I's of a string laid out three to a row. The last row is what is left over. */
export function threes(s: string): number[] { const n = countI(s), rows = Array<number>(Math.floor(n / 3)).fill(3); if (n % 3) rows.push(n % 3); return rows; }
/** Breaks a string into lines that sit well in a circle. */
export function lines(s: string): string[] {
  const wide = s.length <= 5 ? s.length : Math.max(4, Math.ceil(Math.sqrt(s.length * 1.7))), out: string[] = [];
  for (let i = 0; i < s.length; i += wide) out.push(s.slice(i, i + wide));
  return out;
}
/** Which rule leads from one line to the next, or null when none does. */
export const ruleFrom = (a: string, b: string): Rule | null => moves(a).find((m) => m.result === b)?.rule ?? null;
/** The string with the part a move works on set apart. */
export function marked(s: string, m: Move): [string, string, string] {
  const n = m.rule === 1 ? 1 : m.rule === 2 ? s.length - 1 : m.rule === 3 ? 3 : 2, at = m.rule === 2 ? 1 : m.at;
  return [s.slice(0, at), s.slice(at, at + n), s.slice(at + n)];
}
