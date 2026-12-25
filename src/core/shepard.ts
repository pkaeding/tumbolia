/** Shepard's tone: octaves of one note under a fixed hill of loudness, so that a step up an octave is no step at all. */
export interface Partial { readonly hz: number; readonly gain: number }
export interface Hill { /** Lowest note of the hill, Hz. */ readonly low: number; /** Width in octaves, a whole number. */ readonly octaves: number }
export const HILL: Hill = { low: 27.5, octaves: 9 };
/** Loudness at `x` from 0 (bottom) to 1 (top): silent at both ends, with no corner there. */
export const loudness = (x: number) => (x <= 0 || x >= 1 ? 0 : (1 - Math.cos(2 * Math.PI * x)) / 2);
/** The partials of a tone `height` octaves up. Height only matters up to its whole part. Gains add up to 1. */
export function tone(height: number, hill: Hill = HILL): Partial[] {
  const f = height - Math.floor(height);
  return Array.from({ length: hill.octaves }, (_, i) => ({ hz: hill.low * 2 ** (i + f), gain: loudness((i + f) / hill.octaves) * 2 / hill.octaves }));
}
/** Which way a step between two of these tones is heard to go, in semitones: from -6 to 6. Exactly 6 could be either. */
export function heardStep(from: number, to: number): number {
  const d = (((to - from) % 12) + 12) % 12;
  return d > 6 ? d - 12 : d;
}
