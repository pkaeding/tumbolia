import { expect, test } from '@playwright/test';
import { kept, tab, toy, visit } from './helpers';

test('the Play panel starts simply: three steps, and the rest folded away until asked for', async ({ page }) => {
  const { fine } = await visit(page, 'record'); await tab(page, 'play', false); await expect(page.locator('.steps li')).toHaveCount(3);
  await expect(toy(page, 'cut')).toBeInViewport(); await expect(toy(page, 'spring')).toBeHidden(); await page.locator('.more summary').click(); await expect(toy(page, 'spring')).toBeVisible();
  // It stays as it was left.
  await tab(page, 'why'); await expect(page.locator('.idea')).toBeVisible(); await tab(page, 'play', false); await expect(toy(page, 'spring')).toBeVisible(); fine();
});
test('a hint is given only when asked, and goes when the secret is found', async ({ page }) => {
  const { fine } = await visit(page, 'mirror'); await tab(page, 'play'); const here = page.locator('.hidden-here');
  await expect(here.locator('p')).toBeHidden(); await here.locator('summary').click(); await expect(here.locator('p')).toBeInViewport({ ratio: 1 }); await expect(here).toContainText('a part about you');
  // Do as it says.
  await toy(page, 'part').locator('[value="you"]').click(); await expect(here).toContainText('You found what was hidden', { timeout: 60_000 }); expect((await kept(page)).found).toEqual(['mirror']); fine();
});
