import { expect, test, type Page } from '@playwright/test';
import { differ, kept, tab, thumb, toy, visit } from './helpers';
/** Moves the chamber on without drawing, for slow machines. */
const pass = (page: Page, seconds: number) => page.evaluate((n) => { const t = window.tumbolia.theatre as unknown as { here: { update(dt: number, t: number, here: boolean): void } }; for (let i = 0; i < n * 30; i++) t.here.update(1 / 30, i / 30, true); }, seconds);
const DONE = 24;
test('a true player is broken by its own record, and a muffled one cannot play it', async ({ page }) => {
  const { fine } = await visit(page, 'record'); await tab(page, 'play');
  await toy(page, 'horn').fill('2'); await toy(page, 'plate').fill('4'); await expect(toy(page, 'measure')).toContainText('plays every record well');
  const before = await thumb(page); await toy(page, 'cut').click(); await expect(toy(page, 'state')).toContainText('219 swings a second. It is aimed at the glass plate');
  await pass(page, 8.8); await expect(toy(page, 'state')).toContainText('The glass plate went first'); expect(differ(before, await thumb(page))).toBeGreaterThan(3);
  expect((await kept(page)).lost![0]!.what).toContain('219 hertz'); await pass(page, DONE); await expect(toy(page, 'cut')).toHaveText('Cut the record for it');
  await toy(page, 'felt').fill('95'); await expect(toy(page, 'measure')).toContainText('No tone can break it'); await toy(page, 'cut').click(); await pass(page, DONE);
  await expect(toy(page, 'state')).toContainText('can’t really play that record'); fine();
});
test('the escape artist escapes once, and the Cutter cannot finish its own record', async ({ page }) => {
  const { fine } = await visit(page, 'record'); await tab(page, 'play');
  await toy(page, 'mode').locator('input[value=escape]').check({ force: true }); await toy(page, 'cut').click(); await pass(page, DONE);
  await expect(toy(page, 'state')).toContainText('turned into a player that this one cannot hurt');
  await toy(page, 'cut').click(); await expect(toy(page, 'state')).toContainText('392 swings a second'); await pass(page, DONE); await expect(toy(page, 'state')).toContainText('The arm that rebuilds it went first');
  await toy(page, 'self').click(); await pass(page, 12); await expect(page.locator('.toast')).toContainText('own record');
  expect((await kept(page)).found).toEqual(['record']); fine();
});
