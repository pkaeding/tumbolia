/** Trees drawn by their own definitions: a(n) = n - a(a(...a(n-1))), with a inside itself `deep` times. Once for halving, twice for G, three times for H. */
export function nest(deep: number, last: number): number[] {
  const a = [0];
  for (let n = 1; n <= last; n++) { let x = n - 1; for (let k = 0; k < deep; k++) x = a[x]!; a.push(n - x); }
  return a;
}
/** Every value looked up on the way to a(n): n-1, a(n-1), a(a(n-1)) and so on. The new number hangs from n less the last. */
export function lookups(a: readonly number[], deep: number, n: number): number[] { const path = [n - 1]; for (let k = 0; k < deep; k++) path.push(a[path[k]!]!); return path; }
/** The sum written out, as a visitor would work it. */
export function working(a: readonly number[], deep: number, name: string, n: number): string {
  const path = lookups(a, deep, n), steps = [`${name}(${n}) = ${n} - ${`${name}(`.repeat(deep)}${n - 1}${')'.repeat(deep)}`];
  for (let k = 1; k <= deep; k++) { const left = deep - k; steps.push(`${n} - ${`${name}(`.repeat(left)}${path[k]}${')'.repeat(left)}`); }
  steps.push(String(a[n])); return steps.join(' = ');
}
/** The same sum in words, which can be followed with a finger from branch to branch. */
export function inWords(a: readonly number[], deep: number, n: number): string {
  if (n < 2) return 'The counting begins at 1, so 1 has nothing to hang from.';
  const path = lookups(a, deep, n), hang = path.slice(1).map((to, k) => (to === path[k] ? `${to} hangs from itself.` : `${path[k]} hangs from ${to}.`));
  return `Where does ${n} hang? One less is ${n - 1}. ${hang.join(' ')} Take ${path.at(-1)} from ${n} and you get ${a[n]}. So ${n} hangs from ${a[n]}.`;
}
export interface Twig { n: number; parent: number; /** Which child of its parent, and out of how many. */ turn: number; of: number; level: number }
/** The tree above `root`, `levels` high, in the order the numbers come. Every twig but the first hangs from its value. */
export function grow(a: readonly number[], root: number, levels: number): Twig[] {
  const out: Twig[] = [{ n: root, parent: 0, turn: 0, of: 1, level: 0 }], at = new Map([[root, out[0]!]]);
  let top = root; // the largest number that may still have children: values never fall, so past it nothing more can hang here
  for (let n = root + 1; n < a.length && a[n]! <= top; n++) { const p = at.get(a[n]!); if (!p || p.level >= levels) continue; if (p.level + 1 < levels) top = n; const t: Twig = { n, parent: p.n, turn: 0, of: 1, level: p.level + 1 }; out.push(t); at.set(n, t); }
  const kids = new Map<number, Twig[]>(); for (const t of out.slice(1)) { const k = kids.get(t.parent); if (k) k.push(t); else kids.set(t.parent, [t]); }
  for (const k of kids.values()) k.forEach((t, i) => { t.turn = i; t.of = k.length; });
  return out;
}
/** The shape alone, without its numbers, as nested brackets. Two branches with the same shape are copies. */
export function shape(a: readonly number[], n: number, levels: number): string {
  if (levels === 0) return '.';
  const kids: number[] = []; for (let m = n + 1; m < a.length && a[m]! <= n; m++) if (a[m] === n) kids.push(m);
  return `(${kids.map((k) => shape(a, k, levels - 1)).join('')})`;
}
/** The nearest branch at or above twig n that is the whole tree again: n itself if it forks, or the first fork above it. */
export function copyAt(a: readonly number[], n: number): number {
  for (;;) { let m = n; while (a[m]! < n) m++; if (a[m + 1] === n) return n; n = m === n ? m + 1 : m; }
}
/** The smallest number whose tree holds a copy of itself in the first branch or the last: 3 for G. */
export const crown = (deep: number) => (deep === 1 ? 2 : deep + 1);
/** Reads the tree in a glass, left for right, and numbers it afresh. The parent of each number is a new sequence. */
export function mirrored(a: readonly number[], last: number): number[] {
  // Levels of the whole tree, from 1 at the foot. In each, the k-th from the left becomes the k-th from the right.
  const level = [0, 0], ends: [number, number][] = [[1, 1]], out = [0, 1];
  for (let n = 2; n < a.length; n++) { const l = level[a[n]!]! + 1; level.push(l); if (ends[l]) ends[l]![1] = n; else ends[l] = [n, n]; }
  const flip = (n: number) => { const [lo, hi] = ends[level[n]!]!; return lo + hi - n; };
  for (let n = 2; n <= last; n++) out.push(flip(a[flip(n)]!));
  return out;
}

/** Things begun inside other things. The last one in must be the first one out. */
export interface Frame { kind: string; key: number }
export class Stack {
  readonly frames: Frame[] = [];
  /** Every kind that has been open at one time since the stack was last empty, deepest first count. */
  private most: string[] = [];
  /** Each time in, the music goes up a fifth. */
  get key() { return this.frames.length ? this.frames[this.frames.length - 1]!.key : 0; }
  get depth() { return this.frames.length; }
  push(kind: string): Frame { const f = { kind, key: (this.key + 7) % 12 }; this.frames.push(f); if (this.frames.length > this.most.length) this.most = this.frames.map((x) => x.kind); return f; }
  /** Closes the innermost. Says what it was, and, when that was the last, everything that had been open together. */
  pop(): { frame: Frame; home: string[] | null } | null {
    const frame = this.frames.pop(); if (!frame) return null;
    const home = this.frames.length ? null : this.most; if (home) this.most = []; return { frame, home };
  }
}
