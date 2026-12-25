import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import { differ, frames, leap, ready, tab, thumb, visit } from './helpers';
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

test('the welcome lets you in, quietly if you like', async ({ page }) => {
  await page.goto('/?q=low'); await expect(page.getByRole('heading', { name: 'Tumbolia' })).toBeVisible();
  await page.getByRole('button', { name: 'Go in without sound' }).click();
  await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible(); await expect(page.locator('h1')).toBeVisible();
});

test('going inward for ever brings you home, and so does going outward', async ({ page }) => {
  const { fine } = await visit(page, 'rising'), ids: string[] = [], where = () => page.evaluate(() => window.tumbolia.where());
  await page.keyboard.press('m'); const n = await page.locator('.ring li').count(); await page.keyboard.press('Escape');
  for (let i = 0; i < n; i++) { ids.push((await where()).id); await leap(page, 1); await frames(page, 2); }
  await ready(page, 'rising'); expect(new Set(ids).size).toBe(n); expect((await where()).lap).toBe(1);
  for (let i = 0; i < 2 * n; i++) { await leap(page, -1); await frames(page, 1); }
  await ready(page, 'rising'); expect((await where()).lap).toBe(-1); fine();
});

test('a real flight inward crosses into the next chamber', async ({ page }) => {
  await visit(page, 'rising'); const from = await page.evaluate(() => window.tumbolia.where().depth);
  await page.getByRole('button', { name: 'Further in' }).click();
  await page.waitForFunction((d) => window.tumbolia.where().depth > d + 0.999, from, { timeout: 120_000 });
});

test('crossing a skin cannot be seen', async ({ page }) => {
  await visit(page, 'rising');
  const at = async (u: number) => { await page.evaluate((x) => { const t = window.tumbolia.theatre; t.depth = t.goal = Math.floor(t.depth) + x; }, u); await frames(page, 8); return thumb(page); };
  const before = await at(0.9999), after = await page.evaluate(() => { window.tumbolia.theatre.depth += 0.0002; window.tumbolia.theatre.goal = window.tumbolia.theatre.depth; }).then(() => frames(page, 8)).then(() => thumb(page));
  expect(differ(before, after)).toBeLessThan(4);
});

test('keys: map, hide, further in', async ({ page }) => {
  await visit(page, 'rising');
  await page.keyboard.press('m'); await expect(page.getByRole('heading', { name: 'The way round' })).toBeVisible();
  await page.keyboard.press('Escape'); await page.keyboard.press('h'); await expect(page.locator('.card')).toBeHidden(); await page.keyboard.press('h');
  await page.keyboard.press('i'); await page.waitForFunction(() => window.tumbolia.where().u > 0.5, null, { timeout: 60_000 });
});

test('the page about it opens, passes the accessibility check and closes', async ({ page }) => {
  await visit(page, 'rising'); await page.getByRole('button', { name: 'About this place' }).click();
  await expect(page.getByRole('heading', { name: 'Three strands' })).toBeVisible(); await page.addScriptTag({ path: axe });
  expect(await page.evaluate(async () => (await (window as unknown as { axe: { run(): Promise<{ violations: { id: string }[] }> } }).axe.run()).violations.map((v) => v.id))).toEqual([]);
  await page.keyboard.press('Escape'); await expect(page.getByRole('heading', { name: 'Three strands' })).toHaveCount(0);
});

for (const phone of [false, true]) test(`every layer passes an accessibility check${phone ? ' on a phone' : ''}`, async ({ page }) => {
  if (phone) await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, 'rising'); await page.addScriptTag({ path: axe });
  for (const t of ['play', 'why', 'dig', 'talk'] as const) {
    await tab(page, t); await page.waitForTimeout(900);
    const bad = await page.evaluate(async () => { const r = await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run(); return r.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`); });
    expect(bad).toEqual([]);
  }
  const box = (await page.locator('.card').boundingBox())!; expect(box.y).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(phone ? 390 : 1280);
});
