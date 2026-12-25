import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
it('the core stands alone: no three.js, no page, no chance, no clock', () => {
  const files = readdirSync('src/core').filter(f => f.endsWith('.ts'));
  expect(files.length).toBeGreaterThan(10);
  for (const f of files) {
    const s = readFileSync(`src/core/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    for (const m of s.matchAll(/^(?:import|export)\b[^'"\n]*?(?:\bfrom\s*)?['"]([^'"\n]+)['"];?$|\bimport\s*\(\s*['"]([^'"\n]+)['"]/gm)) if (/^import|\bfrom\b/.test(m[0])) expect(m[1] ?? m[2], f).toMatch(/^\.\/[a-z]+$/);
    expect(s, f).not.toMatch(/\b(document|window|fetch|localStorage|performance)\b|Math\.random|Date\.now|new Date/);
  }
});
