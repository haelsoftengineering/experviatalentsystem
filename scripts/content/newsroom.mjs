// Blog and Press pages for ETEN Talent Intelligence and Expervia Recruiter.
//
// Articles are Markdown files in content/<product>/<kind>/<slug>.md (product: eten | recruiter, kind: blog | press).
// The build turns them into static, crawlable HTML pages, an RSS feed per section and sitemap entries:
//
//   ETEN Talent:  /blog/  /blog/<slug>/  /press/  /press/<slug>/  /blog/feed.xml  /press/feed.xml
//   Recruiter:    /recruiter/blog/  /recruiter/blog/<slug>/  /recruiter/press/ ...
//
// See content/README.md for how to write and publish a post.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml as esc, parseFrontMatter, plainText, readingMinutes, renderMarkdown } from './markdown.mjs';

export const KINDS = ['blog', 'press'];
export const NEWS_PRODUCTS = ['eten', 'recruiter'];

const ORG_ID = 'https://experviatechnologies.com/#organization';
const MEDIA = { email: 'info@experviatechnologies.com', phone: '+234 907 224 1432', tel: '+2349072241432' };
const ABOUT_EXPERVIA = 'Expervia Technologies is a Lagos-based technology company empowering Africa\'s digital future through strategic innovation, enterprise technology and security-first managed services. It is a Microsoft AI Cloud Partner, a Microsoft Cloud Solutions Partner and a Huawei Enterprise Partner, and runs the Expervia Technology Experts Network (ETEN), Expervia Academy and Expervia Recruiter.';

/** Per-product look, names and links. `base` is the product's root path on its own host. */
export const THEMES = {
  eten: {
    site: 'ETEN Career & Development', short: 'ETEN', label: 'ETEN',
    deep: '#110263', deep2: '#1b0c7c', accent: '#ffe58a', accentInk: '#110263', brand: '#4a16c4', soft: '#f1ecfd', glow: 'rgba(106,60,224,.55)',
    blog: { title: 'ETEN Blog', lead: 'Career guidance, skills advice and stories from the Expervia Technology Experts Network, for technology professionals across Africa.' },
    press: { title: 'ETEN Press Room', lead: 'News and announcements about ETEN Career & Development and the Expervia Technology Experts Network.' },
    nav: (b) => [['Home', b], ['How it works', `${b}#how`], ['Career paths', `${b}#paths`]],
    cta: { title: 'Your next role starts with a clear map', text: 'Set up your development profile in minutes and get your first recommendations today.', label: 'Join ETEN', href: '/app/#career' },
  },
  recruiter: {
    site: 'Expervia Recruiter', short: 'Recruiter', label: 'Recruiter',
    deep: '#0a0640', deep2: '#110263', accent: '#3be8b8', accentInk: '#0a0640', brand: '#087f66', soft: '#e2f6f0', glow: 'rgba(59,232,184,.22)',
    blog: { title: 'Expervia Recruiter Blog', lead: 'Hiring guides, talent market insight and product news for employers, candidates and recruitment teams across Africa.' },
    press: { title: 'Expervia Recruiter Press Room', lead: 'News and announcements about Expervia Recruiter and Expervia\'s managed recruitment services.' },
    nav: (b) => [['Home', b], ['For Employers', `${b}#employers`], ['For Candidates', `${b}#candidates`], ['Find Jobs', `${b}jobs/`]],
    cta: { title: 'Find the right talent. Build better teams.', text: 'Publish vacancies, run your hiring pipeline and discover skills-validated professionals.', label: 'Get started', href: null },
  },
};

const trim = (u) => u.replace(/\/+$/, '');

/** Root path of a product on the host that serves it: '/' for ETEN, '/recruiter/' (or '/' on its own subdomain). */
export const productBase = (product, urls) => (product === 'recruiter' && !urls.recruiter ? '/recruiter/' : '/');

/** Absolute URL of a path inside a product (rel has no leading slash). */
export function productUrl(product, rel, urls) {
  if (product === 'recruiter' && urls.recruiter) return `${trim(urls.recruiter)}/${rel}`;
  return `${trim(urls.site)}${productBase(product, urls)}${rel}`;
}

/** Output file of a path inside a product, relative to preview-dist/. */
export const productFile = (product, rel) => `${product === 'recruiter' ? 'recruiter/' : ''}${rel}`;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const formatDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * Read and validate every article. Drafts (`draft: true`) are left out unless `includeDrafts`.
 * Returns { eten: { blog: [...], press: [...] }, recruiter: {...} }, newest first.
 */
export async function loadContent(contentDir, { includeDrafts = false } = {}) {
  const all = {};
  for (const product of NEWS_PRODUCTS) {
    all[product] = {};
    for (const kind of KINDS) {
      const dir = path.join(contentDir, product, kind);
      const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.md')).sort();
      const posts = [];
      for (const file of files) posts.push(parsePost(await readFile(path.join(dir, file), 'utf8'), `${product}/${kind}/${file}`, kind));
      const slugs = new Set();
      for (const p of posts) {
        if (slugs.has(p.slug)) throw new Error(`content/${product}/${kind}: two posts use the slug "${p.slug}"`);
        slugs.add(p.slug);
      }
      all[product][kind] = posts.filter((p) => includeDrafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    }
  }
  return all;
}

/** Parse one Markdown file into a post. `where` names the file in error messages. */
export function parsePost(src, where, kind = 'blog') {
  const { data, body } = parseFrontMatter(src);
  for (const k of ['title', 'date', 'summary']) if (!data[k]) throw new Error(`${where}: front matter needs "${k}"`);
  if (!DATE_RE.test(data.date) || Number.isNaN(Date.parse(data.date))) throw new Error(`${where}: date must be YYYY-MM-DD, got "${data.date}"`);
  const file = where.split('/').pop().replace(/\.md$/, '');
  const slug = String(data.slug || file.replace(/^\d{4}-\d{2}-\d{2}-/, '')).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`${where}: slug "${slug}" must be lowercase words joined by hyphens`);
  return {
    slug, kind, body,
    title: data.title, date: data.date, summary: data.summary,
    updated: data.updated && DATE_RE.test(data.updated) ? data.updated : null,
    author: data.author || 'Expervia Technologies',
    category: data.category || (kind === 'press' ? 'Announcement' : 'Insights'),
    tags: data.tags || [],
    location: data.location || 'Lagos, Nigeria',
    draft: data.draft === true,
    minutes: readingMinutes(body),
    html: renderMarkdown(body),
  };
}

// ---------------------------------------------------------------------------------------------
// Page parts

export const ICON = {
  arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  rss: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.4" fill="currentColor"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
};

function css(t) {
  return `:root{color-scheme:light;--deep:${t.deep};--deep2:${t.deep2};--accent:${t.accent};--accent-ink:${t.accentInk};--brand:${t.brand};--soft:${t.soft};--glow:${t.glow};--ink:#17122e;--ink2:#4a4566;--muted:#6c6788;--line:#e4e0f0;--bg:#f7f6fb}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:#fff;color:var(--ink);font:16.5px/1.6 'Plus Jakarta Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
a{color:inherit;text-decoration:none}
h1,h2,h3{margin:0;line-height:1.12;letter-spacing:-.02em}
p{margin:0}
.wrap{max-width:1180px;margin:0 auto;padding-inline:clamp(16px,4vw,40px)}
:focus-visible{outline:3px solid var(--brand);outline-offset:3px;border-radius:6px}
.skip{position:absolute;left:-9999px}.skip:focus{left:12px;top:12px;z-index:99;background:#fff;color:var(--deep);padding:8px 12px;border-radius:8px}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:11px 20px;border-radius:12px;font-weight:700;font-size:15px;white-space:nowrap}
.btn-accent{background:var(--accent);color:var(--accent-ink)}.btn-accent:hover{filter:brightness(.95)}
.btn-line{border:1.5px solid rgba(255,255,255,.4);color:#fff}.btn-line:hover{border-color:#fff}
/* header */
.top{background:var(--deep);color:#fff;position:sticky;top:0;z-index:10;border-bottom:1px solid rgba(255,255,255,.06)}
.top .wrap{display:flex;align-items:center;gap:22px;height:70px}
.logo{display:flex;align-items:center;gap:12px;flex:none}
.logo img{height:28px;width:auto;display:block}
.logo span{display:inline-flex;align-items:center;gap:8px;border-left:1px solid rgba(255,255,255,.25);padding-left:12px;font-weight:800;color:var(--accent);font-size:17px}
.logo .dot{width:10px;height:10px;border-radius:3px;background:var(--accent);transform:rotate(45deg)}
.top .mainnav{display:flex;gap:2px;flex:1;justify-content:center}
.top .mainnav a{padding:8px 12px;border-radius:8px;font-weight:600;font-size:14.5px;color:rgba(255,255,255,.78)}
.top .mainnav a:hover,.top .mainnav a[aria-current]{color:#fff;background:rgba(255,255,255,.09)}
.top .btn{min-height:40px;padding:8px 16px;font-size:14px}
@media(max-width:480px){.logo span{display:none}}
.subnav{display:none;gap:6px;overflow-x:auto;padding:0 clamp(16px,4vw,40px) 12px;background:var(--deep)}
.subnav a{flex:none;padding:6px 12px;border-radius:999px;font-size:13.5px;font-weight:600;color:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.18)}
.subnav a[aria-current]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
@media(max-width:900px){.top .mainnav{display:none}.top .wrap{justify-content:space-between}.subnav{display:flex}}
/* hero */
.hero{background:var(--deep);color:#fff;position:relative;overflow:hidden;padding-block:clamp(44px,6vw,80px) clamp(48px,6vw,84px)}
.hero:before{content:'';position:absolute;inset:auto -10% -60% 40%;height:120%;background:radial-gradient(closest-side,var(--glow),transparent);pointer-events:none}
.hero .wrap{position:relative}
.eyebrow{display:inline-flex;gap:8px;align-items:center;font-weight:700;font-size:13.5px;color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);background:color-mix(in srgb,var(--accent) 10%,transparent);padding:5px 12px;border-radius:999px;margin-bottom:18px}
.hero h1{font-size:clamp(34px,4.8vw,56px);font-weight:800;max-width:18em}
.hero .lead{font-size:clamp(17px,1.5vw,19px);color:rgba(255,255,255,.8);margin-top:16px;max-width:40em}
.hero .tools{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:24px;font-size:14px}
.hero .tools a{display:inline-flex;gap:6px;align-items:center;color:rgba(255,255,255,.78);font-weight:600}
.hero .tools a:hover{color:var(--accent)}
/* filters */
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:28px}
.filters[hidden]{display:none}
.chip{font:inherit;font-size:14px;font-weight:600;padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink2);cursor:pointer}
.chip:hover{border-color:var(--brand);color:var(--brand)}
.chip[aria-pressed=true]{background:var(--deep);border-color:var(--deep);color:#fff}
/* cards */
main section{padding-block:clamp(40px,6vw,72px)}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
@media(max-width:960px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.grid{grid-template-columns:minmax(0,1fr)}}
.card{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:20px;overflow:hidden;background:#fff;transition:transform .18s,box-shadow .18s}
.card:hover{transform:translateY(-3px);box-shadow:0 16px 36px rgba(17,2,99,.1)}
.card[hidden]{display:none}
.cover{aspect-ratio:16/8;position:relative;overflow:hidden;background:radial-gradient(120% 100% at 100% 0%,var(--brand),var(--deep));color:#fff;padding:18px;display:flex;align-items:flex-end}
.cover:after{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(200deg,#000,transparent 75%)}
.cover b{position:relative;z-index:1;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
.cover i{position:absolute;right:-14px;top:-30px;font:800 150px/1 'Plus Jakarta Sans',sans-serif;font-style:normal;color:rgba(255,255,255,.08)}
.card .body{padding:20px 22px 22px;display:flex;flex-direction:column;gap:10px;flex:1}
.meta{font-size:13px;color:var(--muted);display:flex;gap:6px;flex-wrap:wrap}
.card h2,.card h3{font-size:20px;color:var(--deep);line-height:1.25}
.card p{color:var(--ink2);font-size:15px}
.more{margin-top:auto;padding-top:6px;display:inline-flex;gap:6px;align-items:center;font-weight:700;font-size:14.5px;color:var(--brand)}
.feature{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);margin-bottom:22px}
.feature .cover{aspect-ratio:auto;min-height:280px}
.feature .body{padding:clamp(22px,3vw,36px);justify-content:center}
.feature h2{font-size:clamp(24px,2.6vw,32px)}
.feature p{font-size:16.5px}
@media(max-width:760px){.feature{grid-template-columns:minmax(0,1fr)}.feature .cover{min-height:180px}}
.empty{border:1px dashed var(--line);border-radius:20px;padding:40px;text-align:center;color:var(--ink2);background:var(--bg)}
.empty h2{color:var(--deep);font-size:22px;margin-bottom:8px}
/* press list */
.press{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:clamp(28px,4vw,48px);align-items:start}
@media(max-width:960px){.press{grid-template-columns:minmax(0,1fr)}}
.releases{display:grid;gap:0;border-top:1px solid var(--line)}
.rel{display:grid;grid-template-columns:150px minmax(0,1fr);gap:20px;padding:24px 4px;border-bottom:1px solid var(--line)}
.rel time{font-weight:700;color:var(--brand);font-size:14px}
.rel h2{font-size:21px;color:var(--deep);line-height:1.3}
.rel h2 a:hover{text-decoration:underline;text-underline-offset:4px}
.rel p{color:var(--ink2);margin-top:8px;font-size:15px}
.rel .more{margin-top:10px}
@media(max-width:600px){.rel{grid-template-columns:minmax(0,1fr);gap:6px}}
.side{display:grid;gap:18px;position:sticky;top:90px}
.box{border:1px solid var(--line);border-radius:18px;padding:22px;background:var(--bg)}
.box h3{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--deep);margin-bottom:12px}
.box p{font-size:14.5px;color:var(--ink2)}
.box a.c{display:flex;gap:10px;align-items:center;font-weight:600;color:var(--deep);margin-top:10px;font-size:14.5px;word-break:break-word}
.box a.c:hover{color:var(--brand)}
.kit{display:grid;gap:8px;margin-top:4px}
.kit a{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:14px;font-weight:600}
.kit a:hover{border-color:var(--brand);color:var(--brand)}
.kit small{color:var(--muted);font-weight:500}
/* article */
.crumbs{font-size:13.5px;color:rgba(255,255,255,.7);display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
.crumbs a:hover{color:var(--accent)}
.art-hero h1{font-size:clamp(30px,4.2vw,50px);max-width:20em}
.art-hero .meta{color:rgba(255,255,255,.72);margin-top:18px;font-size:14.5px}
.art{display:grid;grid-template-columns:minmax(0,720px) 260px;gap:clamp(28px,5vw,72px);justify-content:center}
@media(max-width:1000px){.art{grid-template-columns:minmax(0,720px)}}
.prose{font-size:18px;line-height:1.75;color:#29233f}
.prose>*+*{margin-top:1.1em}
.prose h2{font-size:clamp(24px,2.4vw,29px);color:var(--deep);margin-top:1.8em;line-height:1.25}
.prose h3{font-size:21px;color:var(--deep);margin-top:1.5em}
.prose a{color:var(--brand);text-decoration:underline;text-underline-offset:3px}
.prose ul,.prose ol{padding-left:1.3em}.prose li+li{margin-top:.45em}
.prose blockquote{margin:1.6em 0;padding:4px 0 4px 22px;border-left:4px solid var(--accent);color:var(--deep);font-size:20px;font-weight:600}
.prose code{background:var(--bg);border:1px solid var(--line);padding:1px 6px;border-radius:6px;font-size:.88em}
.prose hr{border:0;border-top:1px solid var(--line);margin:2em 0}
.prose .dateline{font-weight:700;color:var(--deep)}
.summary{font-size:20px;line-height:1.6;color:var(--ink2);padding-bottom:22px;border-bottom:1px solid var(--line);margin-bottom:26px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin-top:32px}
.tags span{font-size:13px;font-weight:600;padding:4px 11px;border-radius:999px;background:var(--soft);color:var(--deep)}
.aside{display:grid;gap:18px;align-content:start;position:sticky;top:90px}
@media(max-width:1000px){.aside{position:static}}
.share{display:flex;gap:8px;flex-wrap:wrap}
.share a{font-size:13.5px;font-weight:700;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--deep)}
.share a:hover{border-color:var(--brand);color:var(--brand)}
.boiler{margin-top:40px;padding:24px;border-radius:18px;background:var(--bg);border:1px solid var(--line)}
.boiler h2{font-size:17px!important;margin:0 0 8px!important;letter-spacing:0}
.boiler p{font-size:15.5px;line-height:1.65;color:var(--ink2)}
.boiler+.boiler{margin-top:14px}
.back{display:inline-flex;gap:8px;align-items:center;font-weight:700;color:var(--brand);margin-top:36px}
.related{background:var(--bg)}
.related h2.sec{font-size:clamp(24px,2.6vw,32px);color:var(--deep);margin-bottom:24px}
/* cta + footer */
.cta{background:var(--brand);color:#fff;text-align:center}
.cta h2{font-size:clamp(28px,3.6vw,42px);font-weight:800}
.cta p{margin:14px auto 0;max-width:36em;font-size:17.5px;color:rgba(255,255,255,.86)}
.cta .btn{margin-top:26px}
footer{background:var(--deep);color:rgba(255,255,255,.72);font-size:14px;padding-block:48px 28px}
footer a:hover{color:var(--accent)}
.ft{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(3,minmax(0,1fr));gap:32px}
@media(max-width:860px){.ft{grid-template-columns:repeat(2,minmax(0,1fr))}.ft>div:first-child{grid-column:1/-1}}
.ft p{max-width:32em;margin-top:14px}
.ft h4{color:#fff;font-size:12.5px;letter-spacing:.12em;text-transform:uppercase;margin:0 0 12px}
.ft ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.ft-base{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:32px;padding-top:18px;border-top:1px solid rgba(255,255,255,.12);font-size:13px}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
}

function header(product, kind, ctx) {
  const t = THEMES[product];
  const b = productBase(product, ctx.urls);
  const links = [...t.nav(b), ['Blog', `${b}blog/`], ['Press', `${b}press/`]];
  const cur = (label) => (label.toLowerCase().split(' ').pop() === kind ? ' aria-current="page"' : '');
  const mark = product === 'recruiter' ? '<span><i class="dot" aria-hidden="true"></i>Recruiter</span>' : '<span>ETEN</span>';
  const cta = product === 'recruiter' ? ['Get started', `${b}#sign-in`] : [t.cta.label, t.cta.href];
  return `<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap">
    <a class="logo" href="${b}" aria-label="${esc(t.site)} home"><img src="${ctx.assets}logo-white.png" alt="Expervia Technologies" width="114" height="28">${mark}</a>
    <nav class="mainnav" aria-label="Main">${links.map(([l, h]) => `<a href="${esc(h)}"${cur(l)}>${l}</a>`).join('')}</nav>
    <a class="btn btn-accent" href="${esc(cta[1])}">${cta[0]}</a>
  </div>
  <nav class="subnav" aria-label="Main (mobile)">${links.filter(([l]) => ['Home', 'Find Jobs', 'Blog', 'Press'].includes(l)).map(([l, h]) => `<a href="${esc(h)}"${cur(l)}>${l}</a>`).join('')}</nav>
</header>`;
}

function footer(product, ctx) {
  const t = THEMES[product];
  const b = productBase(product, ctx.urls);
  const other = product === 'eten'
    ? ['Expervia Recruiter', ctx.urls.recruiter ? `${trim(ctx.urls.recruiter)}/` : '/recruiter/']
    : ['ETEN Talent Intelligence', ctx.urls.recruiter ? `${trim(ctx.urls.site)}/` : '/'];
  const M = 'https://experviatechnologies.com';
  const col = (title, items) => `<div><h4>${title}</h4><ul>${items.map(([l, h, ext]) => `<li><a href="${esc(h)}"${ext ? ' rel="noopener"' : ''}>${l}</a></li>`).join('')}</ul></div>`;
  return `<footer>
  <div class="wrap">
    <div class="ft">
      <div><a class="logo" href="${b}"><img src="${ctx.assets}logo-white.png" alt="Expervia Technologies" width="114" height="28">${product === 'recruiter' ? '<span><i class="dot" aria-hidden="true"></i>Recruiter</span>' : '<span>ETEN</span>'}</a>
        <p>Empowering Africa's digital future through strategic innovation, enterprise technology and security-first managed services.</p></div>
      ${col(esc(t.site), [['Home', b], ...(product === 'recruiter' ? [['Jobs', `${b}jobs/`]] : []), ['Blog', `${b}blog/`], ['Press', `${b}press/`], [other[0], other[1]]])}
      ${col('Company', [['About Us', `${M}/about`, 1], ['Where We Work', `${M}/africa`, 1], ['Events', `${M}/events`, 1], ['Contact', `${M}/contact`, 1]])}
      ${col('Media', [['Press enquiries', `mailto:${MEDIA.email}`], [MEDIA.phone, `tel:${MEDIA.tel}`], ['Blog RSS feed', `${b}blog/feed.xml`], ['Press RSS feed', `${b}press/feed.xml`]])}
    </div>
    <div class="ft-base"><span>© ${ctx.year} Expervia Technologies. ETEN is an initiative of Expervia Technologies.</span><span>Lagos, Nigeria</span></div>
  </div>
</footer>`;
}

/** A full page in the product's Blog and Press look. Also used by the Recruiter job pages (scripts/content/jobs.mjs). */
export function page({ product, kind, ctx, title, description, canonical, ogType = 'website', jsonLd, body, extraHead = '', extraCss = '' }) {
  const t = THEMES[product];
  const b = productBase(product, ctx.urls);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${KINDS.includes(kind) ? `<link rel="alternate" type="application/rss+xml" title="${esc(t[kind].title)}" href="${esc(productUrl(product, `${kind}/feed.xml`, ctx.urls))}">\n` : ''}<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(t.site)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary">
${extraHead}<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css(t)}${extraCss}</style>
</head>
<body>
${header(product, kind, ctx)}
<main id="main">
${body}
<section class="cta"><div class="wrap"><h2>${esc(t.cta.title)}</h2><p>${esc(t.cta.text)}</p><a class="btn btn-accent" href="${esc(t.cta.href ?? `${b}#sign-in`)}">${esc(t.cta.label)} ${ICON.arrow}</a></div></section>
</main>
${footer(product, ctx)}
</body>
</html>
`;
}

export const breadcrumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

const cover = (post) => `<div class="cover" aria-hidden="true"><i>${esc(post.category.charAt(0))}</i><b>${esc(post.category)}</b></div>`;
const metaLine = (post) => `<time datetime="${post.date}">${formatDate(post.date)}</time><span aria-hidden="true">·</span><span>${post.minutes} min read</span>`;

function card(post, href, { feature = false, h = 'h2' } = {}) {
  return `<article class="card${feature ? ' feature' : ''}" data-cat="${esc(post.category)}">
  ${cover(post)}
  <div class="body">
    <div class="meta">${metaLine(post)}</div>
    <${h}><a href="${esc(href)}">${esc(post.title)}</a></${h}>
    <p>${esc(post.summary)}</p>
    <a class="more" href="${esc(href)}" aria-hidden="true" tabindex="-1">Read ${post.kind === 'press' ? 'release' : 'article'} ${ICON.arrow}</a>
  </div>
</article>`;
}

/** Blog or Press index page. */
export function renderIndex(product, kind, posts, ctx) {
  const t = THEMES[product];
  const b = productBase(product, ctx.urls);
  const canonical = productUrl(product, `${kind}/`, ctx.urls);
  const href = (p) => `${b}${kind}/${p.slug}/`;
  const title = `${t[kind].title} · ${t.site}`;
  const hero = `<section class="hero"><div class="wrap">
  <span class="eyebrow">${kind === 'blog' ? 'Blog' : 'Press &amp; media'} · ${esc(t.site)}</span>
  <h1>${kind === 'blog' ? (product === 'eten' ? 'Ideas for building a technology career' : 'Insights on hiring and talent') : 'News and announcements'}</h1>
  <p class="lead">${esc(t[kind].lead)}</p>
  <div class="tools"><a href="${b}${kind}/feed.xml">${ICON.rss} RSS feed</a>${kind === 'press' ? `<a href="mailto:${MEDIA.email}">${ICON.mail} ${MEDIA.email}</a>` : `<a href="${b}press/">Press room ${ICON.arrow}</a>`}</div>
</div></section>`;
  let body;
  if (kind === 'blog') {
    const cats = [...new Set(posts.map((p) => p.category))];
    const list = posts.length
      ? `${cats.length > 1 ? `<div class="filters" role="group" aria-label="Filter by topic" hidden><button class="chip" type="button" aria-pressed="true" data-f="">All topics</button>${cats.map((c) => `<button class="chip" type="button" aria-pressed="false" data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
${card(posts[0], href(posts[0]), { feature: true })}
<div class="grid">${posts.slice(1).map((p) => card(p, href(p), { h: 'h3' })).join('\n')}</div>
<script>(()=>{const f=document.querySelector('.filters');if(!f)return;f.hidden=false;const cards=[...document.querySelectorAll('.card')];f.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;f.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));cards.forEach(c=>{c.hidden=!!b.dataset.f&&c.dataset.cat!==b.dataset.f})})})()</script>`
      : `<div class="empty"><h2>New articles are on the way</h2><p>Check back soon, or follow the <a href="${b}blog/feed.xml">RSS feed</a>.</p></div>`;
    body = `${hero}<section><div class="wrap">${list}</div></section>`;
  } else {
    const list = posts.length
      ? `<div class="releases">${posts.map((p) => `<article class="rel"><time datetime="${p.date}">${formatDate(p.date)}</time><div><h2><a href="${esc(href(p))}">${esc(p.title)}</a></h2><p>${esc(p.summary)}</p><a class="more" href="${esc(href(p))}" aria-hidden="true" tabindex="-1">Read release ${ICON.arrow}</a></div></article>`).join('')}</div>`
      : `<div class="empty"><h2>No press releases yet</h2><p>Our first announcements will appear here. For media enquiries, email <a href="mailto:${MEDIA.email}">${MEDIA.email}</a>.</p></div>`;
    body = `${hero}<section><div class="wrap press"><div>${list}</div>${pressSide(ctx)}</div></section>`;
  }
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': kind === 'blog' ? 'Blog' : 'CollectionPage', '@id': `${canonical}#${kind}`, url: canonical, name: t[kind].title, description: t[kind].lead, inLanguage: 'en', publisher: { '@id': ORG_ID },
        ...(kind === 'blog' ? { blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: productUrl(product, `${kind}/${p.slug}/`, ctx.urls), datePublished: p.date })) } : {}) },
      breadcrumbs([[t.site, productUrl(product, '', ctx.urls)], [kind === 'blog' ? 'Blog' : 'Press', canonical]]),
    ],
  };
  return page({ product, kind, ctx, title, description: t[kind].lead, canonical, jsonLd, body });
}

function pressSide(ctx) {
  return `<aside class="side" aria-label="Media resources">
  <div class="box"><h3>Media contact</h3><p>For interviews, comment or images, contact the Expervia Technologies communications team.</p>
    <a class="c" href="mailto:${MEDIA.email}">${ICON.mail} ${MEDIA.email}</a><a class="c" href="tel:${MEDIA.tel}">${ICON.phone} ${MEDIA.phone}</a></div>
  <div class="box"><h3>Press kit</h3><div class="kit">
    <a href="${ctx.assets}logo-color.png" download>Expervia logo, colour <small>PNG ${ICON.download}</small></a>
    <a href="${ctx.assets}logo-white.png" download>Expervia logo, white <small>PNG ${ICON.download}</small></a></div></div>
  <div class="box"><h3>About Expervia</h3><p>${esc(ABOUT_EXPERVIA)}</p></div>
</aside>`;
}

/** One article page (blog post or press release). */
export function renderArticle(product, kind, post, posts, ctx) {
  const t = THEMES[product];
  const b = productBase(product, ctx.urls);
  const url = productUrl(product, `${kind}/${post.slug}/`, ctx.urls);
  const indexUrl = productUrl(product, `${kind}/`, ctx.urls);
  const section = kind === 'blog' ? 'Blog' : 'Press';
  const related = posts.filter((p) => p !== post)
    .sort((a, c) => (c.category === post.category) - (a.category === post.category) || c.date.localeCompare(a.date)).slice(0, 3);
  const enc = encodeURIComponent;
  const share = [
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ['X', `https://x.com/intent/post?url=${enc(url)}&text=${enc(post.title)}`],
    ['WhatsApp', `https://wa.me/?text=${enc(`${post.title} ${url}`)}`],
    ['Email', `mailto:?subject=${enc(post.title)}&body=${enc(`${post.summary}\n\n${url}`)}`],
  ];
  const isPress = kind === 'press';
  // A press release opens with its dateline, for example "LAGOS, Nigeria, 16 December 2026 —".
  const bodyHtml = isPress
    ? post.html.replace(/^<p>/, `<p><span class="dateline">${esc(post.location.replace(/^[^,]+/, (c) => c.toUpperCase()))}, ${formatDate(post.date)}</span> — `)
    : post.html;
  const body = `<section class="hero art-hero"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${b}">${esc(t.site)}</a><span aria-hidden="true">/</span><a href="${b}${kind}/">${section}</a></nav>
  <span class="eyebrow">${esc(isPress ? 'Press release' : post.category)}</span>
  <h1>${esc(post.title)}</h1>
  <div class="meta">${isPress ? `<time datetime="${post.date}">${formatDate(post.date)}</time><span aria-hidden="true">·</span><span>${esc(post.location)}</span>` : `<span>By ${esc(post.author)}</span><span aria-hidden="true">·</span>${metaLine(post)}`}${post.updated ? `<span aria-hidden="true">·</span><span>Updated ${formatDate(post.updated)}</span>` : ''}</div>
</div></section>
<section><div class="wrap art">
  <article>
    <p class="summary">${esc(post.summary)}</p>
    <div class="prose">${bodyHtml}</div>
    ${isPress ? `<div class="boiler"><h2>About Expervia Technologies</h2><p>${esc(ABOUT_EXPERVIA)}</p></div><div class="boiler"><h2>Media contact</h2><p>Expervia Technologies communications · <a href="mailto:${MEDIA.email}">${MEDIA.email}</a> · <a href="tel:${MEDIA.tel}">${MEDIA.phone}</a></p></div>` : ''}
    ${post.tags.length ? `<div class="tags" aria-label="Tags">${post.tags.map((g) => `<span>${esc(g)}</span>`).join('')}</div>` : ''}
    <a class="back" href="${b}${kind}/">${ICON.back} All ${isPress ? 'press releases' : 'articles'}</a>
  </article>
  <aside class="aside" aria-label="Share and more">
    <div class="box"><h3>Share</h3><div class="share">${share.map(([l, h]) => `<a href="${esc(h)}" rel="noopener" target="_blank">${l}</a>`).join('')}</div></div>
    ${isPress ? `<div class="box"><h3>Media contact</h3><a class="c" href="mailto:${MEDIA.email}">${ICON.mail} ${MEDIA.email}</a><a class="c" href="tel:${MEDIA.tel}">${ICON.phone} ${MEDIA.phone}</a></div>` : `<div class="box"><h3>${esc(t.short)} press room</h3><p>News and announcements from Expervia.</p><a class="c" href="${b}press/">Visit the press room ${ICON.arrow}</a></div>`}
  </aside>
</div></section>
${related.length ? `<section class="related"><div class="wrap"><h2 class="sec">More from the ${section.toLowerCase()}</h2><div class="grid">${related.map((p) => card(p, `${b}${kind}/${p.slug}/`, { h: 'h3' })).join('\n')}</div></div></section>` : ''}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': isPress ? 'NewsArticle' : 'BlogPosting', '@id': `${url}#article`, mainEntityOfPage: url, url,
        headline: post.title, description: post.summary, datePublished: post.date, dateModified: post.updated || post.date,
        inLanguage: 'en', articleSection: isPress ? 'Press release' : post.category, keywords: post.tags.join(', ') || undefined,
        wordCount: plainText(post.body).split(' ').length,
        author: post.author === 'Expervia Technologies' ? { '@id': ORG_ID } : { '@type': 'Person', name: post.author },
        publisher: { '@type': 'Organization', '@id': ORG_ID, name: 'Expervia Technologies', url: 'https://experviatechnologies.com/', logo: { '@type': 'ImageObject', url: productUrl('eten', 'assets/logo-color.png', ctx.urls) } },
        isPartOf: { '@id': `${indexUrl}#${kind}` },
      },
      breadcrumbs([[t.site, productUrl(product, '', ctx.urls)], [section, indexUrl], [post.title, url]]),
    ],
  };
  const extraHead = `<meta property="article:published_time" content="${post.date}">\n<meta property="article:section" content="${esc(isPress ? 'Press release' : post.category)}">\n${post.tags.map((g) => `<meta property="article:tag" content="${esc(g)}">\n`).join('')}`;
  return page({ product, kind, ctx, title: `${post.title} · ${t.site}`, description: post.summary, canonical: url, ogType: 'article', jsonLd, body, extraHead });
}

/** RSS 2.0 feed for one section. */
export function renderFeed(product, kind, posts, ctx) {
  const t = THEMES[product];
  const self = productUrl(product, `${kind}/feed.xml`, ctx.urls);
  const rfc = (d) => new Date(`${d}T08:00:00Z`).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(t[kind].title)}</title>
  <link>${esc(productUrl(product, `${kind}/`, ctx.urls))}</link>
  <atom:link href="${esc(self)}" rel="self" type="application/rss+xml"/>
  <description>${esc(t[kind].lead)}</description>
  <language>en</language>
${posts.length ? `  <lastBuildDate>${rfc(posts[0].date)}</lastBuildDate>\n` : ''}${posts.map((p) => {
    const u = productUrl(product, `${kind}/${p.slug}/`, ctx.urls);
    return `  <item>
    <title>${esc(p.title)}</title>
    <link>${esc(u)}</link>
    <guid isPermaLink="true">${esc(u)}</guid>
    <pubDate>${rfc(p.date)}</pubDate>
    <category>${esc(p.category)}</category>
    <description>${esc(p.summary)}</description>
  </item>`;
  }).join('\n')}
</channel>
</rss>
`;
}

/**
 * Every Blog and Press file for the site: { file, content }[] plus the sitemap entries { loc, lastmod }[].
 * `ctx` = { urls, assets: '/assets/', year }.
 */
export function buildNewsroom(content, ctx) {
  const files = [];
  const sitemap = [];
  for (const product of NEWS_PRODUCTS) for (const kind of KINDS) {
    const posts = content[product][kind];
    files.push({ file: productFile(product, `${kind}/index.html`), content: renderIndex(product, kind, posts, ctx) });
    files.push({ file: productFile(product, `${kind}/feed.xml`), content: renderFeed(product, kind, posts, ctx) });
    sitemap.push({ loc: productUrl(product, `${kind}/`, ctx.urls), lastmod: posts[0]?.date });
    for (const post of posts) {
      files.push({ file: productFile(product, `${kind}/${post.slug}/index.html`), content: renderArticle(product, kind, post, posts, ctx) });
      sitemap.push({ loc: productUrl(product, `${kind}/${post.slug}/`, ctx.urls), lastmod: post.updated || post.date });
    }
  }
  return { files, sitemap };
}
