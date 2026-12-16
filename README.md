# ETEN Talent Intelligence & Career Development

A standalone Next.js implementation of the **ETEN Talent Intelligence & Career Development** module described in the PRD (v1.0, 15 December 2026). It is built to be **handed to the ETEN engineering team and integrated into the existing ETEN platform**, not run as a second platform.

> **Status: working prototype with sample data.** Every screen works end to end in the browser, the domain logic is tested, and the API and database layers are scaffolded with clear integration seams. It is **not** connected to ETEN authentication, the ETEN database, Expervia Academy, Pods or Mentorship. Those connections are the integration work described below.

---

## Expervia Recruiter (new product on the same platform)

Expervia Recruiter is an independent recruitment product with its own homepage, brand and navigation, built in this same app and sharing its identity, data and Talent Intelligence logic. It lives at **`/recruiter`** (preview: `/recruiter/`), and can later be served at `recruiter.experviatechnologies.com` by a host rewrite.

* Design: [`docs/recruiter/EXPERVIA_RECRUITER_INTEGRATION_DESIGN.md`](docs/recruiter/EXPERVIA_RECRUITER_INTEGRATION_DESIGN.md) (routes, authentication, shared backend, subdomain, data ownership, consent).
* Public site: homepage, For Employers, For Candidates, Find Jobs, job pages, Recruitment Services request, sign-in.
* Dashboards: employer (overview with a nine-step hiring checklist, organisation registration, vacancies and their required skills, post a job from an ETEN role, consent-based talent discovery, invitations, ATS pipeline, interviews and scorecards, hiring decisions and offers, recruitment outcomes, team and plan; see [`docs/recruiter/EMPLOYER_JOURNEY.md`](docs/recruiter/EMPLOYER_JOURNEY.md)), candidate (profile from the ETEN record, opportunities with explainable match, applications and invitations, privacy and discovery consent) and consultant (engagements, shortlists, service requests).
* ETEN pages moved into the `src/app/(eten)` route group so they keep the ETEN shell. Their URLs did not change.

## AI agents (Career Coach and Talent Assistant)

Both products now have a Claude-powered assistant: the **ETEN Career Coach** for members (gap to target role, what to learn next, CV review, GitHub work) and the **Recruiter Talent Assistant** for employers (opted-in talent search, explained matches, pipeline summaries, outreach drafts). Both are read-only and keep the consent and privacy rules. Setup (API key, optional GitHub OAuth app) and guardrails: [`docs/agents/AGENTS.md`](docs/agents/AGENTS.md).

## 1. Quick start

```bash
npm install
npm run dev          # http://localhost:3000  → redirects to /career
npm test             # unit tests (domain logic, policy, integration rules, Recruiter, international SEO, Blog & Press, Google job pages, platform analytics, skill badges, AI agents)
npm run typecheck
npm run build        # production build
npm run preview:build  # click-through previews → preview-dist/ (home /, ETEN app /app/, Recruiter /recruiter/, Blog & Press)
```

Requirements: Node.js 20+.

Use the **View as** selector in the top bar to switch between *Member*, *Skills Assessor* and *ETEN Administrator*. In the browser preview, all changes are saved to `localStorage`. Use **Reset demo data** in the footer to start again.

The API routes (`/api/...`) fail closed in production builds until they are wired to ETEN authentication. To try them locally with `next start`, set `ETEN_DEMO_MODE=1`.

### Deploying the preview to Cloudflare Workers

`wrangler.jsonc` serves `preview-dist/` as static assets. In Cloudflare (Workers → connect this GitHub repo):

- Build command: `npm run preview:build`
- Deploy command: `npx wrangler deploy`
- Environment variable: `NODE_VERSION` = `22`

The `name` in `wrangler.jsonc` must match the Worker's name in the dashboard. Also set `SITE_URL` (the live origin) so canonical, hreflang and sitemap URLs are correct; see [`docs/seo/INTERNATIONAL_SEO.md`](docs/seo/INTERNATIONAL_SEO.md) for the country pages, `sitemap.xml` and `robots.txt` the build produces. The Worker in `worker/index.ts` also serves the shareable skill badges (`/verify/<id>`, `/api/badges`) from a KV namespace that `wrangler deploy` creates; see [`docs/badges/SKILL_BADGES.md`](docs/badges/SKILL_BADGES.md). This deploys the public home page at `/` (from `landing/template.html`), the click-through app at `/app/`, and the Blog and Press pages for both products (from `content/`, see [`content/README.md`](content/README.md)), and real Recruiter vacancies at `/recruiter/jobs/` with Google JobPosting markup (see [`content/recruiter/jobs/README.md`](content/recruiter/jobs/README.md)). It does not deploy the Next.js server or its API routes. The same Worker also serves the AI assistants (`/api/agent/*`, `/api/github/*`) on sample data; add the `ANTHROPIC_API_KEY` secret to switch them on (see [`docs/agents/AGENTS.md`](docs/agents/AGENTS.md)).

## 2. What's included (PRD coverage)

| PRD module | Where | Notes |
|---|---|---|
| 6.1 Personal Development Dashboard (DASH-001–010) | `/career` | Profile completeness shown separately from identity verification; target role with *verified vs self-reported vs to develop* coverage; next actions; Academy, mentorship, Pods, portfolio and timeline cards. |
| 6.2 Career Path Navigator (CAREER-001–010) | `/career/paths`, `/career/paths/[domainId]`, `/career/roles/[roleId]` | 8 domains, 31 roles across entry, mid, senior and lead; alternative cross-domain routes; gap view; set target role; owner, version and review dates. |
| 6.3 Skills Intelligence & Assessment (SKILL-001–010) | `/career/skills` | 4-level scale (Beginner, Intermediate, Advanced, Expert). Provenance is always shown: **Self-declared → Self-assessed → Assessed → Evidence-validated**. Guided self-assessment, request for formal assessment or evidence review, versioned assessment history. |
| 6.4 Recommendations (REC-001–009) | `/career/plan` | Transparent rules engine (`src/domain/recommendations.ts`). Every item shows *why* and the rule ID. Members can accept, save, dismiss, restore or report items. Completion is self-marked only where the member can verify it. |
| 6.5 Portfolio (PORT-001–009) | `/career/portfolio` | Entries are labelled *member-submitted* until reviewed. Each item can be private, shared with the mentor or public. Members can request reviews and see reviewer feedback. |
| 6.6 Academy integration (ACADEMY-001–008) | `/career/learning`, `/api/integrations/academy/webhook` | Deep links plus a status read-model. Webhooks are signed (HMAC) and idempotent, out-of-order events are handled, and completion is shown only after `completion.confirmed`. |
| 6.7 Mentorship integration (MENTOR-001–005) | `/career/mentorship` | Explicit, per-section sharing switches; a preview of what the mentor sees; milestones linked to goals; feedback can be added to the portfolio if the member opts in. |
| 6.8 Pods integration (POD-001–005) | `/career/pods` | Pod suggestions, development activities, linking activities to goals; Pod Leaders see aggregates only. |
| 6.9 Admin & analytics (ADMIN-001–009) | `/admin/talent` | Aggregates by provenance, pathway adoption, assessment and Academy funnels, Pod participation (with fewer than 10 suppressed), freshness and definitions, CSV export, review queue, content versioning with SME sign-off, webhook replay demo, audit log. |
| Platform analytics (Expervia) | `/admin/analytics`, `/api/admin/analytics` | Sign-ups, skill verifications and hires across ETEN Talent and Expervia Recruiter: period and country filters, change vs previous period, country cells under 10 suppressed, CSV export, and a live Recruiter pipeline that reuses the employer Outcomes calculation (`src/domain/platformAnalytics.ts`). Monthly figures are sample data. |
| 13 AI safety | `src/features/career/CareerGuide.tsx`, `src/agent/` | "Explain my gaps" panel stays deterministic. The Career Coach (Claude) is labelled assistive, grounded through read-only tools, and cannot change levels. See `docs/agents/AGENTS.md`. |

**Deliberately not built** (per PRD non-goals): authentication, registration, verification, LMS features, booking and payments, and a public recruitment marketplace.

## 3. Architecture

```
src/
  app/                    Next.js App Router: pages (thin) + API route handlers
    career/...            Member area: "Career & Development" (PRD §8 navigation)
    admin/talent/         Talent Intelligence admin (extends ETEN Admin Console)
    api/...               Illustrative API boundaries (PRD §10)
  features/<module>/      One folder per PRD module: the screens ("use client")
  components/             Shared UI kit (Card, LevelMeter, ProvenanceBadge, Modal…) + AppShell
  domain/                 Pure, framework-free business logic: the heart of the module
    types.ts              Logical data model (PRD §9)
    proficiency.ts        4-level scale + provenance resolution rules
    gap.ts                Role-vs-member gap computation
    recommendations.ts    Rules-based recommendation engine (versioned)
    academySync.ts        Idempotent Academy webhook reducer
    permissions.ts        Role/permission matrix + cohort suppression
  data/                   SAMPLE content: taxonomy, catalogue, member, analytics
  services/api.ts         Service interfaces: the integration seam
  server/                 Server-only: auth stub, demo service implementation
  state/                  Client demo store (localStorage) + derived selectors
  lib/nav.tsx             Navigation abstraction (Next router or hash router)
  preview/                Single-file preview entry (not part of the production app)
db/migrations/            PostgreSQL up/down migration (additive ti_* tables)
tests/                    Vitest unit tests
```

**Key design choices**

- **The domain logic is pure TypeScript** with no React or Next imports. Port it as-is to whatever backend ETEN runs; the tests come with it.
- **Pages are thin.** Each route renders one feature view. To drop a module into ETEN, mount its view under ETEN's own layout.
- **One routing contract.** Components use `AppLink`/`useNav` from `src/lib/nav.tsx`, and all URLs live in the `R` table there.
- **Provenance is structural, not cosmetic.** `skillStanding()` decides what level and source to show. Pending reviews never change a level, and self-declared levels can never carry a verified label. Both the meter fill (solid vs hatched) and the badge carry this, so it never relies on colour alone.
- **Systems of record are respected.** Academy owns enrolment and completion. Mentorship owns sessions, notes and payments. Pods own membership. ETEN stores links, read-models and its own development data only.

## 4. Integration guide for ETEN engineers

Work through these in order. Each one replaces sample behaviour with the real system.

1. **Discovery first (PRD Phase 0).** Map ETEN's actual framework, auth, member model, Pods, Mentorship and Admin Console before merging. If ETEN isn't Next.js, keep `src/domain`, `src/services/api.ts`, the migration and the tests, and port the views.
2. **Authentication.** Replace `src/server/auth.ts` with ETEN's existing session lookup. Do not add a second auth system. All role checks in API routes must use `can()` from `src/domain/permissions.ts` **on the server**.
3. **Database.** Adapt `db/migrations/001_talent_intelligence.up.sql` to ETEN's migration tool and point `member_id` columns at the existing member table. The migration is additive (new `ti_*` tables only), and `…down.sql` rolls it back. Both were verified on PostgreSQL 16.
4. **Services.** Implement the interfaces in `src/services/api.ts` against the real database and modules, then export them from `src/server/services.ts`.
5. **Client state.** `src/state/store.tsx` is a demo store. Replace each action body with a call to the matching API (React Query/SWR or server actions). The component tree stays the same.
6. **Expervia Academy.** Confirm the API, the identity mapping and the webhook signing scheme with the Academy team. Set `ACADEMY_WEBHOOK_SECRET` (see `.env.example`). Move `applyAcademyEvents` into a worker that writes `ti_learning_integration_event` (the unique `source_event_id` is the idempotency key) and `ti_learning_record`. Until this is in place, show the deep links only, as the Learning page does now.
7. **Mentorship & Pods.** Replace `CommunityGateway` with reads from the existing modules. Keep the sharing switches as the consent source (`ti_mentorship_milestone_link.permission_scope`).
8. **Content.** Have subject-matter experts review `src/data/taxonomy.ts` (domains, roles, competencies, levels) and load it into `ti_*` tables. The AI Engineering domain is deliberately left *in review*.
9. **AI (optional, later).** Call a provider only from a server route, send only the inputs listed in `groundingInputs`, label the output, keep the report button, and never write to assessment tables.
10. **Branding.** Map the CSS variables at the top of `src/app/globals.css` to ETEN's design tokens and replace `AppShell` with ETEN's navigation, adding a top-level **Career & Development** entry.

### API routes (illustrative; rename to ETEN conventions)

| Method & path | Purpose |
|---|---|
| `GET /api/career/pathways` | Published domains + roles (drafts for admins) |
| `GET /api/members/me/gap?roleId=` | Signed-in member's gap view for a role |
| `GET /api/members/me/recommendations` | Rules-based recommendations with rationale |
| `POST /api/integrations/academy/webhook` | Signed Academy events → idempotent sync |

Still to add during integration: skills CRUD, assessment submission and outcome endpoints (assessor-assignment check), portfolio CRUD and file upload (with malware scanning), goals/actions, sharing settings, admin aggregate queries and export logging.

## 5. Testing

`npm test` runs 33 unit tests across:

- **Provenance rules:** a self-declared skill is never shown as verified; pending or changes-requested reviews don't count; rubric versions are kept.
- **Gap view:** verified and self-reported coverage are never blended.
- **Recommendations:** every item has a rationale, rule and version; no unpublished or completed courses; validation is suggested for unverified claims.
- **Academy sync:** idempotency, out-of-order events, no regression after completion, signature and identity rejection, no inferred completion.
- **Permissions:** only assigned assessors record outcomes; mentors see only what's shared; Pod Leaders never see assessment detail; cohorts under 10 are suppressed.
- **Taxonomy integrity:** all cross-references resolve.

The member flow (request evidence review → assessor approves → skill shows *Evidence-validated* and the portfolio item shows *Independently reviewed*) was also exercised in a headless browser.

Still needed before production (PRD §17–18): integration tests against ETEN's database, end-to-end tests in ETEN's suite, ETEN regression, security testing (authorisation, uploads, webhook), accessibility audit, and performance budgets.

## 6. Known limitations

- Sample data only. No figure on the admin page is real, and no Academy status is real progress.
- The demo store runs in the browser. Nothing is shared between users or devices.
- Pod Leader and Mentor views are represented by policy and member-side previews, not by separate dashboards.
- File uploads are described but not implemented. They need ETEN's storage and malware-scanning approach (PRD §20).
- Fonts load from Google Fonts. Self-host them if ETEN's CSP requires it.

## 7. Design note

Feature ideas drew on common talent-platform patterns (learning journeys, career path maps, capability records). The layout, visual design, wording and branding are original to Expervia/ETEN. No competitor design, text or assets were copied (PRD §2.3).
