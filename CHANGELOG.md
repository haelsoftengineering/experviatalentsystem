# Changelog

## 2026-12-16 — Blog and Press for ETEN Talent and Expervia Recruiter
- Blog and Press sections for both products: `/blog/`, `/press/`, `/recruiter/blog/`, `/recruiter/press/`, each article on its own page.
- Articles are Markdown files in `content/<product>/<blog|press>/`; see `content/README.md`. Posts with `draft: true` stay off the live site.
- Static, crawlable pages with canonical URLs, Open Graph article tags, `BlogPosting` / `NewsArticle` and breadcrumb JSON-LD, an RSS feed per section, and sitemap entries.
- Blog index with a featured post and topic filters; press room with media contact, press kit logo downloads and an About Expervia boilerplate added to every release.
- Blog and Press links in the ETEN home page and Recruiter nav and footers. Recruiter's desktop nav drops Home (the wordmark links home) and shortens Recruitment Services to Services to make room. 13 new tests.

## 2026-12-16 — International SEO for ETEN Talent and Expervia Recruiter
- Country pages for Nigeria, Ghana, Kenya, South Africa and the UK, plus a global `x-default` page, for both products (`/ng/`, `/recruiter/ng/` and so on).
- Each page has its own `html lang`, localised title, description and eyebrow, self-referencing canonical, reciprocal hreflang, Open Graph locales and JSON-LD (`Organization`, `WebPage`, `Service` with `areaServed`).
- Build writes `sitemap.xml` with hreflang alternates and `robots.txt`. Origin comes from `SITE_URL` (and `RECRUITER_URL` for the future subdomain).
- Recruiter pages ship crawlable fallback text instead of only a loading message. 6 new tests. See `docs/seo/INTERNATIONAL_SEO.md`.

## 2026-12-15 — Expervia Recruiter (preview)
- Added Expervia Recruiter at `/recruiter`: own homepage, brand, public and role-adaptive navigation.
- Employer, candidate and consultant dashboards with sample data; ATS pipeline with validated stage moves; consent-first talent discovery; explainable matching reusing Talent Intelligence provenance rules.
- Additive migration `002_recruiter` (rc_* tables), service contracts, two reference API handlers, 13 new tests.
- ETEN routes moved into the `(eten)` route group; URLs unchanged. ETEN landing footer links to Recruiter.
- Static preview now also emits `preview-dist/recruiter/index.html`.
