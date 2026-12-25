import { generation, isStrand, LAND } from './typogenetics';

/**
 * A jar of strands. Each turn every strand sets its own enzymes to work once. Then letters are
 * miscopied, some strands fall to bits, and if the jar is too full the surplus is thrown out
 * without looking. Nothing here rewards copying: whatever lasts, lasts.
 */
export interface JarRules { room: number; /** Chance that a letter is miscopied. */ slip: number; /** Chance that a strand falls to bits in a turn. */ perish: number; /** Shorter scraps are swept out. */ least: number; land: keyof typeof LAND }
export const JAR: JarRules = { room: 120, slip: 0.005, perish: 0.25, least: 6, land: 'last' };
/** Whether a copy of `size` letters is made faster than it is lost: two copies, each kept with luck and spelt right. */
export const outpaces = (size: number, r: Pick<JarRules, 'slip' | 'perish'>) => 2 * (1 - r.perish) * (1 - r.slip) ** size > 1;
/** The rate of slips at which a copier of this size can no longer keep up with its own mistakes. */
export const limit = (size: number, perish: number) => 1 - (1 / (2 * (1 - perish))) ** (1 / size);

export class Jar {
  turn = 0;
  /** For each strand, which strand of the turn before it came from. */
  from: number[] = [];
  private state: number;
  constructor(public strands: string[], public rules: JarRules = JAR, seed = 1) { this.state = seed >>> 0 || 1; }
  random() { let t = (this.state = (this.state + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  /** A strand of so many letters drawn blind. */
  scribble(size: number) { return Array.from({ length: size }, () => 'ACGT'[Math.floor(this.random() * 4)]!).join(''); }
  miscopy(s: string) { return [...s].map((c) => (this.random() < this.rules.slip ? 'ACGT'.replace(c, '')[Math.floor(this.random() * 3)]! : c)).join(''); }
  next() {
    const r = this.rules; this.turn++;
    const made = this.strands.flatMap((s, i) => generation(s, LAND[r.land]).map((x) => [x, i] as const)).filter(([x]) => x.length >= r.least)
      .map(([x, i]) => [r.slip ? this.miscopy(x) : x, i] as const).filter(() => this.random() >= r.perish);
    while (made.length > r.room) made.splice(Math.floor(this.random() * made.length), 1);
    this.strands = made.map((m) => m[0]); this.from = made.map((m) => m[1]);
    return this;
  }
  /** Every spelling in the jar with how many there are, commonest first. */
  census(): [string, number][] { const m = new Map<string, number>(); for (const s of this.strands) m.set(s, (m.get(s) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
}

/** How many times a strand's own spelling is there after it has worked once. Two or more makes it a copier. */
export const copiesOf = (s: string, land: keyof typeof LAND) => (isStrand(s) ? generation(s, LAND[land]).filter((x) => x === s).length : 0);
