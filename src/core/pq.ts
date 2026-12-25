/**
 * Hofstadter's pq system. Axioms: x p - q x -  for any hyphen string x.
 * Rule: from x p y q z make x p y - q z -.
 */
export interface Counts { readonly x: number; readonly y: number; readonly z: number }
export type System = 'original' | 'modified';
/** Two ways to read the same theorems. The second reads q as "taken from" and p as "equals". */
export const READINGS = {
  plus: { p: 'plus', q: 'equals', say: (c: Counts) => `${c.x} plus ${c.y} equals ${c.z}` },
  taken: { p: 'equals', q: 'taken from', say: (c: Counts) => `${c.x} equals ${c.y} taken from ${c.z}` },
} as const;

export function parse(s: string): Counts | null {
  const m = /^(-+)p(-+)q(-+)$/.exec(s.replace(/\s+/g, ''));
  return m ? { x: m[1]!.length, y: m[2]!.length, z: m[3]!.length } : null;
}
export const write = (c: Counts) => `${'-'.repeat(c.x)}p${'-'.repeat(c.y)}q${'-'.repeat(c.z)}`;

/** The modified system has a second kind of axiom, x p - q x. */
export function isAxiom(s: string, system: System = 'original'): boolean {
  const c = parse(s);
  return !!c && c.y === 1 && (c.z === c.x + 1 || (system === 'modified' && c.z === c.x));
}
export function next(s: string): string | null {
  const c = parse(s);
  return c && write({ x: c.x, y: c.y + 1, z: c.z + 1 });
}
/** From an axiom to s, or null when s is no theorem. Works by undoing the rule. */
export function derive(s: string, system: System = 'original'): string[] | null {
  let c = parse(s);
  if (!c) return null;
  const lines = [write(c)];
  while (!isAxiom(lines[0]!, system)) {
    if (c.y < 2 || c.z < 2) return null;
    c = { x: c.x, y: c.y - 1, z: c.z - 1 };
    lines.unshift(write(c));
  }
  return lines;
}
export const isTheorem = (s: string, system: System = 'original') => derive(s, system) !== null;
