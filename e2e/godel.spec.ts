import { expect, test, type Page } from '@playwright/test';
import { differ, frames, kept, tab, tapScene, thumb, toy, visit } from './helpers';
const step = (page: Page, n: number) => toy(page, 'step').locator('label').nth(n - 1).click();

test('what is done above is done below', async ({ page }) => {
  const { fine } = await visit(page, 'godel'); await tab(page, 'play');
  await toy(page, 'sample-0').click(); await expect(toy(page, 'number')).toHaveText('666 111 666');
  await toy(page, 'after').click(); await expect(toy(page, 'number')).toHaveText('123 666 111 123 666'); await expect(toy(page, 'sum')).toContainText('= 123666111123666');
  await tapScene(page, [0, 1, 3.8]); await expect(toy(page, 'number')).toHaveText('223 123 666 111 123 666');
  await toy(page, 'sentence').fill("Ea: (a*a)=SSSS0"); await toy(page, 'write').click(); await expect(toy(page, 'number')).toContainText('333 262 636 362');
  await toy(page, 'sentence').fill('0+0=0'); await toy(page, 'write').click(); await expect(toy(page, 'wrong')).toContainText('not a well-made'); fine();
});
test('a proof is a number, and a spoilt one is not a proof', async ({ page }) => {
  const { fine } = await visit(page, 'godel'); await tab(page, 'play'); await step(page, 2);
  await expect(toy(page, 'verdict')).toContainText('The property holds'); await toy(page, 'spoil').click(); await expect(toy(page, 'verdict')).not.toContainText('holds.'); await expect(toy(page, 'verdict')).toContainText('You changed');
  await toy(page, 'mend').click(); await expect(toy(page, 'verdict')).toContainText('The property holds');
  await step(page, 3); await toy(page, 'fill').fill('9'); await expect(toy(page, 'told')).toContainText('9 is not a square number. False.'); await toy(page, 'fill').fill('7'); await expect(toy(page, 'told')).toContainText('True.');
  await step(page, 4); await toy(page, 'feed').click(); await expect(toy(page, 'fed')).toContainText('we checked', { timeout: 60_000 }); fine();
});
test('G stands, and adding it only makes another', async ({ page }) => {
  const { fine } = await visit(page, 'godel'); await tab(page, 'play'); await frames(page); const before = await thumb(page);
  await step(page, 5); await expect(page.locator('.toast')).toContainText('I cannot be proved here');
  for (let i = 0; i < 7; i++) await toy(page, 'add').click();
  await expect(toy(page, 'g')).toContainText('G₇'); await expect(page.locator('.toast')).toContainText('an eighth'); const k = await kept(page); expect(k.found).toEqual(['godel']); expect(k.lost![0]!.what).toContain('last axiom');
  await frames(page, 25); expect(differ(before, await thumb(page))).toBeGreaterThan(2); fine();
});
test('the same trick in words and in code', async ({ page }) => {
  const { fine } = await visit(page, 'godel'); await tab(page, 'play'); await toy(page, 'words').locator('summary').click();
  await toy(page, 'quine').click(); await expect(toy(page, 'quined')).toContainText('this very sentence'); await toy(page, 'phrase').fill('<b>is short</b>'); await toy(page, 'quine').click(); await expect(toy(page, 'quined')).toContainText('“<b>is short</b>” <b>is short</b>');
  await toy(page, 'run').click(); await expect(toy(page, 'printed')).toContainText('one for one'); fine();
});
