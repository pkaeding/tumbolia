/**
 * Rules that change rules. Four rows of lamps: three rules, one above the other, and a board.
 * A row acts on the next by flipping it wherever it is itself lit. So a rule is also a thing that
 * rules act on. The twist: the board, which is at the bottom, acts on the top rule.
 * What no move can touch is this file.
 */
export const LAMPS = 4;
export const ROWS = ['top rule', 'middle rule', 'low rule', 'board'] as const;
export type State = readonly number[];
export const FULL = (1 << LAMPS) - 1;
/** Row `i` acts on the row after it. After the last comes the first. */
export const act = (s: State, i: number): State => s.map((row, k) => (k === (i + 1) % s.length ? row ^ s[i]! : row));
export const won = (s: State) => s[s.length - 1] === FULL;
export const lit = (row: number) => Array.from({ length: LAMPS }, (_, i) => !!((row >> (LAMPS - 1 - i)) & 1));
export const START: State = [0b0001, 0b0111, 0b1110, 0b1101];
/** The fewest moves that light the whole board, with only the allowed moves. Null if there is no way. */
export function shortest(from: State, moves: readonly number[] = [0, 1, 2, 3]): number[] | null {
  const key = (s: State) => s.reduce((a, r) => (a << LAMPS) | r, 0), seen = new Map<number, [number, number] | null>([[key(from), null]]);
  let edge: State[] = [from]; if (won(from)) return [];
  while (edge.length) {
    const next: State[] = [];
    for (const s of edge) for (const m of moves) {
      const t = act(s, m), k = key(t); if (seen.has(k)) continue; seen.set(k, [key(s), m]);
      if (won(t)) { const path: number[] = []; for (let at = seen.get(k); at; at = seen.get(at[0])) path.unshift(at[1]); return path; }
      next.push(t);
    }
    edge = next;
  }
  return null;
}

/**
 * Two puppets, each holding the other's strings. Each is moved only by the other: a pull arrives late, is
 * turned round by the pulley on one side, and is never more than an arm's length. At rest they rest for
 * ever; touched once, they never stop, and neither of them is the one who is doing it.
 */
export interface Pair { readonly left: number; readonly right: number; readonly vl: number; readonly vr: number }
export const REST: Pair = { left: 0, right: 0, vl: 0, vr: 0 };
export function pull(p: Pair, dt: number, eager = 1.6, pace = 2.1): Pair {
  let { left, right, vl, vr } = p; const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) {
    vl += (pace * pace * (Math.tanh(eager * right) - left) - 0.8 * pace * vl) * h; vr += (pace * pace * (Math.tanh(-eager * left) - right) - 0.8 * pace * vr) * h;
    left += vl * h; right += vr * h;
  }
  return { left, right, vl, vr };
}

/**
 * How fast any point of the feedback picture may change, in brightness per second, where 1 is black to white.
 * A flash is a change of a tenth and back, so nothing can flash more than FLASHES times a second.
 */
export const SLEW = 0.55;
export const FLASHES = SLEW / 0.2;
