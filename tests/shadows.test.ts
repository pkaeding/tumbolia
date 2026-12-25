import { describe, expect, it } from 'vitest';
import { O, U, Y, YOU, shadow, skin, solid } from '../src/core/shadows';
const block = YOU();
describe('the block with three shadows', () => {
  it('casts O from the front, Y from the side and U from above, with nothing missing', () => { expect(shadow(block, 'z')).toEqual(O); expect(shadow(block, 'x')).toEqual(Y); expect(shadow(block, 'y')).toEqual(U); });
  it('could not have been made with Y in front', () => expect(shadow(solid(Y, O, U), 'x')).not.toEqual(O));
  it('is all one piece, so it could be cut from wood', () => {
    const cells = new Set<string>(), { n, full } = block; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (full(x, y, z)) cells.add([x, y, z].join());
    const all = cells.size, todo = [[...cells][0]!]; cells.delete(todo[0]!);
    while (todo.length) { const [x, y, z] = todo.pop()!.split(',').map(Number) as [number, number, number]; for (const c of [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1]]) if (cells.delete(c.join())) todo.push(c.join()); }
    expect(cells.size).toBe(0); expect(all).toBeGreaterThan(200);
  });
  it('has a closed skin that faces outwards', () => {
    const { position: p, normal: m } = skin(block), sum = [0, 0, 0]; let volume = 0;
    for (let i = 0; i < p.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((o) => [p[i + o]!, p[i + o + 1]!, p[i + o + 2]!]) as [number[], number[], number[]], u = b.map((v, d) => v - a[d]!), v = c.map((w, d) => w - a[d]!);
      const x = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      expect(x[0]! * m[i]! + x[1]! * m[i + 1]! + x[2]! * m[i + 2]!).toBeGreaterThan(0); x.forEach((q, d) => { sum[d]! += q; }); volume += (a[0]! * x[0]! + a[1]! * x[1]! + a[2]! * x[2]!) / 6;
    }
    let cells = 0; for (let x = 0; x < 13; x++) for (let y = 0; y < 13; y++) for (let z = 0; z < 13; z++) if (block.full(x, y, z)) cells++;
    sum.forEach((s) => expect(s).toBeCloseTo(0)); expect(volume * 13 ** 3).toBeCloseTo(cells);
  });
});
