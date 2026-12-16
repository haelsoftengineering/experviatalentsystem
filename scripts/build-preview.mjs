// Bundles the feature components into ONE self-contained HTML file for a click-through preview.
// Usage: npm run preview:build  →  preview-dist/index.html
import { build } from 'esbuild';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ALL_MARKETS, PRODUCTS, headTags, marketLinks, pageFile, robots, sitemap } from './seo/markets.mjs';
import { buildNewsroom, loadContent } from './content/newsroom.mjs';
import { buildJobs, loadJobs } from './content/jobs.mjs';

const root = path.resolve(import.meta.dirname, '..');

// International SEO: canonical, hreflang and sitemap URLs must be absolute, so they need the live origin.
// Set SITE_URL (and RECRUITER_URL once recruiter.experviatechnologies.com is live) as build variables in Cloudflare.
const DEFAULT_SITE = 'https://talent.experviatechnologies.com';
const urls = { site: process.env.SITE_URL || DEFAULT_SITE, recruiter: process.env.RECRUITER_URL || '' };
if (!process.env.SITE_URL) console.warn(`SITE_URL is not set; canonical and hreflang URLs use ${DEFAULT_SITE}`);
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
const writeOut = async (rel, content) => {
  const file = path.join(root, 'preview-dist', rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
};
const bundle = async (entry) => {
  const res = await build({
    entryPoints: [path.join(root, entry)],
    bundle: true, write: false, minify: true, format: 'iife', target: 'es2020', jsx: 'automatic',
    outdir: 'out', alias: { '@': path.join(root, 'src'), 'server-only': path.join(root, 'scripts/empty.js') },
    loader: { '.png': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'warning',
  });
  return {
    js: res.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script'),
    css: res.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '',
  };
};
const { js, css } = await bundle('src/preview/main.tsx');
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ETEN Talent Intelligence preview</title>
<meta name="claude:search" content="Clickable preview of the ETEN Talent Intelligence and Career Development platform for Expervia Technologies. A member dashboard, career path navigator across eight technology domains, a skills record that separates self-declared, assessed and evidence-validated levels, development plan with explained recommendations, portfolio, Academy learning, mentorship, Pods and an admin analytics console. Sample data throughout.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body><div id="root"><p style="padding:40px;font-family:system-ui">Loading ETEN Career &amp; Development…</p></div>
<script>${js}</script></body></html>`;
// App lives at /app/; the public home page (landing/template.html) is served at /.
await mkdir(path.join(root, 'preview-dist/app'), { recursive: true });
await writeFile(path.join(root, 'preview-dist/app/index.html'), html);
const logo = (await readFile(path.join(root, 'src/assets/logo-white.png'))).toString('base64');
const template = await readFile(path.join(root, 'landing/template.html'), 'utf8');
// One ETEN home page per market: / (global, x-default), /ng/, /gh/ ...
let landingSize = 0;
for (const m of ALL_MARKETS) {
  const page = fill(template, {
    LOGO: logo, APP: '/app/', RECRUITER: `/recruiter/${m.path}`, LANG: m.hreflang,
    SEO_HEAD: headTags('eten', m, urls), EYEBROW: PRODUCTS.eten.eyebrow(m), MARKETS: marketLinks('eten', m, urls),
  });
  await writeOut(pageFile('eten', m), page);
  landingSize = page.length;
}

// Expervia Recruiter: its own product at /recruiter/ (later recruiter.experviatechnologies.com).
const rc = await bundle('src/preview/recruiter.tsx');
const rcBase = urls.recruiter ? '/' : '/recruiter/';
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// One Recruiter home page per market: /recruiter/ (global, x-default), /recruiter/ng/ ... The app uses hash routes,
// so the same bundle works under every folder. The #root fallback is crawlable text that React replaces on load.
let rcHtml = '';
for (const m of ALL_MARKETS) {
  const P = PRODUCTS.recruiter;
  rcHtml = `<!DOCTYPE html>
<html lang="${m.hreflang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headTags('recruiter', m, urls)}
<meta name="claude:search" content="Preview of Expervia Recruiter, a recruitment platform and managed recruitment service from Expervia Technologies powered by ETEN Talent Intelligence. Public homepage with employer, candidate and consultant entry points, published vacancies, recruitment services request form, and employer, candidate and consultant dashboards with an applicant tracking pipeline, consent-based talent discovery and explainable skills matching. Sample data throughout.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${rc.css}</style>
<script>window.__EXPERVIA_MARKET__=${JSON.stringify({ code: m.code, name: m.countryCode ? m.name : 'Across Africa' })};window.__EXPERVIA_RECRUITER_BASE__=${JSON.stringify(rcBase)}</script></head>
<body><div id="root"><main style="padding:40px;font-family:system-ui;max-width:52em">
<p>${esc(P.eyebrow(m))}</p>
<h1>Find the Right Talent. Build Better Teams.</h1>
<p>${esc(P.description(m))}</p>
<p><a href="${rcBase}jobs/">Explore opportunities</a> · <a href="#employers">For employers</a> · <a href="#candidates">For candidates</a> · <a href="#services">Recruitment services</a> · <a href="${rcBase}blog/">Blog</a> · <a href="${rcBase}press/">Press</a></p>
<nav aria-label="Choose your country">Expervia Recruiter in your country: ${marketLinks('recruiter', m, urls)}</nav>
</main></div>
<script>${rc.js}</script></body></html>`;
  await writeOut(pageFile('recruiter', m), rcHtml);
}
// Blog and Press for both products: static article pages from content/, RSS feeds and sitemap entries.
// Posts marked `draft: true` are only built when SHOW_DRAFTS=1 (for reviewing them before publishing).
const showDrafts = process.env.SHOW_DRAFTS === '1';
const content = await loadContent(path.join(root, 'content'), { includeDrafts: showDrafts });
const news = buildNewsroom(content, { urls, assets: '/assets/', year: new Date().getFullYear() });
for (const f of news.files) await writeOut(f.file, f.content);
for (const logoFile of ['logo-white.png', 'logo-color.png']) await writeOut(`assets/${logoFile}`, await readFile(path.join(root, 'src/assets', logoFile)));
// Skill badges: LinkedIn preview images for /verify/<id> pages (rendered by scripts/badges/render-og.mjs).
for (const f of (await readdir(path.join(root, 'src/assets/badges'))).filter((n) => n.endsWith('.jpg'))) await writeOut(`badges/${f}`, await readFile(path.join(root, 'src/assets/badges', f)));
const count = (p, k) => content[p][k].length;
console.log(`Blog & Press: ETEN ${count('eten', 'blog')} posts / ${count('eten', 'press')} releases, Recruiter ${count('recruiter', 'blog')} posts / ${count('recruiter', 'press')} releases${showDrafts ? ' (drafts included)' : ''}`);
// Recruiter vacancies for Google's job search: content/recruiter/jobs/*.md → /recruiter/jobs/ with JobPosting markup.
// Vacancies past their closing date are dropped, so a rebuild removes them (see content/recruiter/jobs/README.md).
const today = new Date().toISOString().slice(0, 10);
const jobs = await loadJobs(path.join(root, 'content/recruiter/jobs'), { today, includeDrafts: showDrafts });
const jobPages = buildJobs(jobs.open, { urls, assets: '/assets/', year: new Date().getFullYear() });
for (const f of jobPages.files) await writeOut(f.file, f.content);
console.log(`Jobs: ${jobs.open.length} open ${jobs.open.length === 1 ? 'vacancy' : 'vacancies'} with JobPosting markup${jobs.closed.length ? `, ${jobs.closed.length} closed and left out` : ''}`);
await writeOut('sitemap.xml', sitemap(urls, today, [...news.sitemap, ...jobPages.sitemap]));
await writeOut('robots.txt', robots(urls));
console.log(`International SEO: ${ALL_MARKETS.length} markets × 2 products, sitemap.xml, robots.txt (origin ${urls.site})`);
console.log('preview-dist/recruiter/index.html (recruiter)', (rcHtml.length / 1024).toFixed(0) + ' KB');
console.log('preview-dist/index.html (home)', (landingSize / 1024).toFixed(0) + ' KB');
console.log('preview-dist/app/index.html (app)', (html.length / 1024).toFixed(0) + ' KB');
