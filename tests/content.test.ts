import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { CHAMBERS, ORDER } from '../src/content/order';
import { RADIUS } from '../src/content/types';
import { eye } from '../src/engine/journey';

const light = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };

it('keeps the loop in order', () => { const ids = CHAMBERS.map((c) => c.id); expect(ids).toEqual(ORDER.filter((x) => ids.includes(x))); });

describe.each(CHAMBERS.map((c) => [c.id, c] as const))('%s', (id, c) => {
  it('has a scene', () => expect(existsSync(`src/chambers/${id}/index.ts`)).toBe(true));
  it('has every layer', () => {
    expect(c.why.length).toBeGreaterThanOrEqual(2); expect(c.dig.length).toBeGreaterThanOrEqual(3);
    expect(c.dialogue.lines.length).toBeGreaterThanOrEqual(6); expect(c.dialogue.trick).toBeTruthy(); expect(c.seen.length).toBeGreaterThan(80);
    expect(c.sources.length).toBeGreaterThanOrEqual(2); expect(c.ask).toMatch(/\?/); expect(c.wonder.length).toBeLessThan(190);
  });
  it('has a hint that does not give the game away', () => { expect(c.hint!.length).toBeGreaterThan(40); expect(c.hint!.length).toBeLessThan(170); });
  it('keeps its links https', () => c.sources.forEach((s) => s.url && expect(s.url).toMatch(/^https:/)));
  it('has inks that can be read', () => { expect(contrast(c.plate.paper, c.plate.ink)).toBeGreaterThan(7); expect(contrast('#14100c', c.plate.accent)).toBeGreaterThan(4.5); expect(c.plate.dark).toBe(light(c.plate.paper) < light(c.plate.ink)); });
  it('keeps its seed inside and the visitor outside the seed', () => {
    expect(Math.hypot(...c.seed) + c.seedRadius).toBeLessThan(RADIUS * 0.6);
    const e = eye(c.home); expect(Math.hypot(...e)).toBeLessThan(RADIUS * 0.95);
    expect(Math.hypot(...e.map((x, i) => x - c.seed[i]!))).toBeGreaterThan(c.seedRadius * 4);
  });
  it('avoids worn words', () => expect(JSON.stringify(c)).not.toMatch(/—|testament|nestled|mind-blowing|delve|tapestry/i));
});
