import { expect, test, type Page } from '@playwright/test';
import { differ, kept, tab, tapScene, thumb, toy, visit } from './helpers';
/** Let the workshop work for a while without waiting for slow pictures. */
const live = (page: Page, seconds: number) => page.evaluate((s) => { const t = window.tumbolia.theatre as unknown as { here: { update(dt: number, t: number, here: boolean): void } }; for (let i = 0; i < s * 20; i++) t.here.update(1 / 20, i / 20, true); }, seconds);

test('a strand makes its machine, and the machine copies the strand; one letter more, and only its child can', async ({ page }) => {
  const { fine } = await visit(page, 'typo'); await tab(page, 'play'); await toy(page, 'speed').fill('8');
  await expect(toy(page, 'strand')).toHaveValue('CAAAAAAACGTTTTTTTG');
  await toy(page, 'strand').fill('gattaca'); await expect(toy(page, 'strand')).toHaveValue('GATTACA'); expect((await kept(page)).lost![0]!.what).toContain('copy itself');
  await expect(toy(page, 'parts')).toContainText('ina lpu cut');
  const before = await thumb(page); await toy(page, 'step').click(); await live(page, 1); expect(differ(before, await thumb(page))).toBeGreaterThan(0.2);
  await toy(page, 'run').click(); await live(page, 8); await expect(toy(page, 'made')).toContainText('CAA, GATTA');
  await toy(page, 'copier').click(); await toy(page, 'run').click(); await live(page, 8); await expect(toy(page, 'made')).toContainText('has made a copy of itself');
  // The other copier, made longer, is a dead end, and says so.
  await toy(page, 'copier-2').click(); await toy(page, 'longer').click(); await toy(page, 'run').click(); await live(page, 8); await expect(toy(page, 'made')).toContainText('Try the same with the other');
  // Pressed twice, it is still the same strand.
  await toy(page, 'copier').click(); await toy(page, 'copier').click(); await expect(toy(page, 'strand')).toHaveValue('CAAAAAAACGTTTTTTTG');
  await toy(page, 'longer').click(); await toy(page, 'run').click(); await live(page, 8); await expect(page.locator('.toast')).toContainText('its child can');
  expect((await kept(page)).found).toEqual(['typo']); fine();
});
test('in the jar copiers fill the workshop, and too many slips empty it', async ({ page }) => {
  const { fine } = await visit(page, 'typo'); await tab(page, 'play');
  await toy(page, 'slip').fill('0'); await toy(page, 'jar').click(); await live(page, 30); await expect(toy(page, 'tally')).toContainText(/Turn 1\d: (\d+) rows of letters, and \1 of them/);
  await toy(page, 'slip').fill('5'); await live(page, 60); await live(page, 60); await expect(toy(page, 'tally')).toContainText('empty'); fine();
});
test('tapping a letter changes it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const { fine } = await visit(page, 'typo'); await tapScene(page, [8.5, 0, 0.25]);
  await tab(page, 'play'); await expect(toy(page, 'strand')).toHaveValue('CAAAAAAACGTTTTTTTT'); fine();
});
