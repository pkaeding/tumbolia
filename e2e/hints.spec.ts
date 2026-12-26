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
test('a message stays for as long as it is wanted, and the numbers it is about stay lit', async ({ page }) => {
  const { fine } = await visit(page, 'recursion'); const toast = page.locator('.toast'), say = (t: string) => page.evaluate((x) => (window as any).tumbolia.app.say(x), t);
  await say('One to think about.'); await page.waitForTimeout(8000); await expect(toast).toContainText('One to think about.');
  await say('Another.'); await expect(toast).toContainText('Another.'); await expect(toast).not.toContainText('think');
  await toast.getByRole('button', { name: 'Close this message' }).click(); await expect(toast).toBeHidden();
  await say('One more.'); await page.keyboard.press('Escape'); await expect(toast).toBeHidden();
  await say('Said here.'); await page.waitForTimeout(1600); await page.evaluate(() => { const t = window.tumbolia.theatre; t.depth = t.goal = t.depth + 1; }); await expect(toast).toBeHidden(); fine();
});
