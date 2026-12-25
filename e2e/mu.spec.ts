import { expect, test, type Page } from '@playwright/test';
import { differ, frames, kept, tab, tapScene, thumb, toy, visit } from './helpers';
const pick = async (page: Page) => { await toy(page, 'ripe').click(); await expect(toy(page, 'note')).toContainText('has not borne'); await toy(page, 'unfold').click(); await expect(toy(page, 'note')).toContainText(/It bore \d/); await frames(page, 2); };

test('grows by hand, will not make MU, and giving up is the way out', async ({ page }) => {
  const { fine } = await visit(page, 'mu'); await tab(page, 'play');
  await toy(page, 'rule-2-0').click(); await expect(toy(page, 'chosen')).toHaveText('MII');
  await toy(page, 'undo').click(); await expect(toy(page, 'chosen')).toHaveText('MI');
  await toy(page, 'stop').click(); await expect(toy(page, 'note')).toContainText('before you give up');
  for (let i = 0; i < 12 && Number((await toy(page, 'tally').textContent())!.match(/\d+/)?.[0] ?? 0) < 12; i++) await pick(page);
  const before = await thumb(page); await toy(page, 'stop').click();
  await expect(page.locator('.toast')).toContainText('the way out'); await expect(toy(page, 'reason')).toContainText('none over');
  const k = await kept(page); expect(k.found).toEqual(['mu']); expect(k.lost!.map((x) => x.what)).toContain('MU');
  await expect.poll(async () => differ(before, await thumb(page)), { timeout: 60_000 }).toBeGreaterThan(8); fine();
});
test('answers for any string, with a derivation', async ({ page }) => {
  const { fine } = await visit(page, 'mu'); await tab(page, 'play'); const ask = async (s: string) => { await toy(page, 'string').fill(s); await toy(page, 'ask').click(); };
  await ask('MU'); await expect(toy(page, 'answer')).toContainText('never be grown');
  await ask('muiiu'); const li = toy(page, 'derivation').locator('li'); await expect(li.first()).toContainText('MI to begin'); await expect(li.last()).toContainText('MUIIU by rule');
  await ask('MIX'); await expect(toy(page, 'answer')).toContainText('Only the letters'); fine();
});
test('a tapped fruit answers, and the garden can grow alone', async ({ page }) => {
  const { fine } = await visit(page, 'mu'); await tapScene(page, [0, -1.3, 0]); await tab(page, 'play');
  await expect(toy(page, 'note')).toContainText('borne all it can');
  await toy(page, 'wild').click(); await frames(page, 40); await toy(page, 'wild').click(); await expect(toy(page, 'note')).toContainText(/(5[3-9]|[6-9]\d|1\d\d) strings hang/); fine();
});
