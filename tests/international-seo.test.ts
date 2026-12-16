import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM build helper without type declarations
import { ALL_MARKETS, GLOBAL, MARKETS, PRODUCTS, alternates, headTags, pageFile, pageUrl, sitemap } from '../scripts/seo/markets.mjs';

type Alt = { hreflang: string; href: string };
type M = { code: string; hreflang: string; countryCode?: string };
const urls = { site: 'https://example.com/', recruiter: '' };
const products = Object.keys(PRODUCTS) as ('eten' | 'recruiter')[];

describe('international SEO', () => {
  it('uses valid language-country hreflang codes and unique paths', () => {
    for (const m of MARKETS as M[]) expect(m.hreflang).toBe(`en-${m.countryCode}`);
    expect(new Set((ALL_MARKETS as M[]).map((m) => m.code)).size).toBe(ALL_MARKETS.length);
  });

  it('builds absolute, trailing-slash URLs and matching output files', () => {
    expect(pageUrl('eten', GLOBAL, urls)).toBe('https://example.com/');
    expect(pageUrl('recruiter', MARKETS[0], urls)).toBe('https://example.com/recruiter/ng/');
    expect(pageFile('recruiter', MARKETS[0])).toBe('recruiter/ng/index.html');
    expect(pageUrl('recruiter', MARKETS[0], { ...urls, recruiter: 'https://recruiter.example.com' })).toBe('https://recruiter.example.com/ng/');
  });

  it('gives every page a self-referencing canonical and the same reciprocal hreflang cluster', () => {
    for (const p of products) {
      const cluster = alternates(p, urls) as Alt[];
      expect(cluster.filter((a) => a.hreflang === 'x-default')).toEqual([{ hreflang: 'x-default', href: pageUrl(p, GLOBAL, urls) }]);
      expect(new Set(cluster.map((a) => a.hreflang)).size).toBe(cluster.length);
      for (const m of ALL_MARKETS) {
        const head: string = headTags(p, m, urls);
        expect(head).toContain(`<link rel="canonical" href="${pageUrl(p, m, urls)}">`);
        for (const a of cluster) expect(head).toContain(`<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}">`);
        expect(cluster.some((a) => a.href === pageUrl(p, m, urls))).toBe(true);
      }
    }
  });

  it('keeps each product in its own cluster', () => {
    for (const a of alternates('eten', urls) as Alt[]) expect(a.href).not.toContain('/recruiter/');
    for (const a of alternates('recruiter', urls) as Alt[]) expect(a.href).toContain('/recruiter/');
  });

  it('lists every page in the sitemap with its alternates', () => {
    const xml: string = sitemap(urls);
    expect((xml.match(/<loc>/g) ?? []).length).toBe(ALL_MARKETS.length * products.length);
    expect((xml.match(/hreflang="x-default"/g) ?? []).length).toBe(ALL_MARKETS.length * products.length);
  });

  it('names the country in localised titles and descriptions', () => {
    for (const p of products) for (const m of MARKETS as (M & { name: string })[]) {
      expect(PRODUCTS[p].title(m)).toContain(m.name);
      expect(PRODUCTS[p].description(m)).toContain(m.name);
    }
  });
});
