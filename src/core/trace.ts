/** The same work as `act` and `generation`, with every single letter followed from start to finish, so that it can be shown moving. */
import { act, landings, LAND, translate, type Acid, type Base, type Enzyme, type Frame } from './typogenetics';

export interface Tile { readonly id: number; readonly base: Base }
export type Row = readonly (Tile | null)[];
/** `flipped` is true when this step turned the whole double strand over. */
export interface Snap { acid: Acid | null; own: Row; other: Row; at: number; copying: boolean; flipped: boolean; shed: Tile[][] }
export interface Act { enzyme: Enzyme; /** Which strand of the pot it worked on. */ on: number; start: number; snaps: Snap[]; /** What it left, in the pot's order. */ pieces: Tile[][] }
export interface History { first: Tile[]; acts: Act[]; pot: Tile[][] }

export const spell = (row: readonly Tile[]) => row.map((t) => t.base).join('');
const runs = (row: Row, back: boolean) => { const out: Tile[][] = []; let on: Tile[] = []; for (const t of back ? [...row].reverse() : row) if (t) on.push(t); else if (on.length) { out.push(on); on = []; } if (on.length) out.push(on); return out; };

export function follow(enzyme: Enzyme, strand: readonly Tile[], start: number, fresh: () => number): { snaps: Snap[]; pieces: Tile[][] } {
  const frames: Frame[] = []; act(enzyme, spell(strand), start, (f) => frames.push(f));
  let own: (Tile | null)[] = [...strand], other: (Tile | null)[] = own.map(() => null); const shed: Tile[][] = [], snaps: Snap[] = [];
  frames.forEach((f, k) => {
    const at = k ? frames[k - 1]!.at : f.at;
    switch (f.acid) {
      case 'cut': shed.push(...runs(own.slice(at + 1), false), ...runs(other.slice(at + 1), true)); own = own.slice(0, at + 1); other = other.slice(0, at + 1); break;
      case 'del': if (other[at]) own = own.map((t, i) => (i === at ? null : t)); else { own = own.filter((_, i) => i !== at); other = other.filter((_, i) => i !== at); } break;
      case 'swi': if (k && frames[k - 1]!.turned !== f.turned) [own, other] = [[...other].reverse(), [...own].reverse()]; break;
      case 'ina': case 'inc': case 'ing': case 'int': own = [...own.slice(0, at + 1), null, ...own.slice(at + 1)]; other = [...other.slice(0, at + 1), null, ...other.slice(at + 1)]; break;
    }
    const fill = (row: (Tile | null)[], want: readonly (Base | null)[]) => want.map((b, i) => (b ? (row[i] ?? { id: fresh(), base: b }) : null));
    own = fill(own, f.own); other = fill(other, f.other);
    snaps.push({ acid: f.acid, own, other, at: f.at, copying: f.copying, flipped: k > 0 && frames[k - 1]!.turned !== f.turned, shed: shed.map((p) => [...p]) });
  });
  return { snaps, pieces: [...shed, ...runs(own, false), ...runs(other, true)] };
}

/** One generation, letter by letter. Ends with the same pot as `generation`. */
export function history(strand: string, land: keyof typeof LAND): History {
  let n = 0; const fresh = () => n++, first = [...strand].map((base) => ({ id: fresh(), base: base as Base })); let pot: Tile[][] = [first]; const acts: Act[] = [];
  for (const enzyme of translate(strand)) {
    const on = pot.findIndex((s) => landings(enzyme, spell(s)).length); if (on < 0) continue;
    const start = LAND[land](landings(enzyme, spell(pot[on]!))), { snaps, pieces } = follow(enzyme, pot[on]!, start, fresh);
    acts.push({ enzyme, on, start, snaps, pieces }); pot = [...pot.slice(0, on), ...pieces, ...pot.slice(on + 1)];
  }
  return { first, acts, pot };
}
