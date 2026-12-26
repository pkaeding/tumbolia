import { expect, test, type Page } from '@playwright/test';
import { kept, ready, tab, toy, visit } from './helpers';
const lose = (page: Page, n: number) => page.addInitScript((k) => { if (!localStorage.getItem('tumbolia')) localStorage.setItem('tumbolia', JSON.stringify({ been: [], found: [], lost: Array.from({ length: k }, (_, i) => ({ what: `a hiccup, number ${i + 1}`, from: 'rising' })) })); }, n);
const still = async (page: Page) => { await page.goto('/?q=low&in&still=2#/rising'); await ready(page, 'rising'); };

test('letting things go and then doing nothing shows the way to Tumbolia, and there is a way back', async ({ page }) => {
  await lose(page, 3); await still(page); const offer = page.getByRole('button', { name: 'Follow them' });
  // It is only an offer. Nobody is moved who did not ask to be.
  await expect(offer).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(5000); await expect(page.locator('body.drifting')).toHaveCount(0); expect(await page.evaluate(() => (window as any).tumbolia.theatre.shut)).toBe(0); await offer.click();
  await expect(page.getByRole('heading', { name: 'Tumbolia' })).toBeVisible({ timeout: 60_000 });
  await tab(page, 'play'); await expect(page.locator('.panel')).toContainText('a hiccup, number 3');
  await toy(page, 'blow').click(); await expect(page.locator('.toast')).toContainText('did not have far to go');
  await toy(page, 'free-2').click(); expect((await kept(page)).lost).toHaveLength(2);
  await page.getByRole('button', { name: 'Back out' }).click(); await expect(page.getByRole('heading', { name: 'The stair' })).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('m'); await page.getByRole('button', { name: 'Tumbolia' }).click(); await expect(page.locator('body.drifting')).toBeAttached({ timeout: 60_000 });
});
test('someone who has let nothing go is left where they are', async ({ page }) => {
  const { fine } = await visit(page, 'rising'); await page.goto('/?q=low&in&still=1#/rising'); await ready(page, 'rising');
  await page.waitForTimeout(6000); await expect(page.locator('body.drifting')).toHaveCount(0);
  await page.keyboard.press('m'); await expect(page.getByRole('button', { name: 'Tumbolia' })).toHaveCount(0); fine();
});
test('whoever has found all eleven secrets is given the block, and it says who it is for', async ({ page }) => {
  const all = ['rising', 'crab', 'mu', 'figure', 'recursion', 'record', 'ants', 'typo', 'halting', 'godel', 'mirror'];
  await page.addInitScript((found) => localStorage.setItem('tumbolia', JSON.stringify({ been: found, found, lost: [], tumbolia: false })), all);
  const { fine } = await visit(page, 'rising'); await page.keyboard.press('m'); await expect(page.locator('.map')).toContainText('every secret'); await page.getByRole('button', { name: 'Tumbolia' }).click();
  await expect(page.getByRole('heading', { name: 'Tumbolia' })).toBeVisible({ timeout: 60_000 }); await tab(page, 'play'); await toy(page, 'still').click();
  await expect(page.locator('.toast')).toContainText('A Y, an O and a U', { timeout: 60_000 }); await expect(toy(page, 'still')).toHaveText('Let it turn'); await page.screenshot({ path: 'screenshots/block.png' }); fine();
});
