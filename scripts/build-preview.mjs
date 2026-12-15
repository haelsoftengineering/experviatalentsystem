// Bundles the feature components into ONE self-contained HTML file for a click-through preview.
// Usage: npm run preview:build  →  preview-dist/index.html
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const res = await build({
  entryPoints: [path.join(root, 'src/preview/main.tsx')],
  bundle: true, write: false, minify: true, format: 'iife', target: 'es2020', jsx: 'automatic',
  outdir: 'out', alias: { '@': path.join(root, 'src'), 'server-only': path.join(root, 'scripts/empty.js') },
  loader: { '.png': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});
const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text;
const css = res.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ETEN Talent Intelligence preview</title>
<meta name="claude:search" content="Clickable preview of the ETEN Talent Intelligence and Career Development platform for Expervia Technologies. A member dashboard, career path navigator across eight technology domains, a skills record that separates self-declared, assessed and evidence-validated levels, development plan with explained recommendations, portfolio, Academy learning, mentorship, Pods and an admin analytics console. Sample data throughout.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body><div id="root"><p style="padding:40px;font-family:system-ui">Loading ETEN Career &amp; Development…</p></div>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
await mkdir(path.join(root, 'preview-dist'), { recursive: true });
await writeFile(path.join(root, 'preview-dist/index.html'), html);
console.log('preview-dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
