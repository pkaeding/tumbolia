import { expect, test } from '@playwright/test';
import { kept, tab, toy, visit } from './helpers';
test('climbing counts the octaves, and the secret is told', async ({ page }) => {
  const { fine } = await visit(page, 'rising'); await tab(page, 'play');
  await toy(page, 'pace').fill('8'); await toy(page, 'climb').click();
  await expect(toy(page, 'note')).toContainText('octave', { timeout: 60_000 });
  await toy(page, 'climb').click(); expect((await kept(page)).lost![0]!.what).toContain('tune');
  await toy(page, 'trick').click(); await expect(page.locator('.toast')).toContainText('never joined', { timeout: 60_000 });
  expect((await kept(page)).found).toEqual(['rising']); fine();
});
