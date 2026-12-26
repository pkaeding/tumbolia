import { expect, test } from '@playwright/test';
import { differ, frames, kept, tab, tapScene, thumb, toy, visit } from './helpers';

test('one bead moves the whole plane, and the gap gets up', async ({ page }) => {
  const { fine } = await visit(page, 'figure'); await tab(page, 'play');
  await expect(toy(page, 'note')).toContainText('always make 2'); const before = await toy(page, 'note').textContent();
  const bead = toy(page, 'bead-right-3'); await bead.focus(); for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowLeft');
  await expect(toy(page, 'note')).not.toHaveText(before!);
  await toy(page, 'twins').click(); await expect(toy(page, 'note')).toContainText('covers 1.00 squares and the rose one 1.00'); expect((await kept(page)).lost![0]!.what).toContain('creature');
  await toy(page, 'gap').click(); await expect(page.locator('.toast')).toContainText('had a shape all along'); expect((await kept(page)).found).toEqual(['figure']); fine();
});
test('beads in the scene can be pulled, and the hole can be touched', async ({ page }) => {
  const { fine } = await visit(page, 'figure'); await tab(page, 'play'); await frames(page, 30);
  const note = await toy(page, 'note').textContent(), at = (p: [number, number, number]) => page.evaluate((x) => window.tumbolia.theatre.project(x), p);
  // The tip of the nose: 1.15, 0.7 on the board.
  const a = await at([0.65 * 2.5, 0, -0.2 * 2.5]); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x - 25, a.y, { steps: 4 }); await page.mouse.up();
  await expect(toy(page, 'note')).not.toHaveText(note!);
  await tapScene(page, [-0.2, 0, -5.1]); await expect(page.locator('.toast')).toContainText('had a shape all along'); fine();
});
test('primes are left, and machines stop or do not', async ({ page }) => {
  const { fine } = await visit(page, 'figure'); await tab(page, 'play'); const a = await thumb(page);
  await toy(page, 'floor').locator('[value=numbers]').click(); await expect(toy(page, 'sieve')).toHaveText('Raise the multiples of 2'); await toy(page, 'sieve').click(); await expect(toy(page, 'sieve')).toHaveText('Raise the multiples of 3');
  await toy(page, 'rest').click(); await expect(toy(page, 'note')).toContainText('Those are the primes'); await frames(page, 20); expect(differ(a, await thumb(page))).toBeGreaterThan(5);
  await toy(page, 'floor').locator('[value=machines]').click();
  const doing = toy(page, 'doing'), lamps = toy(page, 'lamps'); await toy(page, 'step').click(); await expect(doing).toContainText('Step 1. The lamp was off.'); await expect(lamps.locator('.here')).toHaveCount(1);
  await toy(page, 'walk').click(); await expect(doing).toContainText('said stop', { timeout: 60_000 }); await expect(toy(page, 'step')).toBeDisabled(); await expect(lamps).toContainText('●');
  await toy(page, 'other').click(); await toy(page, 'other').click(); await expect(doing).toContainText('47,176,870'); await expect(toy(page, 'step')).toBeEnabled();
  await toy(page, 'run').click(); await expect(toy(page, 'note')).toContainText('Nobody new since step', { timeout: 90_000 });
  await toy(page, 'run').click(); expect((await kept(page)).lost!.at(-1)!.what).toContain('had not stopped'); fine();
});
