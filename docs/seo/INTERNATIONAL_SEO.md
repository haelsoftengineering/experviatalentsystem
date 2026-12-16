# International SEO: ETEN Talent Intelligence and Expervia Recruiter

Both public sites are published in English with a page for each target market, so search engines can show the right country page to people in each market.

## Markets

| Market | hreflang | ETEN Talent | Expervia Recruiter |
|---|---|---|---|
| Global (also `x-default`) | `en` | `/` | `/recruiter/` |
| Nigeria | `en-NG` | `/ng/` | `/recruiter/ng/` |
| Ghana | `en-GH` | `/gh/` | `/recruiter/gh/` |
| Kenya | `en-KE` | `/ke/` | `/recruiter/ke/` |
| South Africa | `en-ZA` | `/za/` | `/recruiter/za/` |
| United Kingdom | `en-GB` | `/gb/` | `/recruiter/gb/` |

The list lives in one place: [`scripts/seo/markets.mjs`](../../scripts/seo/markets.mjs). To add or remove a market, edit `MARKETS` there and rebuild. Every hreflang tag, sitemap entry, footer link and page updates from it.

## What each page carries

* `<html lang>` set to the market's language and country, for example `en-NG`.
* A localised `<title>`, meta description and hero eyebrow that name the country and lead with the category terms from the keyword research (recruitment software, skills-based hiring, talent intelligence, tech career paths).
* A self-referencing `<link rel="canonical">`. Country pages are never canonicalised to the global page, because that would cancel their hreflang.
* A full, reciprocal hreflang cluster (every market plus `x-default`). Each product is its own cluster: ETEN pages never list Recruiter pages as alternates.
* Open Graph `og:locale` plus `og:locale:alternate` for the other markets.
* JSON-LD: the Expervia Technologies `Organization`, the `WebPage` with `inLanguage`, and a `Service` with `areaServed` set to the country (or to all markets on the global page).
* A crawlable "in your country" link list. On Recruiter this sits in static HTML that the app replaces once it loads, so crawlers see real text and links instead of a loading message.

The build also writes `/sitemap.xml` (every page with `xhtml:link` alternates) and `/robots.txt` (public pages allowed, the `/app/` demo blocked, sitemap linked).

Visitors are never redirected by IP or browser language. Google recommends against automatic redirects, because they can stop crawlers, which mostly crawl from the US, from reaching the country pages. People pick their country from the footer links.

## Deployment settings (Cloudflare)

Canonical, hreflang and sitemap URLs must be absolute, so the build needs the live origin. In Workers → `experviatalentsystem` → Settings → Build → Variables, set:

* `SITE_URL`: the origin the Worker is served on, for example `https://talent.experviatechnologies.com`. Without it the build warns and uses that value as a default.
* `RECRUITER_URL` (optional, only once `recruiter.experviatechnologies.com` is live): for example `https://recruiter.experviatechnologies.com`. Recruiter's country pages then become `https://recruiter.experviatechnologies.com/ng/` and so on, and the host rewrite must map `/ng/` to `/recruiter/ng/index.html`.

## After deploying

1. Add the site (and the Recruiter subdomain, if used) to Google Search Console and Bing Webmaster Tools as a Domain property, and submit `/sitemap.xml`.
2. After a week or two, check the Page indexing report, and run a few country pages through an hreflang checker, for errors such as missing return tags or unknown language codes. (Search Console retired its International Targeting report in 2022.)
3. Spot-check one page per market with the URL Inspection tool to confirm Google picked the page's own URL as canonical.

## Next steps that would strengthen this

* Give each country page genuinely local content: market-specific testimonials, employers, salary currency (₦, GH₵, KSh, R, £), local contact numbers and compliance notes (NDPA in Nigeria, Ghana DPA, Kenya DPA, POPIA in South Africa, UK GDPR). Pages that differ only by country name still work with hreflang, but local detail ranks better.
* Pre-render the Recruiter job and employer pages as static HTML (or serve the Next.js app) so individual vacancies can rank and carry `JobPosting` structured data with `jobLocation` and `applicantLocationRequirements`.
* Add French pages for Côte d'Ivoire and Senegal when there is reviewed French copy.
