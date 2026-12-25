// How heavy each chamber is, and how much it flickers. URL=... Q=medium node scripts/measure.mjs [ids]
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const { URL = 'http://localhost:4173', Q = 'medium' } = process.env, own = '/opt/pw-browsers/chromium';
const ids = process.argv.length > 2 ? process.argv.slice(2) : readdirSync('src/content/chambers').map((f) => f.replace('.ts', ''));
const b = await chromium.launch({ executablePath: existsSync(own) ? own : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) {
  const p = await b.newPage({ viewport: { width: 480, height: 300 } });
  await p.goto(`${URL}/?q=${Q}&in#/${id}`); await p.waitForFunction(() => window.tumbolia?.theatre.ready && window.tumbolia.theatre.frames > 3, null, { timeout: 40000 });
  console.log(id.padEnd(10), JSON.stringify(await p.evaluate(async () => {
    const t = window.tumbolia.theatre, i = t.renderer.info; i.autoReset = false; i.reset(); t.frame(1 / 60); const out = { triangles: i.render.triangles, calls: i.render.calls, geometries: i.memory.geometries, textures: i.memory.textures };
    // Script time alone, with a sixtieth of a second passing each time.
    const s = performance.now(); for (const _ of Array(10)) t.here?.update?.(1 / 60, performance.now() / 1000, true); out.updateMs = +((performance.now() - s) / 10).toFixed(2);
    // General flash, as WCAG 2.3.1 counts it: pairs of opposing brightness changes of 10% or more, in any tenth of the picture.
    const c = document.createElement('canvas'); c.width = 10; c.height = 6; const g = c.getContext('2d', { willReadFrequently: true }), s2 = document.createElement('canvas'), last = new Float32Array(60), way = new Int8Array(60), turns = new Int16Array(60), n = 60;
    const lin = (x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    for (let f = 0; f < n; f++) { t.frame(1 / 20); { s2.width = 80; s2.height = 48; const h = s2.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(t.renderer.domElement, 0, 0, 80, 48); g.imageSmoothingQuality = 'high'; g.drawImage(s2, 0, 0, 10, 6); } const d = g.getImageData(0, 0, 10, 6).data;
      for (let k = 0; k < 60; k++) { const L = 0.2126 * lin(d[k * 4]) + 0.7152 * lin(d[k * 4 + 1]) + 0.0722 * lin(d[k * 4 + 2]); if (!f) last[k] = L; else if (Math.abs(L - last[k]) >= 0.1) { const w = Math.sign(L - last[k]); if (w !== way[k]) { turns[k]++; way[k] = w; } last[k] = L; } else if (Math.sign(L - last[k]) === way[k]) last[k] = L; } }
    out.flashesPerSecond = +(Math.max(...turns) / 2 / (n / 20)).toFixed(2); return out;
  }))); await p.close();
}
await b.close();
