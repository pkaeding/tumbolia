import type { View, P3 } from '../engine/journey';

/** The inks a chamber is printed in. `dark` plates are cut like scratchboard: light lines on a dark ground. */
export interface Plate { paper: string; ink: string; accent: string; second: string; dark: boolean }
export interface Line { who: string; says: string }
export interface Dialogue {
  title: string;
  /** What the form of the dialogue is doing. Shown only after it has been read. */
  trick: string;
  lines: Line[];
}
export interface Source { title: string; url?: string }
/** One paragraph. A leading "> " marks a line in a formal system, set in type. */
/** Paragraphs. One that begins “> ” is a formula or a listing, and one that begins “# ” is a heading. */
export type Text = string[];

/** Everything about a chamber that is words, colour or position. The scene is in src/chambers/<id>.ts. */
export interface Chamber {
  id: string;
  name: string;
  /** Gödel, Escher, Bach, or a mix: which strands of the braid run through here. */
  strands: ('G' | 'E' | 'B')[];
  /** One or two sentences that make you want to touch it. */
  wonder: string;
  /** What the scene looks like, for people who cannot see it. Two to four plain sentences. */
  seen: string;
  /** The whole chamber in one plain sentence, for somebody who has never heard of any of this. */
  idea?: string;
  /** Three things to do with your hands, in order. A name in curly quotes is the name of a control, exactly as it is written there. */
  play: string[];
  /** A nudge towards the chamber's secret, for whoever asks. It should make you want to try something, not tell you the answer. */
  hint?: string;
  why: Text;
  dig: Text;
  dialogue: Dialogue;
  /** A question with no answer given. */
  ask: string;
  sources: Source[];
  plate: Plate;
  seed: P3;
  seedRadius: number;
  home: View;
}
/** Every chamber is a ball of this radius, in its own units. */
export const RADIUS = 40;
