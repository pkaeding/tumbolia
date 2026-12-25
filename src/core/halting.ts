import { parse, trace, type Program, type Value } from './bloop';
import { wondrous } from './sequences';

/** A wondrous number's whole way down to 1. */
export interface Flight { readonly start: number; readonly path: readonly number[]; readonly steps: number; readonly peak: number; readonly arrived: boolean }
export function flight(start: number): Flight {
  const { path, arrived } = wondrous(BigInt(start)), p = path.map(Number);
  return { start, path: p, steps: p.length - 1, peak: p.reduce((a, b) => Math.max(a, b)), arrived };
}

/** Where a number hangs. Growing out from 1, a branch turns one way for an even number and the other for an odd one, and lies as deep as the number's logarithm. */
export interface Spot { readonly x: number; readonly y: number; readonly z: number; readonly heading: number; readonly depth: number }
export interface Growth { readonly rise: number; readonly stride: number; readonly fade: number; readonly even: number; readonly odd: number; readonly heading: number }
const ROOT = (g: Growth): Spot => ({ x: 0, y: 0, z: 0, heading: g.heading, depth: 0 });
/** The spot of `n`, given the spot of the number it goes to. */
export function sprout(n: number, from: Spot, g: Growth): Spot {
  const heading = from.heading + (n % 2 ? -g.odd : g.even), d = g.stride * g.fade ** from.depth;
  return { x: from.x + Math.sin(heading) * d, y: from.y + Math.cos(heading) * d, z: Math.log2(n) * g.rise, heading, depth: from.depth + 1 };
}
/** Spots along a flight, from its start down to 1. Two flights that meet share every spot from there on. */
export function spots(path: readonly number[], g: Growth): Spot[] {
  const out: Spot[] = [ROOT(g)];
  for (let i = path.length - 2; i >= 0; i--) out.push(sprout(path[i]!, out[out.length - 1]!, g));
  return out.reverse();
}
/** Every flight from 1 to `last`, laid over one another. `flow` counts the flights that pass through. */
export interface Twig { readonly n: number; readonly next: number; flow: number; readonly from: Spot; readonly to: Spot }
export function coral(last: number, g: Growth): Map<number, Twig> {
  const twigs = new Map<number, Twig>();
  for (let s = 2; s <= last; s++) {
    const { path } = flight(s), at = spots(path, g);
    for (let i = 0; i < path.length - 1; i++) {
      const old = twigs.get(path[i]!);
      if (old) old.flow++; else twigs.set(path[i]!, { n: path[i]!, next: path[i + 1]!, flow: 1, from: at[i]!, to: at[i + 1]! });
    }
  }
  return twigs;
}

// --- programs for the machine --------------------------------------------------------------
const MINUS = `DEFINE PROCEDURE "MINUS" [M, N]:
BLOCK 0: BEGIN
  IF M < N, THEN: QUIT BLOCK 0;
  LOOP AT MOST M + 1 TIMES:
  BLOCK 1: BEGIN
    IF OUTPUT + N = M, THEN: ABORT LOOP 1;
    OUTPUT <= OUTPUT + 1;
  BLOCK 1: END;
BLOCK 0: END.`;
const PRIME = `DEFINE PROCEDURE "DIVIDES?" [D, N]:
BLOCK 0: BEGIN
  LOOP AT MOST N TIMES:
  BLOCK 1: BEGIN
    CELL(0) <= CELL(0) + D;
    IF CELL(0) = N, THEN: OUTPUT <= YES;
    IF NOT CELL(0) < N, THEN: ABORT LOOP 1;
  BLOCK 1: END;
BLOCK 0: END.

DEFINE PROCEDURE "PRIME?" [N]:
BLOCK 0: BEGIN
  IF N < 2, THEN: QUIT BLOCK 0;
  CELL(0) <= 2;
  LOOP AT MOST N TIMES:
  BLOCK 1: BEGIN
    IF CELL(0) = N, THEN: ABORT LOOP 1;
    IF DIVIDES?[CELL(0), N], THEN: QUIT BLOCK 0;
    CELL(0) <= CELL(0) + 1;
  BLOCK 1: END;
  OUTPUT <= YES;
BLOCK 0: END.`;
const WONDROUS = `DEFINE PROCEDURE "WONDROUS?" [N]:
BLOCK 0: BEGIN
  CELL(0) <= N;
  MU-LOOP:
  BLOCK 1: BEGIN
    IF CELL(0) = 1, THEN: ABORT LOOP 1;
    CELL(1) <= 0;
    LOOP AT MOST CELL(0) TIMES:
    BLOCK 2: BEGIN
      IF 2 * CELL(1) = CELL(0)
        OR 2 * CELL(1) + 1 = CELL(0),
        THEN: ABORT LOOP 2;
      CELL(1) <= CELL(1) + 1;
    BLOCK 2: END;
    IF NOT 2 * CELL(1) = CELL(0), THEN:
    BLOCK 3: BEGIN
      CELL(0) <= 3 * CELL(0) + 1;
      QUIT BLOCK 1;
    BLOCK 3: END;
    CELL(0) <= CELL(1);
  BLOCK 1: END;
  OUTPUT <= YES;
BLOCK 0: END.`;
const GOLDBACH = `${PRIME}

DEFINE PROCEDURE "PAIR?" [E]:
BLOCK 0: BEGIN
  LOOP AT MOST E TIMES:
  BLOCK 1: BEGIN
    CELL(0) <= CELL(0) + 1;
    IF NOT PRIME?[CELL(0)], THEN: QUIT BLOCK 1;
    CELL(1) <= 0;
    LOOP AT MOST E TIMES:
    BLOCK 2: BEGIN
      CELL(1) <= CELL(1) + 1;
      IF CELL(0) + CELL(1) = E, THEN: ABORT LOOP 2;
    BLOCK 2: END;
    IF CELL(0) + CELL(1) = E AND PRIME?[CELL(1)], THEN:
    BLOCK 3: BEGIN
      OUTPUT <= YES;
      QUIT BLOCK 0;
    BLOCK 3: END;
  BLOCK 1: END;
BLOCK 0: END.

DEFINE PROCEDURE "LONELY-EVEN" [N]:
BLOCK 0: BEGIN
  OUTPUT <= 2 * N;
  MU-LOOP:
  BLOCK 1: BEGIN
    IF NOT PAIR?[OUTPUT], THEN: ABORT LOOP 1;
    OUTPUT <= OUTPUT + 2;
  BLOCK 1: END;
BLOCK 0: END.`;
const ROUND = `DEFINE PROCEDURE "ROUND" [N]:
BLOCK 0: BEGIN
  MU-LOOP:
  BLOCK 1: BEGIN
    CELL(0) <= N;
  BLOCK 1: END;
BLOCK 0: END.`;
export interface Ready { readonly id: string; readonly label: string; readonly source: string; readonly inputs: readonly number[]; readonly about: string; /** What is known about whether it stops. */ readonly known: 'stops' | 'never' | 'open' }
export const READY: readonly Ready[] = [
  { id: 'minus', label: 'Take away', source: MINUS, inputs: [90, 48], known: 'stops', about: 'Sure to stop. This little language can only add, so it takes away by counting up until the sum comes right.' },
  { id: 'prime', label: 'Is it prime?', source: PRIME, inputs: [97], known: 'stops', about: 'Sure to stop. It tries every smaller number, and it knows before it starts how many that is.' },
  { id: 'wondrous', label: 'Wondrous?', source: WONDROUS, inputs: [27], known: 'stops', about: 'The rule from “Numbers”, with no limit on how long it may take. Try 0, too.' },
  { id: 'goldbach', label: 'The lonely even number', source: GOLDBACH, inputs: [2], known: 'open', about: 'It looks for an even number, 4 or more, that is not two primes added together. (Primes are numbers like 2, 3, 5 and 7, which you can’t make by multiplying smaller ones.) The question goes back to a letter from Goldbach to Euler in 1742. Nobody has found one, and nobody has shown that there is none.' },
  { id: 'round', label: 'Round and round', source: ROUND, inputs: [1], known: 'never', about: 'Its loop has no way out. You can see that. Could a machine see it, in every program?' },
];
export const last = (p: Program) => p.procedures[p.procedures.length - 1]!;

// --- the tester and the contrary program ----------------------------------------------------
export type Verdict = 'stops' | 'never';
/** Something that can be run one step at a time, and read. */
export interface Runnable { readonly name: string; readonly text: string; start(): Generator<unknown, unknown> }
/** A tester always answers. That is all that is asked of it, and it is enough to undo it. */
export interface Tester { readonly id: string; readonly label: string; readonly about: string; ask(r: Runnable): Generator<unknown, Verdict> }

export const PATIENCE = 250;
function* say(v: Verdict): Generator<unknown, Verdict> { yield v; return v; }
export const TESTERS: readonly Tester[] = [
  { id: 'patient', label: 'The watcher', about: `It runs the program for ${PATIENCE} steps. If nothing has happened by then, it says never.`,
    * ask(r) { const g = r.start(); for (let i = 0; i < PATIENCE; i++) { const n = g.next(); if (n.done) return 'stops'; yield n.value; } return 'never'; } },
  { id: 'reader', label: 'The reader', about: 'It reads the program without running it. If it sees a loop with no limit, which is written MU-LOOP, it says never.', ask: (r) => say(r.text.includes('MU-LOOP') ? 'never' : 'stops') },
  { id: 'cheerful', label: 'The cheerful one', about: 'It says that everything stops in the end.', ask: () => say('stops') },
];
export const finish = <T>(g: Generator<unknown, T>): T => { for (;;) { const n = g.next(); if (n.done) return n.value; } };

export const runnable = (r: Ready): Runnable => {
  const program = parse(r.source), p = last(program);
  return { name: p.name, text: r.source, start: () => trace(program, p.name, r.inputs.map(BigInt) as Value[]) };
};
const LOOP = parse('DEFINE PROCEDURE "LOOP-FOR-EVER" []:\nBLOCK 0: BEGIN\nMU-LOOP:\nBLOCK 1: BEGIN\nBLOCK 1: END;\nBLOCK 0: END.');
export const CONTRARY = `DEFINE PROCEDURE "CONTRARY" []:
BLOCK 0: BEGIN
  IF STOPS?[CONTRARY], THEN:
    MU-LOOP:
    BLOCK 1: BEGIN
    BLOCK 1: END;
BLOCK 0: END.`;
/** The program that asks the tester about itself, and then does the other thing. Asking takes a step: a tester that watches would otherwise fall down the well at once. */
export function contrary(t: Tester): Runnable {
  const self: Runnable = { name: 'CONTRARY', text: CONTRARY, * start() { yield 'asks'; if ((yield* t.ask(self)) === 'stops') yield* trace(LOOP, 'LOOP-FOR-EVER', []); } };
  return self;
}
/**
 * Asks the tester about its own contrary program, then runs that program.
 * It either stops, or is seen inside a loop with nothing in it, where every turn is the same as the last: that one is sure never to stop.
 */
export function undo(t: Tester, most = 5000): { said: Verdict; did: Verdict; steps: number } {
  const c = contrary(t), said = finish(t.ask(c)), g = c.start();
  for (let steps = 0; steps < most; steps++) {
    const n = g.next(); if (n.done) return { said, did: 'stops', steps };
    // The empty loop is the last thing it can do. A watching tester never lets one through to here.
    if (said === 'stops' && isLoop(n.value)) return { said, did: 'never', steps: steps + 1 };
  }
  throw new Error('a tester has to answer');
}
const isLoop = (v: unknown) => typeof v === 'object' && v !== null && (v as { procedure?: string }).procedure === 'LOOP-FOR-EVER';
