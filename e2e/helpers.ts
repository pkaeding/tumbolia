import { expect, type Page } from '@playwright/test';
interface Hook { theatre: { ready: boolean; frames: number; depth: number; goal: number; frame(dt: number): void; project(p: readonly [number, number, number]): { x: number; y: number } }; where(): { id: string; u: number; lap: number; depth: number; chamber: number } }
declare global { interface Window { tumbolia: Hook } }
/** Opens a chamber without the welcome. Call `fine()` at the end: it fails on any error in the page. */
export async function visit(page: Page, id: string, q = 'low') {
  const wrong: string[] = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  await page.goto(`/?q=${q}&in#/${id}`);
  await ready(page, id);
  return { fine: () => expect(wrong).toEqual([]) };
}
export const ready = (page: Page, id: string) =>
  page.waitForFunction((x) => window.tumbolia?.theatre.ready && window.tumbolia.theatre.frames > 3 && window.tumbolia.where().id === x, id, { timeout: 60_000 });
export async function frames(page: Page, n = 4) {
  const f = await page.evaluate(() => window.tumbolia.theatre.frames);
  await page.waitForFunction((x) => window.tumbolia.theatre.frames >= x, f + n, { timeout: 60_000 });
}
export const toy = (page: Page, id: string) => page.locator(`[data-toy="${id}"]`);
export async function tab(page: Page, id: 'play' | 'why' | 'dig' | 'talk', unfold = true) {
  await page.locator(`[data-tab="${id}"]`).click();
  // Controls folded away for beginners are opened, so that tests can reach them.
  if (unfold && id === 'play') await page.evaluate(() => { for (const d of document.querySelectorAll<HTMLDetailsElement>('.panel .more')) d.open = true; });
}
/** Jump at once: slow machines need not watch the flight. */
export const leap = (page: Page, by: number) => page.evaluate((x) => { const t = window.tumbolia.theatre; t.depth += x; t.goal = t.depth; }, by);
/** Tap a point of the scene, given in the chamber's own units. */
export async function tapScene(page: Page, p: readonly [number, number, number]) {
  const at = await page.evaluate((x) => window.tumbolia.theatre.project(x), p); await page.mouse.click(at.x, at.y);
}
/** What the visitor has let go, found and seen. */
export const kept = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tumbolia') ?? '{}') as { lost?: { what: string; from: string }[]; found?: string[]; been?: string[] });
/** A tiny copy of the picture, for telling whether something changed. */
export const thumb = (page: Page) => page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 20; window.tumbolia.theatre.frame(0);
  const g = c.getContext('2d')!; g.drawImage(document.querySelector<HTMLCanvasElement>('#stage')!, 0, 0, 32, 20); return [...g.getImageData(0, 0, 32, 20).data];
});
export const differ = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]!), 0) / a.length;
