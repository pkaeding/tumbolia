import { expect, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { frames, tab, visit } from './helpers';
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const ids = readdirSync('src/content/chambers').map((f) => f.replace('.ts', ''));

/** What every chamber owes to everyone, on a phone, with motion turned down. */
for (const id of ids) test(`${id}: all four layers, on a phone, by the accessibility rules, without motion`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const { fine } = await visit(page, id); await page.addScriptTag({ path: axe });
  for (const t of ['play', 'why', 'dig', 'talk'] as const) {
    await tab(page, t); await frames(page, 2);
    const bad = await page.evaluate(async () => { const r = await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run(); return r.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`); });
    expect(bad, t).toEqual([]);
    const wide = await page.evaluate(() => { const p = document.querySelector('.panel')!; return p.scrollWidth - p.clientWidth; }); expect(wide, `${t} fits across`).toBeLessThanOrEqual(1);
  }
  fine();
});
