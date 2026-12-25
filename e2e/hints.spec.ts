import { expect, test } from '@playwright/test';
import { kept, tab, toy, visit } from './helpers';

test('a hint is given only when asked, and goes when the secret is found', async ({ page }) => {
  const { fine } = await visit(page, 'mirror'); await tab(page, 'play'); const here = page.locator('.hidden-here');
  await expect(here.locator('p')).toBeHidden(); await here.locator('summary').click(); await expect(here.locator('p')).toBeInViewport({ ratio: 1 }); await expect(here).toContainText('a part about you');
  // Do as it says.
  await toy(page, 'part').locator('[value="you"]').click(); await expect(here).toContainText('You found what was hidden', { timeout: 60_000 }); expect((await kept(page)).found).toEqual(['mirror']); fine();
});
