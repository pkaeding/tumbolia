/**
 * Typogenetics: strands of A C G T that spell enzymes that edit strands.
 *
 * Two points the published rules leave open, and what we do:
 * - A base deleted from under its partner leaves a gap, and so does an insertion with copying off.
 * - A gap breaks its strand. When the strands part at the end, the pieces go separate ways, and an
 *   enzyme that slides onto a gap has come to the end of its strand.
 */
export type Base = 'A' | 'C' | 'G' | 'T';
export const ACIDS = ['cut', 'del', 'swi', 'mvr', 'mvl', 'cop', 'off', 'ina', 'inc', 'ing', 'int', 'rpy', 'rpu', 'lpy', 'lpu'] as const;
export type Acid = (typeof ACIDS)[number];
export type Kink = 's' | 'l' | 'r';
/** Each pair of bases stands for an instruction and a bend. AA is the full stop between genes. */
export const CODE: Readonly<Record<string, readonly [Acid, Kink] | null>> = {
  AA: null, AC: ['cut', 's'], AG: ['del', 's'], AT: ['swi', 'r'],
  CA: ['mvr', 's'], CC: ['mvl', 's'], CG: ['cop', 'r'], CT: ['off', 'l'],
  GA: ['ina', 's'], GC: ['inc', 'r'], GG: ['ing', 'r'], GT: ['int', 'l'],
  TA: ['rpy', 'r'], TC: ['rpu', 'l'], TG: ['lpy', 'l'], TT: ['lpu', 'l'],
};
export const KINK = Object.fromEntries(Object.values(CODE).filter(x => x !== null)) as Record<Acid, Kink>;
export const PARTNER: Readonly<Record<Base, Base>> = { A: 'T', T: 'A', C: 'G', G: 'C' };
const purine = (b: Base) => b === 'A' || b === 'G';

export const isStrand = (s: string) => /^[ACGT]+$/.test(s);
/** The strand that would form opposite this one, turned round so that it can be read. */
export const opposite = (s: string) => [...s].reverse().map(b => PARTNER[b as Base]).join('');

export type Enzyme = readonly Acid[];
/** The ribosome's job: read pairs, start a new enzyme at each AA, ignore an odd base at the end. */
export function translate(strand: string): Enzyme[] {
  const genes: Acid[][] = [[]];
  for (let i = 0; i + 1 < strand.length; i += 2) {
    const c = CODE[strand.slice(i, i + 2)];
    if (c) genes[genes.length - 1]!.push(c[0]); else genes.push([]);
  }
  return genes.filter(g => g.length);
}
/** The folded shape, as headings in quarter turns to the left. The first segment points right (0). */
export function fold(enzyme: Enzyme): number[] {
  const headings = [0];
  let h = 0;
  for (const acid of enzyme.slice(1, -1)) { h = (h + (KINK[acid] === 'l' ? 1 : KINK[acid] === 'r' ? 3 : 0)) % 4; headings.push(h); }
  return headings;
}
/** Which base the enzyme likes to land on, from the way its last segment points. */
export const likes = (enzyme: Enzyme): Base => (['A', 'C', 'T', 'G'] as const)[fold(enzyme).at(-1)!]!;

type Cell = Base | null;
/** `own` is the strand the enzyme rides, left to right; `other` lies above it, column for column. */
export interface Frame { readonly acid: Acid | null; readonly own: readonly Cell[]; readonly other: readonly Cell[]; readonly at: number; readonly copying: boolean; readonly turned: boolean; readonly cast: readonly string[] }

/** Lets an enzyme work from unit `start`. `watch` sees each step. Returns every strand left at the end. */
export function act(enzyme: Enzyme, strand: string, start: number, watch?: (f: Frame) => void): string[] {
  let own: Cell[] = [...strand] as Base[], other: Cell[] = own.map(() => null), at = start, copying = false, turned = false;
  if (!own[at]) throw new RangeError('the enzyme must land on the strand');
  const cast: string[] = [];
  const pieces = (row: readonly Cell[], back: boolean) => (back ? [...row].reverse() : [...row]).map(c => c ?? ' ').join('').split(' ').filter(Boolean);
  // What was cut off keeps the right way up of the moment; pieces of the first strand are listed first.
  const shed = (a: readonly Cell[], b: readonly Cell[]) => { cast.push(...pieces(a, false), ...pieces(b, true)); };
  const show = (acid: Acid | null) => watch?.({ acid, own: [...own], other: [...other], at, copying, turned, cast: [...cast] });
  const pair = () => { if (copying && own[at]) other[at] ??= PARTNER[own[at]!]; };
  /** Slides one unit; false when it has left the strand. */
  const slide = (by: 1 | -1) => { at += by; if (!own[at]) return false; pair(); return true; };
  const seek = (by: 1 | -1, want: boolean) => { while (slide(by)) if (purine(own[at]!) === want) return true; return false; };
  const insert = (b: Base) => { own.splice(at + 1, 0, b); other.splice(at + 1, 0, copying ? PARTNER[b] : null); at++; return true; };
  const step: Record<Acid, () => boolean> = {
    cut: () => { shed(own.slice(at + 1), other.slice(at + 1)); own.length = other.length = at + 1; return true; },
    del: () => {
      if (other[at]) { own[at] = null; at++; } else { own.splice(at, 1); other.splice(at, 1); }
      if (!own[at]) return false;
      pair(); return true;
    },
    swi: () => {
      if (!other[at]) return false;
      [own, other] = [[...other].reverse(), [...own].reverse()];
      at = own.length - 1 - at; turned = !turned; return true;
    },
    mvr: () => slide(1), mvl: () => slide(-1),
    cop: () => { copying = true; pair(); return true; },
    off: () => { copying = false; return true; },
    ina: () => insert('A'), inc: () => insert('C'), ing: () => insert('G'), int: () => insert('T'),
    rpy: () => seek(1, false), rpu: () => seek(1, true), lpy: () => seek(-1, false), lpu: () => seek(-1, true),
  };
  show(null);
  for (const acid of enzyme) { const on = step[acid](); show(acid); if (!on) break; }
  shed(own, other);
  return cast;
}
/** Every unit the enzyme could land on. */
export const landings = (enzyme: Enzyme, strand: string) => { const b = likes(enzyme); return [...strand].flatMap((x, i) => (x === b ? [i] : [])); };

/**
 * One generation: a strand's enzymes act in turn. The first works on the parent, and each later
 * one on the first strand in the pot that it can land on. `choose` picks the landing.
 */
export function generation(parent: string, choose: (landings: readonly number[]) => number = l => l[0]!): string[] {
  let pot = [parent];
  for (const enzyme of translate(parent)) {
    const i = pot.findIndex(s => landings(enzyme, s).length);
    if (i < 0) continue;
    pot = [...pot.slice(0, i), ...act(enzyme, pot[i]!, choose(landings(enzyme, pot[i]!))), ...pot.slice(i + 1)];
  }
  return pot;
}

/**
 * Strands that copy themselves in a single generation, found by our own search. Each is its own
 * opposite, so an enzyme that copies all of it makes a twin. The search covered every such strand of
 * 12 to 20 units, landing at the first or the last place the enzyme likes, and found only these two.
 */
export const SELF_COPIERS = [
  { strand: 'CAAAAAAACGTTTTTTTG', land: 'last' },
  { strand: 'CGTCTCTCTATAGAGAGACG', land: 'first' },
] as const;
export const LAND = { first: (l: readonly number[]) => l[0]!, last: (l: readonly number[]) => l[l.length - 1]! } as const;
