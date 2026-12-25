import { expect, test } from '@playwright/test';
import { differ, frames, kept, leap, ready, tab, thumb, toy, visit } from './helpers';
const pick = (page: import('@playwright/test').Page, name: string, value: string) => page.locator(`input[name=${name}][value=${value}]`).check({ force: true });

test('the glass answers the visitor, and mends itself when it is struck', async ({ page }) => {
  const { fine } = await visit(page, 'mirror'); await tab(page, 'play'); await frames(page, 20);
  await pick(page, 'shape', 'corridor'); await frames(page, 40); const plain = await thumb(page);
  await toy(page, 'poke').click(); await expect(toy(page, 'seen')).toContainText('put itself back', { timeout: 120_000 });
  await pick(page, 'shape', 'petals'); await frames(page, 40); expect(differ(plain, await thumb(page))).toBeGreaterThan(1); fine();
});

test('the puppets, the rules, and the one who is watching', async ({ page }) => {
  const { fine } = await visit(page, 'mirror'); await tab(page, 'play');
  await pick(page, 'part', 'strings'); await toy(page, 'left').click(); await expect(toy(page, 'said')).toContainText('who is moving whom');
  await toy(page, 'still').click(); expect((await kept(page)).lost!.at(-1)!.what).toContain('two puppets');
  await pick(page, 'part', 'rules'); for (const i of [1, 3, 0, 1, 2]) await toy(page, `act-${i}`).click();
  await expect(toy(page, 'ruled')).toContainText('alight, in 5 moves. Nobody can do it in fewer');
  await pick(page, 'part', 'you'); await expect(page.locator('.panel')).toContainText('a dance that two puppets');
  await expect(page.locator('.toast')).toContainText('watched yourself watching', { timeout: 120_000 }); expect((await kept(page)).found).toEqual(['mirror']); fine();
});

test('chamber 1 is inside it', async ({ page }) => { const { fine } = await visit(page, 'mirror'); await leap(page, 1); await ready(page, 'rising'); fine(); });

test('with less motion asked for, it comes to rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const { fine } = await visit(page, 'mirror');
  await page.waitForFunction(() => window.tumbolia.theatre.frames > 260, null, { timeout: 200_000 }); const a = await thumb(page); await frames(page, 30); expect(differ(a, await thumb(page))).toBeLessThan(0.05); fine();
});
