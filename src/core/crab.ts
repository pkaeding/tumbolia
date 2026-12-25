/**
 * The crab canon (canon 1 a 2, cancrizans) from Bach's Musical Offering, BWV 1079.
 *
 * One line of music. The second player starts at the end and reads backwards. Eighteen bars of
 * 2/2 in C minor: nine of the royal theme, then nine of running quavers written to fit it reversed.
 * Our own encoding, checked in both directions against a LilyPond score by Y. Kari-Koskinen: every
 * pitch and length agrees. A guitar tablature by N. Zuccaro agrees on every pitch but one: it has
 * A flat for the A natural in bar 11. We follow the score. Not checked against a facsimile of the print.
 */
export interface Note { /** MIDI number: middle C is 60. */ readonly pitch: number; /** Start, in quavers from the beginning. */ readonly at: number; /** Length in quavers. */ readonly long: number; readonly name: string }
export const BARS = 18;
/** Quavers in a bar. */
export const BAR = 8;
export const LENGTH = BARS * BAR;

/** Name, octave, and length in quavers (1 when left out). `r` is a rest. */
const LINE = `
C4:4 Eb4:4 | G4:4 Ab4:4 | B3:4 r:2 G4:4 F#4:4 F4:4 E4:4 Eb4:4
D4:2 Db4:2 C4:2 | B3:2 G3:2 C4:2 F4:2 | Eb4:4 D4:4 | C4:4 Eb4:4 |
G4 F4 G4 C5 G4 Eb4 D4 Eb4 | F4 G4 A4 B4 C5 Eb4 F4 G4 | Ab4 D4 Eb4 F4 G4 F4 Eb4 D4 |
Eb4 F4 G4 Ab4 Bb4 Ab4 G4 F4 | G4 Ab4 Bb4 C5 Db5 Bb4 Ab4 G4 | A4 B4 C5 D5 Eb5 C5 B4 A4 |
B4 C5 D5 Eb5 F5 D5 G4 D5 | C5 D5 Eb5 F5 Eb5 D5 C5 B4 | C5:2 G4:2 Eb4:2 C4:2`;

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(name: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) throw new RangeError(`not a note: ${name}`);
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

function read(line: string): Note[] {
  const notes: Note[] = [];
  let at = 0;
  for (const word of line.split(/[\s|]+/).filter(Boolean)) {
    const [name, l] = word.split(':') as [string, string?], long = Number(l ?? 1);
    if (name !== 'r') notes.push({ pitch: midi(name), at, long, name });
    at += long;
  }
  return notes;
}
/** The player who goes forwards. */
export const FORWARD: readonly Note[] = read(LINE);
/** Any line of music, walked from its end to its beginning. */
export const reversed = (notes: readonly Note[], length = LENGTH): Note[] =>
  [...notes].reverse().map(n => ({ ...n, at: length - n.at - n.long }));
/** The player who goes backwards: the same notes, last one first. */
export const BACKWARD: readonly Note[] = reversed(FORWARD);
/** The note sounding at a moment, if any. */
export const sounding = (notes: readonly Note[], t: number) => notes.find(n => t >= n.at && t < n.at + n.long) ?? null;
