import { expect, test } from '@playwright/test';
import { differ, kept, tab, thumb, toy, visit } from './helpers';
test('the crab comes back underneath, and rides home', async ({ page }) => {
  const { fine } = await visit(page, 'crab'); await tab(page, 'play');
  await toy(page, 'pace').fill('16'); await toy(page, 'ride').click();
  await expect(toy(page, 'state')).toContainText('underneath, playing backwards', { timeout: 90_000 });
  await expect(page.locator('.toast')).toContainText('never crossed an edge', { timeout: 120_000 });
  expect((await kept(page)).found).toEqual(['crab']);
  await toy(page, 'play').click(); expect((await kept(page)).lost!.at(-1)!.what).toContain('tune'); fine();
});
test('the ribbon is cut and joined, and a note names its place from both ends', async ({ page }) => {
  const { fine } = await visit(page, 'crab'); await tab(page, 'play'); const before = await thumb(page);
  await toy(page, 'note').fill('2'); await expect(toy(page, 'named')).toContainText('E flat, bar 1 from the front, bar 18 from the end');
  await toy(page, 'join').locator('input[value=cut]').check({ force: true });
  await expect(page.locator('body')).toContainText('two sides and two ends', { timeout: 60_000 });
  expect(differ(before, await thumb(page))).toBeGreaterThan(3); expect((await kept(page)).lost![0]!.what).toContain('join');
  await toy(page, 'join').locator('input[value=plain]').check({ force: true });
  await expect(page.locator('body')).toContainText('the colours clash', { timeout: 60_000 }); fine();
});
test('leaving the view gets you off the crab', async ({ page }) => {
  const { fine } = await visit(page, 'crab'); await tab(page, 'play'); await toy(page, 'ride').click(); await expect(toy(page, 'ride')).toHaveText('Get off');
  await page.mouse.move(900, 300); await page.mouse.wheel(0, 40); await expect(toy(page, 'ride')).toHaveText('Ride with the brass crab'); fine();
});
