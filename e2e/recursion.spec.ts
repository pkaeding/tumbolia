import { expect, test } from '@playwright/test';
import { differ, frames, kept, tab, tapScene, thumb, toy, visit } from './helpers';

test('go into a story, a butterfly and a branch, and come home through each', async ({ page }) => {
  const { fine } = await visit(page, 'recursion'); await tab(page, 'play'); await frames(page, 30); const before = await thumb(page);
  await toy(page, 'story').click(); await expect(toy(page, 'note')).toContainText('clockmaker');
  await expect(toy(page, 'butterfly')).toBeEnabled({ timeout: 60_000 }); await toy(page, 'butterfly').click(); await expect(toy(page, 'note')).toContainText('1/3 and 2/5');
  await toy(page, 'branch').click(); await expect(toy(page, 'stack').locator('li')).toHaveText(['inside a story', 'inside a butterfly', 'inside a branch']); await expect(toy(page, 'key')).toContainText('in A, 3 doors');
  await expect(toy(page, 'out')).toBeEnabled({ timeout: 60_000 }); expect(differ(before, await thumb(page))).toBeGreaterThan(1);
  await toy(page, 'out').click(); await expect(toy(page, 'note')).toContainText('Out of the branch'); await expect(toy(page, 'out')).toBeEnabled({ timeout: 60_000 });
  await toy(page, 'out').click(); await expect(toy(page, 'note')).toContainText('wings fold'); await toy(page, 'out').click(); await expect(toy(page, 'note')).toContainText('her key');
  await expect(toy(page, 'key')).toContainText('at home'); await expect(page.locator('.toast')).toContainText('Nothing was left open'); expect((await kept(page)).found).toEqual(['recursion']); fine();
});
test('numbers show their sums, the rule can change, and leaving early loses the tune', async ({ page }) => {
  const { fine } = await visit(page, 'recursion'); await tab(page, 'play');
  await toy(page, 'grow').fill('12'); await expect(toy(page, 'sum')).toHaveText('G(14) = 14 - G(G(13)) = 14 - G(8) = 14 - 5 = 9. So 14 hangs from 9.'); await expect(page.locator('.toast')).toContainText('One less is 13. 13 hangs from 8. 8 hangs from 5.');
  await toy(page, 'rule').locator('[value="3"]').click(); await toy(page, 'grow').fill('5'); await expect(toy(page, 'sum')).toContainText('H(H(H(');
  await tapScene(page, [4.1, 1, -1]); await expect(toy(page, 'stack').locator('li')).toHaveText(['inside a story']);
  await page.getByRole('button', { name: 'Further in' }).click(); await page.waitForFunction(() => window.tumbolia.where().id !== 'recursion', null, { timeout: 90_000 });
  expect((await kept(page)).lost!.at(-1)!.what).toBe('a tune, 1 key from home'); fine();
});
