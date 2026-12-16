// International SEO for ETEN Talent Intelligence and Expervia Recruiter.
//
// One config drives every country page, hreflang cluster, sitemap entry and JSON-LD block.
// To add or remove a market, edit MARKETS below and rebuild (`npm run preview:build`).
//
// URL scheme (subfolders on one host, so the domain's authority is shared):
//   ETEN Talent:  /            (global, x-default)   /ng/  /gh/  /ke/  /za/  /gb/
//   Recruiter:    /recruiter/  (global, x-default)   /recruiter/ng/  /recruiter/gh/ ...
// Each product is its own hreflang cluster: an ETEN page never lists a Recruiter page as an alternate.

/** @typedef {{ code: string, path: string, hreflang: string, ogLocale: string, name: string, countryCode?: string, city?: string }} Market */

/** @type {Market} The global page. It is also the x-default for visitors from any market not listed. */
export const GLOBAL = { code: 'global', path: '', hreflang: 'en', ogLocale: 'en_GB', name: 'Africa' };

/** @type {Market[]} Country pages. hreflang = ISO 639-1 language + ISO 3166-1 alpha-2 country. */
export const MARKETS = [
  { code: 'ng', path: 'ng/', hreflang: 'en-NG', ogLocale: 'en_NG', name: 'Nigeria', countryCode: 'NG', city: 'Lagos' },
  { code: 'gh', path: 'gh/', hreflang: 'en-GH', ogLocale: 'en_GH', name: 'Ghana', countryCode: 'GH', city: 'Accra' },
  { code: 'ke', path: 'ke/', hreflang: 'en-KE', ogLocale: 'en_KE', name: 'Kenya', countryCode: 'KE', city: 'Nairobi' },
  { code: 'za', path: 'za/', hreflang: 'en-ZA', ogLocale: 'en_ZA', name: 'South Africa', countryCode: 'ZA', city: 'Johannesburg' },
  { code: 'gb', path: 'gb/', hreflang: 'en-GB', ogLocale: 'en_GB', name: 'United Kingdom', countryCode: 'GB', city: 'London' },
];

export const ALL_MARKETS = [GLOBAL, ...MARKETS];

const ORG = {
  '@type': 'Organization',
  '@id': 'https://experviatechnologies.com/#organization',
  name: 'Expervia Technologies',
  url: 'https://experviatechnologies.com/',
  email: 'info@experviatechnologies.com',
  telephone: '+234 907 224 1432',
  address: { '@type': 'PostalAddress', addressLocality: 'Lagos', addressCountry: 'NG' },
};

/** Per-product copy. Each function gets the market and returns localised, keyword-led text. */
export const PRODUCTS = {
  eten: {
    name: 'ETEN Career & Development',
    basePath: '',
    title: (m) => m.countryCode
      ? `ETEN Career & Development ${m.name} · Tech career paths and verified skills`
      : 'ETEN Career & Development · Tech career paths and verified skills across Africa',
    description: (m) => m.countryCode
      ? `For technology professionals in ${m.name}: map your skills, choose a career path across eight domains, and build evidence employers can trust, with Expervia Academy learning, mentors and Pods.`
      : 'A talent intelligence platform for technology professionals across Africa: map your skills, choose a career path across eight domains, and build evidence employers can trust, with learning, mentors and Pods.',
    eyebrow: (m) => m.countryCode ? `Expervia Technology Experts Network · ${m.name}` : 'Expervia Technology Experts Network',
  },
  recruiter: {
    name: 'Expervia Recruiter',
    basePath: 'recruiter/',
    title: (m) => m.countryCode
      ? `Expervia Recruiter ${m.name} · Recruitment software and skills-based hiring`
      : 'Expervia Recruiter · Recruitment software and skills-based hiring across Africa',
    description: (m) => m.countryCode
      ? `Recruitment software for employers in ${m.name}. Publish vacancies, run an applicant tracking pipeline, and discover skills-validated professionals through consent-based talent discovery and managed recruitment services.`
      : 'Recruitment software for employers across Africa. Publish vacancies, run an applicant tracking pipeline, and discover skills-validated professionals through consent-based talent discovery and managed recruitment services.',
    eyebrow: (m) => `Intelligent talent acquisition · ${m.countryCode ? m.name : 'Across Africa'}`,
  },
};

const trim = (u) => u.replace(/\/+$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Absolute URL of a product page for a market.
 * `urls.site` is the deployed origin; `urls.recruiter` overrides the Recruiter base (for recruiter.experviatechnologies.com).
 */
export function pageUrl(product, market, urls) {
  if (product === 'recruiter' && urls.recruiter) return `${trim(urls.recruiter)}/${market.path}`;
  return `${trim(urls.site)}/${PRODUCTS[product].basePath}${market.path}`;
}

/** Output file of a product page for a market, relative to preview-dist/. */
export const pageFile = (product, market) => `${PRODUCTS[product].basePath}${market.path}index.html`;

/** The hreflang cluster for one product: every market plus x-default. Identical on every page of the cluster. */
export function alternates(product, urls) {
  return [
    ...ALL_MARKETS.map((m) => ({ hreflang: m.hreflang, href: pageUrl(product, m, urls) })),
    { hreflang: 'x-default', href: pageUrl(product, GLOBAL, urls) },
  ];
}

/** JSON-LD for a product page: the organisation, the page and the service with the market it serves. */
export function jsonLd(product, market, urls) {
  const p = PRODUCTS[product];
  const url = pageUrl(product, market, urls);
  const areaServed = market.countryCode
    ? { '@type': 'Country', name: market.name, identifier: market.countryCode }
    : MARKETS.map((m) => ({ '@type': 'Country', name: m.name, identifier: m.countryCode }));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORG,
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, url, name: p.title(market), description: p.description(market),
        inLanguage: market.hreflang, isPartOf: { '@type': 'WebSite', name: p.name, url: pageUrl(product, GLOBAL, urls) },
        about: { '@id': `${url}#service` }, publisher: { '@id': ORG['@id'] },
      },
      {
        '@type': 'Service', '@id': `${url}#service`, name: p.name, serviceType: product === 'recruiter' ? 'Recruitment software and managed recruitment services' : 'Career development and skills validation for technology professionals',
        provider: { '@id': ORG['@id'] }, areaServed, availableLanguage: 'en',
      },
    ],
  };
}

/** Every SEO tag for the <head> of one page: lang-aware title, description, canonical, hreflang, Open Graph, JSON-LD. */
export function headTags(product, market, urls) {
  const p = PRODUCTS[product];
  const url = pageUrl(product, market, urls);
  const og = ALL_MARKETS.filter((m) => m.ogLocale !== market.ogLocale).map((m) => m.ogLocale);
  return [
    `<title>${esc(p.title(market))}</title>`,
    `<meta name="description" content="${esc(p.description(market))}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    ...alternates(product, urls).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}">`),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(p.name)}">`,
    `<meta property="og:title" content="${esc(p.title(market))}">`,
    `<meta property="og:description" content="${esc(p.description(market))}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:locale" content="${market.ogLocale}">`,
    ...[...new Set(og)].map((l) => `<meta property="og:locale:alternate" content="${l}">`),
    `<meta name="twitter:card" content="summary">`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd(product, market, urls)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
}

/** A crawlable list of links to the same product in every market (a footer country switcher). */
export function marketLinks(product, current, urls) {
  return ALL_MARKETS.map((m) => m === current
    ? `<span aria-current="page">${esc(m.countryCode ? m.name : 'Global')}</span>`
    : `<a href="${esc(pageUrl(product, m, urls))}" hreflang="${m.hreflang}">${esc(m.countryCode ? m.name : 'Global')}</a>`).join(' · ');
}

/**
 * sitemap.xml with xhtml:link alternates for every page of both products.
 * `extra` adds single-language pages (Blog and Press articles) as { loc, lastmod }.
 */
export function sitemap(urls, lastmod, extra = []) {
  const entries = Object.keys(PRODUCTS).flatMap((product) => ALL_MARKETS.map((m) => [
    '  <url>',
    `    <loc>${esc(pageUrl(product, m, urls))}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
    ...alternates(product, urls).map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}"/>`),
    '  </url>',
  ].join('\n'))).concat(extra.map((e) => [
    '  <url>',
    `    <loc>${esc(e.loc)}</loc>`,
    ...(e.lastmod ? [`    <lastmod>${e.lastmod}</lastmod>`] : []),
    '  </url>',
  ].join('\n')));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
}

/** robots.txt: the public pages are indexable, the click-through demo app is not. */
export function robots(urls) {
  return `User-agent: *
Allow: /
Disallow: /app/

Sitemap: ${trim(urls.site)}/sitemap.xml
`;
}
