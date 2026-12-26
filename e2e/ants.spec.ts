import { expect, test, type Page } from '@playwright/test';
import { kept, tab, tapScene, toy, visit } from './helpers';
/** Let the colony live for a while without waiting for slow pictures. */
const live = (page: Page, seconds: number) => page.evaluate((s) => { const t = window.tumbolia.theatre as unknown as { here: { update(dt: number, t: number, here: boolean): void } }; for (let i = 0; i < s * 30; i++) t.here.update(1 / 30, i / 30, true); }, seconds);

test('the colony answers, is scattered, heals, and loses its word only when the smells are shuffled', async ({ page }) => {
  const { fine } = await visit(page, 'ants'); await tab(page, 'play');
  await expect(toy(page, 'says')).toContainText('an eye');
  await toy(page, 'ask').getByLabel('What are you?').check(); await live(page, 20); await expect(toy(page, 'says')).toContainText('WHOLE');
  await toy(page, 'rain').click(); await live(page, 1.5); await live(page, 22); await expect(toy(page, 'says')).toContainText('WHOLE');
  await toy(page, 'cull').click(); await live(page, 8); await expect(toy(page, 'says')).toContainText('WHOLE'); expect((await kept(page)).lost![0]!.what).toContain('ants');
  await toy(page, 'scramble').click(); await live(page, 20); await expect(toy(page, 'says')).toContainText('cannot read them');
  await toy(page, 'scramble').click(); await live(page, 25); await expect(toy(page, 'says')).toContainText('WHOLE'); fine();
});
test('the levels go from one ant up, and far off it says one thing more', async ({ page }) => {
  const { fine } = await visit(page, 'ants'); await tapScene(page, [6, 0, 4]); await tab(page, 'play');
  await toy(page, 'level').fill('0'); await expect(toy(page, 'level-note')).toContainText('nose');
  await toy(page, 'level').fill('1'); await expect(toy(page, 'level-note')).toContainText('walking its way');
  await toy(page, 'level').fill('3'); await expect(toy(page, 'level-note')).toContainText('shape');
  await toy(page, 'level').fill('4');
  await expect(async () => { await live(page, 5); await expect(page.locator('.toast')).toContainText('I O U', { timeout: 500 }); }).toPass({ timeout: 90_000 });
  expect((await kept(page)).found).toEqual(['ants']); fine();
});
test('after a question, it is enough to do nothing', async ({ page }) => {
  const { fine } = await visit(page, 'ants'); await tab(page, 'play'); await live(page, 40); expect((await kept(page)).found ?? []).toEqual([]);
  await toy(page, 'ask').getByLabel('What are you?').check(); await live(page, 30); await expect(page.locator('.toast')).toContainText(/Nobody asked them|I O U/);
  await expect(async () => { await live(page, 5); await expect(page.locator('.toast')).toContainText('I O U', { timeout: 500 }); }).toPass({ timeout: 90_000 }); fine();
});
test('leaving one ant, by scrolling, gives back the whole colony', async ({ page }) => {
  const { fine } = await visit(page, 'ants'); await tab(page, 'play'); await toy(page, 'level').fill('0'); await expect(toy(page, 'level-note')).toContainText('The red one');
  await page.mouse.move(900, 300); await page.mouse.wheel(0, 40); await expect(toy(page, 'level')).toHaveValue('4'); await expect(toy(page, 'level-note')).not.toContainText('The red one'); fine();
});
