// Renders the eight LinkedIn preview images for skill badges (4 levels × 2 verification routes) to
// src/assets/badges/og-l<level>-<assessed|validated>.jpg. Run after changing ogSvg() in src/lib/badgeArt.ts:
//   node scripts/badges/render-og.mjs
// Needs Playwright with Chromium (not a project dependency; the PNGs are committed, so builds don't need it).
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

// require() so a globally installed Playwright works too (NODE_PATH=$(npm root -g)).
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(import.meta.dirname, '../..');
const out = await build({
  entryPoints: [path.join(root, 'src/lib/badgeArt.ts')], bundle: true, write: false, format: 'esm', platform: 'neutral',
  alias: { '@': path.join(root, 'src') }, logLevel: 'warning',
});
const { ogSvg } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const dir = path.join(root, 'src/assets/badges');
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 627 }, deviceScaleFactor: 1 });
for (const level of [1, 2, 3, 4]) {
  for (const [p, name] of [['formally_assessed', 'assessed'], ['evidence_validated', 'validated']]) {
    await page.setContent(`<!DOCTYPE html><html><head><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"><style>body{margin:0}</style></head><body>${ogSvg(level, p)}</body></html>`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(dir, `og-l${level}-${name}.jpg`), type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 1200, height: 627 } });
  }
}
await browser.close();
console.log('Wrote 8 badge preview images (JPEG) to src/assets/badges/');
