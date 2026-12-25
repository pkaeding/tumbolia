// Pictures of the site, for looking at. URL=... OUT=dir Q=low SIZE=1280x800 node scripts/shots.mjs rising rising@0.9 rising+play
// `id@u` stands at u along the way in (home is 0.45). `id+tab` opens a tab. BARE=1 hides the words.
import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const { URL = 'http://localhost:4173', OUT = 'screenshots', Q = 'medium', SIZE = '1280x800', BARE, WAIT = '600' } = process.env;
const [width, height] = SIZE.split('x').map(Number);
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(process.argv.slice(2).map(async (what) => {
  const [, id, u, tab] = what.match(/^([a-z]+)(?:@([\d.]+))?(?:\+(\w+))?$/), p = await b.newPage({ viewport: { width, height } });
  p.on('pageerror', (e) => { console.log(what, 'ERROR', e.stack); process.exit(1); }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(what, m.text().slice(0, 600)));
  await p.goto(`${URL}/?q=${Q}&in#/${id}`);
  await p.waitForFunction(() => window.tumbolia?.theatre.ready && window.tumbolia.theatre.frames > 4, null, { timeout: 40000 });
  if (u) await p.evaluate((x) => { const t = window.tumbolia.theatre; t.depth = t.goal = Math.floor(t.depth) + x; }, Number(u));
  if (tab) await p.click(`[data-tab=${tab}]`);
  if (BARE) await p.evaluate(() => document.body.classList.add('bare'));
  await p.waitForTimeout(Number(WAIT)); const f = await p.evaluate(() => window.tumbolia.theatre.frames);
  await p.waitForFunction((n) => window.tumbolia.theatre.frames > n + 3, f, { timeout: 40000 });
  const file = `${OUT}/${what.replace(/[@+]/g, '-')}.png`; await p.screenshot({ path: file }); console.log(file); await p.close();
}));
await b.close();
