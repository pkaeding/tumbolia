/** A solid whose shadows, from the front, the side and above, are three letters. */
export type Letter = readonly string[];
/** Thirteen by thirteen. Y needs its broad foot: without it the bottom of the O would have nothing to be cast by. */
export const Y: Letter = ['###.......###', '####.....####', '.####...####.', '..####.####..', '...#######...', '....#####....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '#############', '#############', '#############'];
export const O: Letter = ['.###########.', '#############', '#############', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '#############', '#############', '.###########.'];
export const U: Letter = ['###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '###.......###', '####.....####', '#############', '.###########.', '..#########..'];
const on = (l: Letter, across: number, down: number) => l[down]?.[across] === '#';
/** The one way round that works: with Y in front, nothing could cast the far side of the O at the height of the stem. */
export const YOU = () => solid(O, Y, U);
/** Filled cells of the biggest solid that fits all three. x goes right, y down, z towards you. */
export function solid(front: Letter, side: Letter, top: Letter) {
  const n = front.length, full = (x: number, y: number, z: number) => on(front, x, y) && on(side, n - 1 - z, y) && on(top, x, z);
  return { n, full };
}
export type Solid = ReturnType<typeof solid>;
/** What the solid's shadow is along an axis, worked out from the solid alone. */
export function shadow({ n, full }: Solid, along: 'x' | 'y' | 'z'): string[] {
  const some = (f: (k: number) => boolean) => Array.from({ length: n }, (_, k) => k).some(f), draw = (f: (across: number, down: number) => boolean) => Array.from({ length: n }, (_, d) => Array.from({ length: n }, (_, a) => (f(a, d) ? '#' : '.')).join(''));
  return along === 'z' ? draw((a, d) => some((z) => full(a, d, z))) : along === 'x' ? draw((a, d) => some((x) => full(x, d, n - 1 - a))) : draw((a, d) => some((y) => full(a, y, d)));
}
/** The faces of the solid that show, as corner points and outward directions, centred, one unit across. */
export function skin({ n, full }: Solid) {
  const position: number[] = [], normal: number[] = [];
  const ways = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (full(x, y, z)) for (const [i, j, k] of ways) {
    if (full(x + i, y - j, z + k)) continue;
    // Two directions across the face, so that a, b and the way out make a right hand.
    const a = [j, k, i], b = [k, i, j], c = [x + 0.5 - n / 2 + i / 2, n / 2 - y - 0.5 + j / 2, z + 0.5 - n / 2 + k / 2], s = i + j + k;
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) { for (let d = 0; d < 3; d++) position.push((c[d]! + (a[d]! * -s * p) / 2 + (b[d]! * q) / 2) / n); normal.push(i, j, k); }
  }
  return { position, normal };
}
