import { expect, test, type Page } from '@playwright/test';
import { differ, frames, ready, tab, thumb, visit } from './helpers';

const lose = (page: Page) => page.addInitScript(() => { if (!localStorage.getItem('tumbolia')) localStorage.setItem('tumbolia', JSON.stringify({ been: [], found: [], lost: [1, 2, 3].map((k) => ({ what: `thing ${k}`, from: 'rising' })) })); });
const shut = (page: Page) => page.evaluate(() => (window as any).tumbolia.theatre.shut as number);

test('the world does not go dark when there is nowhere to go', async ({ page }) => {
  // As it is for a page left open while a new edition of the site was put up.
  await lose(page); await page.route(/tumbolia-[^/]*\.js/, (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto('/?q=low&in&still=2#/rising'); await ready(page, 'rising');
  await page.getByRole('button', { name: 'Follow them' }).click(); await expect(page.locator('.toast')).toContainText('The way is shut', { timeout: 30_000 }); expect(await shut(page)).toBe(0); await expect(page.locator('body.drifting')).toHaveCount(0);
});
test('nobody is interrupted while they are reading', async ({ page }) => {
  await lose(page); await page.goto('/?q=low&in&still=8#/rising'); await ready(page, 'rising'); await tab(page, 'why');
  await page.waitForTimeout(12_000); expect(await shut(page)).toBe(0); await expect(page.locator('.idea')).toBeVisible(); await expect(page.locator('.toast')).toBeHidden();
});
for (const id of ['rising', 'mirror']) test(`${id} is drawn again when the graphics card is taken away and given back`, async ({ page }) => {
  await visit(page, id); await frames(page, 5); const before = await thumb(page);
  await page.evaluate(() => { const w = window as any; w.card = w.tumbolia.theatre.renderer.getContext().getExtension('WEBGL_lose_context'); w.card.loseContext(); });
  await expect.poll(() => page.evaluate(() => (window as any).tumbolia.theatre.dark)).toBe(true);
  // What cannot be seen cannot be touched.
  expect(await page.evaluate(() => (window as any).tumbolia.theatre.tapAt(innerWidth / 2, innerHeight / 2))).toBe(false);
  await page.evaluate(() => (window as any).card.restoreContext()); await expect.poll(() => page.evaluate(() => (window as any).tumbolia.theatre.dark)).toBe(false);
  // Left alone, the mirror differs from itself by up to 20. A blank picture differs by about 90.
  await frames(page, 5); await expect.poll(async () => differ(before, await thumb(page)), { timeout: 30_000 }).toBeLessThan(30);
});
test('if the graphics card never comes back, the page is loaded afresh, once', async ({ page }) => {
  await visit(page, 'crab'); await page.evaluate(() => { const w = window as any; w.old = true; w.tumbolia.theatre.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await page.waitForFunction(() => !(window as any).old, null, { timeout: 60_000 }); await ready(page, 'crab');
});
