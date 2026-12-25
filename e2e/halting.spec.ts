import { expect, test } from '@playwright/test';
import { differ, frames, kept, tab, thumb, toy, visit } from './helpers';
const pick = (page: import('@playwright/test').Page, name: string, value: string) => page.locator(`input[name=${name}][value=${value}]`).check({ force: true });

test('a number flies home, and the bell counts its steps', async ({ page }) => {
  const { fine } = await visit(page, 'halting'); await tab(page, 'play'); const before = await thumb(page);
  await toy(page, 'pace').fill('60'); await toy(page, 'number').fill('27'); await toy(page, 'drop').click();
  await expect(toy(page, 'note')).toContainText('111 steps, and never higher than 9,232', { timeout: 90_000 });
  expect(differ(before, await thumb(page))).toBeGreaterThan(0.2);
  await toy(page, 'number').fill('0'); await toy(page, 'drop').click(); await expect(toy(page, 'note')).toContainText('whole number'); fine();
});

test('programs run, are refused, and can be stopped', async ({ page }) => {
  const { fine } = await visit(page, 'halting'); await tab(page, 'play'); await pick(page, 'mode', 'program'); await page.locator('.more summary').click();
  await toy(page, 'speed').fill('5'); await pick(page, 'ready', 'minus'); await toy(page, 'run').click();
  await expect(toy(page, 'out')).toContainText('Answer: 42', { timeout: 60_000 });
  await toy(page, 'source').fill('DEFINE NOTHING'); await toy(page, 'run').click(); await expect(toy(page, 'out')).toContainText('Line 1: expected PROCEDURE');
  await toy(page, 'source').fill('DEFINE PROCEDURE "SQUARE" [N]:\nBLOCK 0: BEGIN\n  OUTPUT <= N * N;\nBLOCK 0: END.');
  await toy(page, 'inputs').fill('12'); await toy(page, 'run').click(); await expect(toy(page, 'out')).toContainText('Answer: 144', { timeout: 60_000 });
  // The secret: wait, wait longer, and then stop waiting.
  await pick(page, 'ready', 'goldbach'); await toy(page, 'budget').fill('2'); await toy(page, 'run').click();
  for (let i = 0; i < 2; i++) { await toy(page, 'more').click({ timeout: 60_000 }); } await frames(page, 4);
  await toy(page, 'stop').click(); await expect(page.locator('.toast')).toContainText('stopped waiting');
  const k = await kept(page); expect(k.lost!.at(-1)!.what).toMatch(/^LONELY-EVEN, stopped after [\d,]+ steps$/); expect(k.found).toEqual(['halting']); fine();
});

test('each tester is undone by the program built from it', async ({ page }) => {
  const { fine } = await visit(page, 'halting'); await tab(page, 'play'); await pick(page, 'mode', 'tester'); await toy(page, 'build').click();
  await toy(page, 'act').click(); await expect(toy(page, 'verdict')).toContainText('said: it never stops. It has just stopped', { timeout: 90_000 });
  await pick(page, 'tester', 'cheerful'); await toy(page, 'act').click(); await expect(toy(page, 'verdict')).toContainText('said: it stops. It has gone into a loop');
  await toy(page, 'stop').click(); expect((await kept(page)).lost!.at(-1)!.what).toContain('CONTRARY'); fine();
});
