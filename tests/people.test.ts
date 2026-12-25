import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { PEOPLE } from '../src/content/people';
import { fromNumber, parse, toNumber } from '../src/core/godel';
it('shows real rules of arithmetic for Gödel, that can be read back out of the number', () => {
  const rules = PEOPLE[0]!.rules!; expect(rules).toHaveLength(5);
  for (const r of rules) { expect(parse(r)).not.toBeNull(); expect(fromNumber(toNumber(r))).toBe(r); }
});
it('has every picture, with a credit', () => {
  for (const p of PEOPLE.flatMap((x) => [x.picture, x.second].filter((y) => !!y))) { expect(existsSync(p.file.replace('./', 'public/'))).toBe(true); expect(p.credit).toMatch(/CC0|public domain/); }
});
