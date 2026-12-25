/**
 * The crab canon printed on a strip of paper, and what a crab reads as it walks.
 *
 * The strip is LENGTH quavers long. A place on it is x (0 to LENGTH) and a side. On the front the tune
 * runs from x = 0 to the end. On the back it is laid the other way round: the note over x is the one
 * at LENGTH - x. Then the ends are left cut, joined plainly, or joined with a half twist.
 */
import { FORWARD, LENGTH, sounding, type Note } from './crab';
export type Join = 'cut' | 'plain' | 'twist';
export type Side = 'front' | 'back';
/** The first crab sets out from x = 0, the second from the far end, towards it. */
export type Crab = 'first' | 'second';
export interface Place { x: number; side: Side; /** The strip ran out: only when it is cut. */ over: boolean }

const wrap = (a: number, n: number) => ((a % n) + n) % n;
/** Where a crab is after walking `d` quavers. It never turns round and never crosses an edge. */
export function place(join: Join, crab: Crab, d: number): Place {
  let x: number, side: Side = 'front', over = false;
  if (join === 'cut') { over = d >= LENGTH; x = Math.min(Math.max(d, 0), LENGTH); }
  else if (join === 'plain') x = wrap(d, LENGTH);
  // The half twist sends the front's end to the back's beginning.
  else { const m = wrap(d, 2 * LENGTH); side = m < LENGTH ? 'front' : 'back'; x = m < LENGTH ? m : m - LENGTH; }
  return { x: crab === 'first' ? x : LENGTH - x, side, over };
}
/** How far a crab must walk to be back where it began, facing the same way, on the same side. */
export const homeAfter = (join: Join) => (join === 'cut' ? Infinity : join === 'plain' ? LENGTH : 2 * LENGTH);
/** Which note is printed over x on one side. Index into FORWARD, or -1. */
export function printed(side: Side, x: number): number {
  const n = sounding(FORWARD, side === 'front' ? x : LENGTH - x); return n ? FORWARD.indexOf(n) : -1;
}
export interface Strike { note: Note; index: number; side: Side; /** Quavers walked when it begins. */ at: number }
/** The notes a crab comes to while walking from `from` up to, not including, `to`. */
export function strikes(join: Join, crab: Crab, from: number, to: number): Strike[] {
  const out: Strike[] = [];
  for (let lap = Math.max(0, Math.floor(from / LENGTH)); lap * LENGTH < to; lap++) {
    if (join === 'cut' && lap > 0) break;
    const side = place(join, crab, (lap + 0.5) * LENGTH).side, forwards = (crab === 'first') === (side === 'front');
    FORWARD.forEach((note, index) => {
      const at = lap * LENGTH + (forwards ? note.at : LENGTH - note.at - note.long);
      if (at >= from && at < to) out.push({ note, index, side, at });
    });
  }
  return out.sort((a, b) => a.at - b.at);
}
/** The strip is dyed: 0 to 1 along the front, 1 to 0 along the back. Only the half twist makes the colours meet. */
export const dye = (side: Side, x: number) => { const t = 0.5 - 0.5 * Math.cos((Math.PI * x) / LENGTH); return side === 'front' ? t : 1 - t; };
/** How badly the dye clashes where the ends meet. */
export const clash = (join: 'plain' | 'twist') => Math.abs(dye('front', LENGTH) - dye(join === 'twist' ? 'back' : 'front', 0));

/** The partner of a stretch of DNA, read the way the cell reads it: pair each base, and go backwards. */
export const partner = (dna: string) => [...dna].reverse().map((b) => ({ A: 'T', T: 'A', C: 'G', G: 'C' })[b] ?? '?').join('');
