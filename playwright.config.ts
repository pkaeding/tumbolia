import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
/** Use the machine's own Chromium when it has one here. */
const chromium = '/opt/pw-browsers/chromium';
/** Set E2E_PORT to run beside another checkout. */
const port = Number(process.env.E2E_PORT ?? 4191);
export default defineConfig({
  testDir: 'e2e',
  timeout: 300_000,
  workers: 2,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`, viewport: { width: 1280, height: 800 },
    launchOptions: { ...(existsSync(chromium) ? { executablePath: chromium } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${port} --strictPort --bypass-lock`, port, reuseExistingServer: false },
});
