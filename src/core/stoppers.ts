/**
 * The smallest computers there are: a head on an endless tape of noughts and ones, with a few
 * rules. For each state and mark: what to write, which way to step, which state is next, or stop.
 * Every table has a number, so every whole number below `kinds(states)` is a machine.
 */
export interface Rule { write: 0 | 1; right: boolean; next: number }
/** next = -1 means stop. Rules come in pairs, for reading 0 and for reading 1. */
export const kinds = (states: number) => (4 * (states + 1)) ** (2 * states);
export function machine(number: number, states: number): Rule[] {
  const base = 4 * (states + 1), rules: Rule[] = [];
  for (let k = 0; k < 2 * states; k++) { const r = number % base; number = Math.floor(number / base); rules.push({ write: (r & 1) as 0 | 1, right: (r & 2) !== 0, next: (r >> 2) - 1 }); }
  return rules;
}
/** Reads the usual shorthand, such as "1RB1LB_1LA1RZ", where Z stops. */
export const parse = (text: string): Rule[] => [...text.replace(/_/g, '').matchAll(/([01])([LR])([A-Z])/g)].map(([, w, d, n]) => ({ write: Number(w) as 0 | 1, right: d === 'R', next: n === 'Z' || n === 'H' ? -1 : n!.charCodeAt(0) - 65 }));

export class Runner {
  steps = 0; stopped = false;
  private tape = new Uint8Array(64); private at = 32; private state = 0; private start = 32;
  constructor(private rules: readonly Rule[]) {}
  /** Up to this many steps more. Says whether it has now stopped. */
  run(most: number): boolean {
    for (let k = 0; k < most && !this.stopped; k++) {
      const r = this.rules[this.state * 2 + this.tape[this.at]!]!;
      this.tape[this.at] = r.write; this.at += r.right ? 1 : -1; this.steps++;
      if (r.next < 0) this.stopped = true; else this.state = r.next;
      if (this.at < 0 || this.at >= this.tape.length) { const wide = new Uint8Array(this.tape.length * 3), by = this.tape.length; wide.set(this.tape, by); this.at += by; this.start += by; this.tape = wide; }
    }
    return this.stopped;
  }
  /** Where the head is, counted from where it began. */
  get place() { return this.at - this.start; }
  /** The mark at a place, counted the same way. */
  mark(place: number): 0 | 1 { return (this.tape[this.start + place] ?? 0) as 0 | 1; }
  /** What it will do next. */
  get next(): Rule { return this.rules[this.state * 2 + this.tape[this.at]!]!; }
  get ones() { return this.tape.reduce((s, x) => s + x, 0); }
}
/** A spread of machine numbers, the same every time. */
export function sample(k: number, states: number): number {
  let x = (k + 1) * 2654435761 % 4294967296, y = 0; const n = kinds(states);
  for (let i = 0; i < 4; i++) { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 1013904223) >>> 0; y = (y * 65536 + (x >>> 16)) % n; }
  return y;
}
