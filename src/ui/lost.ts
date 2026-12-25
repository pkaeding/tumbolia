/** What the visitor has let go, and where they have been. Kept in this browser only. */
const KEY = 'tumbolia';
export interface Kept { lost: { what: string; from: string }[]; been: string[]; found: string[]; laps: number; tumbolia: boolean }
/** How many of the chambers' secrets have been found. Tumbolia's own does not count. */
export const secrets = (k: Kept) => k.found.filter((id) => id !== 'tumbolia').length;
const blank = (): Kept => ({ lost: [], been: [], found: [], laps: 0, tumbolia: false });
export function read(): Kept {
  try { return { ...blank(), ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>) }; } catch { return blank(); }
}
export function write(change: (k: Kept) => void): Kept {
  const k = read(); change(k); k.lost = k.lost.slice(-200);
  try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* private window: nothing is kept */ }
  return k;
}
