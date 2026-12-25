import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import { differ, frames, leap, ready, tab, visit } from './helpers';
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

test('no crossing in the whole loop can be seen', async ({ page }) => {
  await visit(page, 'rising'); await page.keyboard.press('m'); const n = await page.locator('.ring li').count(); await page.keyboard.press('Escape');
  for (let i = 0; i < n; i++) {
    // Stand at the skin until both sides are built, then look from each side with time stopped.
    await page.evaluate((x) => { const t = window.tumbolia.theatre; t.depth = t.goal = x + 0.9999; }, i); await frames(page, 6);
    await page.evaluate((x) => { const t = window.tumbolia.theatre; t.depth = t.goal = x + 1.0001; }, i);
    await page.waitForFunction(() => window.tumbolia.theatre.ready, null, { timeout: 60_000 }); await frames(page, 3);
    const [before, after] = await page.evaluate((x) => {
      const t = window.tumbolia.theatre, c = document.createElement('canvas'); c.width = 32; c.height = 20; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high';
      return [0.9999, 1.0001].map((u) => { t.depth = t.goal = x + u; t.frame(0); t.frame(0); g.drawImage(document.querySelector<HTMLCanvasElement>('#stage')!, 0, 0, 32, 20); return [...g.getImageData(0, 0, 32, 20).data]; });
    }, i) as [number[], number[]];
    expect(differ(before, after), `crossing ${i + 1}`).toBeLessThan(2); expect(Math.max(...before) - Math.min(...before)).toBeGreaterThan(10);
  }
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
const EVERY = ['rising', 'crab', 'mu', 'figure', 'recursion', 'record', 'ants', 'typo', 'halting', 'godel', 'mirror'];
for (const [width, height] of [[1280, 800], [390, 844], [360, 640]] as const) for (const found of [EVERY.slice(0, 3), EVERY]) test(`the map: nothing on it touches anything else, at ${width} by ${height} with ${found.length} secrets`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript((f) => localStorage.setItem('tumbolia', JSON.stringify({ been: ['crab'], found: f, lost: [], tumbolia: true })), found);
  const { fine } = await visit(page, 'rising'); await page.keyboard.press('m');
  expect(await page.evaluate(() => {
    const box = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e.matches('.ring span') ? e.firstChild! : e); return { name: e.textContent!, r: r.getBoundingClientRect() }; };
    const all = [...document.querySelectorAll('.map h2, .map p, .map .nowhere, .map .close, .ring span:not(.aloud), .ring i')].map((e) => (e.tagName === 'I' ? { name: `dot of ${e.parentElement!.textContent}`, r: e.getBoundingClientRect() } : box(e)));
    const bad = all.filter(({ r }) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map((a) => `${a.name} is off the edge`);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) bad.push(`${a.name} / ${b.name}`); }));
    return bad;
  })).toEqual([]);
  fine();
});
