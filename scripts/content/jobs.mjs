// Public Expervia Recruiter vacancy pages that Google can list in its job search results.
//
// Each real vacancy is a Markdown file in content/recruiter/jobs/<slug>.md. The build turns every open one into
//
//   /recruiter/jobs/              a crawlable list of open vacancies (no JobPosting markup: Google forbids it on lists)
//   /recruiter/jobs/<slug>/       one page per vacancy with schema.org JobPosting JSON-LD
//
// and adds them to sitemap.xml. Vacancies past their closing date are left out of the build, so their pages
// return 404 and Google drops them. Until the next build, `validThrough` tells Google the closing date.
//
// The sample vacancies in the click-through preview (src/data/recruiter/sample.ts) are fictional and are never
// published here: Google prohibits markup for jobs that do not exist. See content/recruiter/jobs/README.md.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml as esc, parseFrontMatter, plainText, renderMarkdown } from './markdown.mjs';
import { ICON, THEMES, breadcrumbs, formatDate, page, productBase, productFile, productUrl } from './newsroom.mjs';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Front matter value → Google's case-sensitive employmentType. */
export const EMPLOYMENT_TYPES = {
  full_time: ['FULL_TIME', 'Full-time'],
  part_time: ['PART_TIME', 'Part-time'],
  contract: ['CONTRACTOR', 'Contract'],
  temporary: ['TEMPORARY', 'Temporary'],
  internship: ['INTERN', 'Internship'],
  volunteer: ['VOLUNTEER', 'Volunteer'],
};
export const SALARY_PERIODS = { hour: ['HOUR', 'per hour'], day: ['DAY', 'per day'], week: ['WEEK', 'per week'], month: ['MONTH', 'per month'], year: ['YEAR', 'per year'] };
export const WORKPLACES = { onsite: 'On-site', hybrid: 'Hybrid', remote: 'Fully remote' };
/** Google's educationRequirements.credentialCategory values. */
export const EDUCATION = { high_school: 'high school', associate_degree: 'associate degree', bachelor_degree: 'bachelor degree', professional_certificate: 'professional certificate', postgraduate_degree: 'postgraduate degree' };
const COUNTRY_NAMES = { NG: 'Nigeria', GH: 'Ghana', KE: 'Kenya', ZA: 'South Africa', GB: 'United Kingdom', RW: 'Rwanda', EG: 'Egypt', US: 'United States' };
const countryName = (cc) => COUNTRY_NAMES[cc] || cc;
/** Google drops postings whose description is too thin, so the build refuses them. */
export const MIN_DESCRIPTION_WORDS = 80;

const list = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((x) => String(x).trim()).filter(Boolean);
const num = (v, where, k) => {
  if (v === undefined || v === '') return undefined;
  const n = Number(String(v).replace(/[,_\s]/g, ''));
  if (!Number.isFinite(n) || n < 0) throw new Error(`${where}: "${k}" must be a number, got "${v}"`);
  return n;
};

/** Parse and validate one vacancy file. `where` names the file in error messages. */
export function parseJob(src, where) {
  const { data: d, body } = parseFrontMatter(src);
  const need = (k) => { if (d[k] === undefined || d[k] === '' || d[k] === true) throw new Error(`${where}: front matter needs "${k}"`); return String(d[k]); };
  const date = (k, required) => {
    if (!required && !d[k]) return null;
    const v = need(k);
    if (!DATE_RE.test(v) || Number.isNaN(Date.parse(v))) throw new Error(`${where}: "${k}" must be YYYY-MM-DD, got "${v}"`);
    return v;
  };
  const title = need('title');
  if (/\d{3,}|\b(salary|urgent|apply now)\b|[|!]/i.test(title)) throw new Error(`${where}: "title" should be the job title only (no job codes, salary, dates or company), got "${title}"`);
  const file = where.split('/').pop().replace(/\.md$/, '');
  const slug = String(d.slug || file.replace(/^\d{4}-\d{2}-\d{2}-/, '')).toLowerCase();
  if (!SLUG_RE.test(slug)) throw new Error(`${where}: slug "${slug}" must be lowercase words joined by hyphens`);

  const posted = date('posted', true);
  const closes = date('closes', true);
  if (closes < posted) throw new Error(`${where}: "closes" (${closes}) is before "posted" (${posted})`);

  const employment = list(need('employment_type'));
  for (const e of employment) if (!EMPLOYMENT_TYPES[e]) throw new Error(`${where}: employment_type "${e}" must be one of ${Object.keys(EMPLOYMENT_TYPES).join(', ')}`);

  const workplace = String(d.workplace || 'onsite');
  if (!WORKPLACES[workplace]) throw new Error(`${where}: workplace must be onsite, hybrid or remote`);
  const country = String(d.country || '').toUpperCase();
  const remoteCountries = list(d.remote_countries).map((c) => c.toUpperCase());
  if (workplace === 'remote') {
    if (!remoteCountries.length) throw new Error(`${where}: a remote job needs "remote_countries" (where applicants may live, e.g. NG, GH)`);
  } else {
    need('city');
    if (!/^[A-Z]{2}$/.test(country)) throw new Error(`${where}: "country" must be a two-letter code such as NG`);
  }
  for (const c of [...remoteCountries, ...(country ? [country] : [])]) if (!/^[A-Z]{2}$/.test(c)) throw new Error(`${where}: "${c}" is not a two-letter country code`);

  const salaryMin = num(d.salary_min, where, 'salary_min');
  const salaryMax = num(d.salary_max, where, 'salary_max');
  let salary = null;
  if (salaryMin !== undefined || salaryMax !== undefined) {
    const currency = need('salary_currency').toUpperCase();
    const period = need('salary_period');
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error(`${where}: salary_currency must be a three-letter code such as NGN`);
    if (!SALARY_PERIODS[period]) throw new Error(`${where}: salary_period must be one of ${Object.keys(SALARY_PERIODS).join(', ')}`);
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMax < salaryMin) throw new Error(`${where}: salary_max is below salary_min`);
    salary = { min: salaryMin, max: salaryMax, currency, period };
  }

  const applyUrl = d.apply_url ? String(d.apply_url) : '';
  const applyEmail = d.apply_email ? String(d.apply_email) : '';
  if (!applyUrl && !applyEmail) throw new Error(`${where}: add "apply_url" or "apply_email" so candidates can apply`);
  if (applyUrl && !/^https:\/\//.test(applyUrl)) throw new Error(`${where}: apply_url must start with https://`);
  if (applyEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(applyEmail)) throw new Error(`${where}: apply_email "${applyEmail}" is not an email address`);
  const website = d.company_website ? String(d.company_website) : '';
  if (website && !/^https?:\/\//.test(website)) throw new Error(`${where}: company_website must be a full URL`);
  const logo = d.company_logo ? String(d.company_logo) : '';
  if (logo && !/^https:\/\//.test(logo)) throw new Error(`${where}: company_logo must be a full https:// URL`);

  const education = d.education ? String(d.education) : '';
  if (education && !EDUCATION[education]) throw new Error(`${where}: education must be one of ${Object.keys(EDUCATION).join(', ')}`);

  const words = plainText(body).split(' ').filter(Boolean).length;
  if (!d.draft && words < MIN_DESCRIPTION_WORDS) throw new Error(`${where}: the description has ${words} words. Google needs the full description (responsibilities, requirements, skills, hours), at least ${MIN_DESCRIPTION_WORDS} words`);

  return {
    slug, title, body, html: renderMarkdown(body), words,
    company: need('company'), website, logo,
    summary: need('summary'),
    posted, closes, updated: date('updated', false),
    employment, workplace,
    city: d.city ? String(d.city) : '', region: d.region ? String(d.region) : '', street: d.street ? String(d.street) : '', postalCode: d.postal_code ? String(d.postal_code) : '',
    country, remoteCountries,
    salary,
    experienceMonths: num(d.experience_months, where, 'experience_months'),
    experience: d.experience ? String(d.experience) : '',
    education,
    applyUrl, applyEmail,
    jobId: d.job_id ? String(d.job_id) : slug,
    managed: d.managed === true,
    draft: d.draft === true,
  };
}

/**
 * Read every vacancy in content/recruiter/jobs/. Drafts are left out unless `includeDrafts`, and vacancies whose
 * closing date is before `today` (YYYY-MM-DD) are always left out. Newest first.
 */
export async function loadJobs(dir, { today, includeDrafts = false } = {}) {
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md').sort();
  const jobs = [];
  for (const f of files) jobs.push(parseJob(await readFile(path.join(dir, f), 'utf8'), `recruiter/jobs/${f}`));
  const slugs = new Set();
  for (const j of jobs) {
    if (slugs.has(j.slug)) throw new Error(`content/recruiter/jobs: two vacancies use the slug "${j.slug}"`);
    slugs.add(j.slug);
  }
  const all = jobs.filter((j) => includeDrafts || !j.draft);
  const open = all.filter((j) => !today || j.closes >= today);
  return { open: open.sort((a, b) => b.posted.localeCompare(a.posted) || a.title.localeCompare(b.title)), closed: all.filter((j) => !open.includes(j)) };
}

// ---------------------------------------------------------------------------------------------

const where = (j) => (j.workplace === 'remote'
  ? `Remote (${j.remoteCountries.map(countryName).join(', ')})`
  : [j.city, j.region, countryName(j.country)].filter(Boolean).join(', '));
const typeLabel = (j) => j.employment.map((e) => EMPLOYMENT_TYPES[e][1]).join(', ');
const money = (n, cur) => `${cur} ${n.toLocaleString('en-GB')}`;
export function salaryText(s) {
  if (!s) return '';
  const r = s.min !== undefined && s.max !== undefined ? `${money(s.min, s.currency)} to ${money(s.max, s.currency)}`
    : s.min !== undefined ? `From ${money(s.min, s.currency)}` : `Up to ${money(s.max, s.currency)}`;
  return `${r} ${SALARY_PERIODS[s.period][1]}`;
}
const applyHref = (j) => j.applyUrl || `mailto:${j.applyEmail}?subject=${encodeURIComponent(`Application: ${j.title}`)}`;

/** schema.org JobPosting for one vacancy, following Google's job posting guidelines. */
export function jobPostingLd(j, url) {
  const ld = {
    '@type': 'JobPosting', '@id': `${url}#job`, url,
    title: j.title,
    description: j.html,
    datePosted: j.posted,
    validThrough: `${j.closes}T23:59:59Z`,
    employmentType: j.employment.length === 1 ? EMPLOYMENT_TYPES[j.employment[0]][0] : j.employment.map((e) => EMPLOYMENT_TYPES[e][0]),
    hiringOrganization: { '@type': 'Organization', name: j.company, ...(j.website ? { sameAs: j.website } : {}), ...(j.logo ? { logo: j.logo } : {}) },
    identifier: { '@type': 'PropertyValue', name: j.company, value: j.jobId },
    directApply: false,
  };
  if (j.workplace === 'remote') {
    ld.jobLocationType = 'TELECOMMUTE';
    ld.applicantLocationRequirements = j.remoteCountries.map((c) => ({ '@type': 'Country', name: countryName(c) }));
  }
  if (j.workplace !== 'remote' || j.city) {
    ld.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        ...(j.street ? { streetAddress: j.street } : {}),
        ...(j.city ? { addressLocality: j.city } : {}),
        ...(j.region ? { addressRegion: j.region } : {}),
        ...(j.postalCode ? { postalCode: j.postalCode } : {}),
        addressCountry: j.country || j.remoteCountries[0],
      },
    };
  }
  if (j.salary) {
    ld.baseSalary = {
      '@type': 'MonetaryAmount', currency: j.salary.currency,
      value: { '@type': 'QuantitativeValue', ...(j.salary.min !== undefined ? { minValue: j.salary.min } : {}), ...(j.salary.max !== undefined ? { maxValue: j.salary.max } : {}), unitText: SALARY_PERIODS[j.salary.period][0] },
    };
  }
  if (j.experienceMonths !== undefined) ld.experienceRequirements = { '@type': 'OccupationalExperienceRequirements', monthsOfExperience: j.experienceMonths };
  if (j.education) ld.educationRequirements = { '@type': 'EducationalOccupationalCredential', credentialCategory: EDUCATION[j.education] };
  return ld;
}

const JOB_CSS = `
.jobs{display:grid;gap:16px}
.job{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px;align-items:center;border:1px solid var(--line);border-radius:18px;padding:22px 24px;background:#fff;transition:box-shadow .18s,transform .18s}
.job:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(17,2,99,.09)}
.job h2{font-size:21px;color:var(--deep);line-height:1.3}
.job h2 a:hover{text-decoration:underline;text-underline-offset:4px}
.job .co{font-weight:700;color:var(--brand);font-size:14.5px;margin-bottom:4px}
.job p{color:var(--ink2);font-size:15px;margin-top:8px}
.pills{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.pills span{font-size:13px;font-weight:600;padding:4px 11px;border-radius:999px;background:var(--soft);color:var(--deep)}
@media(max-width:640px){.job{grid-template-columns:minmax(0,1fr)}}
.facts{display:grid;gap:12px;margin:0}
.facts div{display:grid;gap:2px}
.facts dt{font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700}
.facts dd{margin:0;font-weight:600;color:var(--deep);font-size:15px}
.box .btn{width:100%;justify-content:center;margin-top:16px}
.closed{display:none;margin-bottom:22px;padding:14px 18px;border-radius:14px;background:#fff4e5;border:1px solid #f3c27a;color:#6b3d00;font-weight:600}
.is-closed .closed{display:block}.is-closed .apply{display:none}`;

function jobCard(j, href) {
  return `<article class="job">
  <div>
    <div class="co">${esc(j.company)}</div>
    <h2><a href="${esc(href)}">${esc(j.title)}</a></h2>
    <p>${esc(j.summary)}</p>
    <div class="pills"><span>${esc(where(j))}</span><span>${esc(WORKPLACES[j.workplace])}</span><span>${esc(typeLabel(j))}</span>${j.salary ? `<span>${esc(salaryText(j.salary))}</span>` : ''}</div>
  </div>
  <a class="more" href="${esc(href)}" aria-hidden="true" tabindex="-1">View job ${ICON.arrow}</a>
</article>`;
}

/** The /recruiter/jobs/ list of open vacancies. */
export function renderJobsIndex(jobs, ctx) {
  const t = THEMES.recruiter;
  const b = productBase('recruiter', ctx.urls);
  const canonical = productUrl('recruiter', 'jobs/', ctx.urls);
  const body = `<section class="hero"><div class="wrap">
  <span class="eyebrow">Jobs · ${esc(t.site)}</span>
  <h1>Technology jobs across Africa</h1>
  <p class="lead">Open vacancies from employers hiring through Expervia Recruiter, matched on verified skills.</p>
</div></section>
<section><div class="wrap">
${jobs.length
    ? `<p class="meta" style="margin-bottom:18px">${jobs.length} open ${jobs.length === 1 ? 'vacancy' : 'vacancies'}</p><div class="jobs">${jobs.map((j) => jobCard(j, `${b}jobs/${j.slug}/`)).join('\n')}</div>`
    : `<div class="empty"><h2>New vacancies are on the way</h2><p>There are no open vacancies right now. Check back soon, or <a href="${b}#candidates" style="color:var(--brand);font-weight:700">create your candidate profile</a> so employers can find you.</p></div>`}
</div></section>`;
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': `${canonical}#page`, url: canonical, name: `Jobs · ${t.site}`, inLanguage: 'en' },
    breadcrumbs([[t.site, productUrl('recruiter', '', ctx.urls)], ['Jobs', canonical]]),
  ] };
  // An empty list is a thin page: keep it out of the index until there is something to list.
  const extraHead = jobs.length ? '' : '<meta name="robots" content="noindex">\n';
  return page({ product: 'recruiter', kind: 'jobs', ctx, title: `Technology jobs across Africa · ${t.site}`, description: 'Open technology vacancies from employers hiring through Expervia Recruiter: cloud, cybersecurity, data, DevOps, software engineering and more.', canonical, jsonLd, body, extraHead, extraCss: JOB_CSS });
}

/** One vacancy page with its JobPosting markup. Everything in the markup is also visible on the page. */
export function renderJob(j, ctx) {
  const t = THEMES.recruiter;
  const b = productBase('recruiter', ctx.urls);
  const url = productUrl('recruiter', `jobs/${j.slug}/`, ctx.urls);
  const indexUrl = productUrl('recruiter', 'jobs/', ctx.urls);
  const facts = [
    ['Company', j.website ? `<a href="${esc(j.website)}" rel="noopener">${esc(j.company)}</a>` : esc(j.company)],
    ['Location', esc(where(j))],
    ['Workplace', esc(WORKPLACES[j.workplace])],
    ['Employment type', esc(typeLabel(j))],
    ...(j.salary ? [['Salary', esc(salaryText(j.salary))]] : []),
    ...(j.experience ? [['Experience', esc(j.experience)]] : []),
    ['Posted', `<time datetime="${j.posted}">${formatDate(j.posted)}</time>`],
    ['Closing date', `<time datetime="${j.closes}">${formatDate(j.closes)}</time>`],
    ['Job reference', esc(j.jobId)],
  ];
  const applyBtn = `<a class="btn btn-accent apply" href="${esc(applyHref(j))}"${j.applyUrl ? ' rel="noopener"' : ''}>Apply for this job ${ICON.arrow}</a>`;
  const remoteNote = j.workplace === 'remote' ? `<p><strong>This job is 100% remote.</strong> Applicants must be based in ${esc(j.remoteCountries.map(countryName).join(', '))}.</p>` : '';
  const body = `<section class="hero art-hero"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${b}">${esc(t.site)}</a><span aria-hidden="true">/</span><a href="${b}jobs/">Jobs</a></nav>
  <span class="eyebrow">${esc(j.company)}${j.managed ? ' · Recruitment managed by Expervia' : ''}</span>
  <h1>${esc(j.title)}</h1>
  <div class="meta"><span>${esc(where(j))}</span><span aria-hidden="true">·</span><span>${esc(typeLabel(j))}</span><span aria-hidden="true">·</span><span>Closes ${formatDate(j.closes)}</span></div>
</div></section>
<section><div class="wrap art" id="job" data-closes="${j.closes}">
  <article>
    <p class="closed" role="status">This vacancy closed on ${formatDate(j.closes)} and is no longer accepting applications.</p>
    <p class="summary">${esc(j.summary)}</p>
    <div class="prose">${remoteNote}${j.html}</div>
    <div class="apply" style="margin-top:32px">${applyBtn}</div>
    <a class="back" href="${b}jobs/">${ICON.back} All jobs</a>
  </article>
  <aside class="aside" aria-label="Job details">
    <div class="box"><h3>Job details</h3><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${applyBtn}</div>
    <div class="box"><h3>Hiring on skills</h3><p>Expervia Recruiter matches candidates on verified skills from ETEN Talent Intelligence.</p><a class="c" href="${b}#candidates">For candidates ${ICON.arrow}</a></div>
  </aside>
</div></section>
<script>(()=>{const e=document.getElementById('job');if(e&&new Date()>new Date(e.dataset.closes+'T23:59:59Z'))e.classList.add('is-closed')})()</script>`;
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    jobPostingLd(j, url),
    breadcrumbs([[t.site, productUrl('recruiter', '', ctx.urls)], ['Jobs', indexUrl], [j.title, url]]),
  ] };
  const description = `${j.title} at ${j.company}, ${where(j)}. ${j.summary}`.slice(0, 300);
  return page({ product: 'recruiter', kind: 'jobs', ctx, title: `${j.title} at ${j.company}, ${where(j)} · ${t.site}`, description, canonical: url, jsonLd, body, extraCss: JOB_CSS });
}

/** Every job page plus sitemap entries. Google asks for job sitemaps without list pages, so only vacancies are added. */
export function buildJobs(jobs, ctx) {
  const files = [{ file: productFile('recruiter', 'jobs/index.html'), content: renderJobsIndex(jobs, ctx) }];
  const sitemap = [];
  for (const j of jobs) {
    files.push({ file: productFile('recruiter', `jobs/${j.slug}/index.html`), content: renderJob(j, ctx) });
    sitemap.push({ loc: productUrl('recruiter', `jobs/${j.slug}/`, ctx.urls), lastmod: j.updated || j.posted });
  }
  return { files, sitemap };
}
