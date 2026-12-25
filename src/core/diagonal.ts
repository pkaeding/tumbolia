/** Cantor's trick, which is also the record that breaks the player. */
/** A row that differs from every row given: from row i, at place i. Rows may be functions, so they can be endless. */
export function escape<T>(rows: readonly ((i: number) => T)[], change: (x: T) => T): T[] {
  return rows.map((row, i) => change(row(i)));
}
/** Which place shows that `made` is not row i. */
export const differsAt = <T>(rows: readonly ((i: number) => T)[], made: readonly T[], i: number) => (rows[i]!(i) !== made[i] ? i : -1);
