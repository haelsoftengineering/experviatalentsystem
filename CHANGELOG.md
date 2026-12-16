# Changelog

## 2026-12-16 — Platform analytics for ETEN Talent and Expervia Recruiter
- New admin page **Platform Analytics** (`/admin/analytics`, preview `/app/#admin--analytics`), shown to ETEN Administrators in the top navigation.
- Sign-ups (ETEN members, Recruiter candidates, employers), skill verifications (requested, approved, changes requested, approval rate) and hires (with the share whose required skills were all verified), for the last 3, 6 or 12 complete months, with change against the previous period.
- Filters by platform and country; a by-country table that hides cells under 10; CSV export; table view for every chart; hover tooltips.
- Live Recruiter pipeline across every employer, calculated with the same function as each employer's Outcomes page (funnel, time to hire, offer and invitation acceptance, sources, per-employer table).
- `GET /api/admin/analytics?months=&market=` returns the same summary (admin only, fails closed in production). Monthly figures are sample data until the nightly aggregate is connected. 13 new tests.

## 2026-12-16 — The full employer journey in Expervia Recruiter
- Employers can now go end to end: register an organisation, create a vacancy, define required skills, search consenting talent, review evidence, invite candidates, manage interviews, make hiring decisions and track outcomes.
- New pages: Register your organisation (`/recruiter/employers/register`), Invitations, Interviews, Hiring decisions and Outcomes in the employer workspace. The overview opens with a nine-step hiring checklist that always shows the next step.
- Registration takes three steps, requires a work email and three commitments to candidates, can draft the first vacancy from a standard role, and shows how many consenting professionals fit (counts only) before anything is posted. Publishing and inviting wait for verification.
- Skills can be edited on any vacancy, with plain-language levels, advisory warnings and a live count of who fits. A short guide explains the evidence labels in everyday words.
- Interviews: schedule with a panel, length and location; reschedule or cancel with a reason; structured scorecards per required skill with a recommendation. Candidates never see scorecards.
- Decisions: compare finalists (verified skills, interview feedback, panel disagreement), record offers and their outcome, and keep a decision record with a job-related reason for every step. Hired only once an offer is accepted.
- Outcomes: hires, median time to hire, offer and invitation acceptance, hiring funnel, sources, per-vacancy figures and rejection reasons, with a CSV export that contains no candidate names.
- Sample history for a filled Lumen Ledger vacancy so outcomes have data. 14 new tests. See `docs/recruiter/EMPLOYER_JOURNEY.md`.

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
