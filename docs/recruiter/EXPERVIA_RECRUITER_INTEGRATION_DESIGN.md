# Expervia Recruiter: integration design

**Status:** proposed, for review before production integration · **Date:** 15 December 2026
**Scope:** how the dedicated Expervia Recruiter homepage, its frontend routes, authentication and the shared Talent Intelligence backend work together.
**Sources:** *Expervia Recruiter Strategy & Comprehensive PRD v1.0*, *Expervia Recruiter Master Development Prompt*, *Expervia Recruiter Concept Paper*, and an audit of this repository.

> **Principle: independent product experience, shared talent infrastructure.**
> Recruiter looks and navigates like its own commercial product. Underneath, it is a module of the same Next.js application, using the same identity, the same database and the same Talent Intelligence domain logic. There is no second backend, no second user store and no second auth system.

---

## 1. What exists today (audit summary)

| Area | Current state in this repo | What Recruiter does with it |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript. Thin pages under `src/app`, feature views under `src/features`, pure domain logic under `src/domain`. | Same app, same conventions. Recruiter adds `src/app/recruiter`, `src/features/recruiter`, `src/domain/recruiter`. |
| Routing contract | `src/lib/nav.tsx` (`AppLink`, `useNav`, route table `R`) lets the same views run under Next routing or a hash router for the static preview. | Recruiter has its own route table `RR` in `src/lib/recruiterNav.tsx` and uses the same `AppLink`/`useNav`. |
| Layout | Root layout wrapped every page in the ETEN `AppShell`. | ETEN pages move into a route group `src/app/(eten)/` that keeps the ETEN shell. URLs do not change. `/recruiter` gets its own layout and shell. |
| Authentication | `src/server/auth.ts` is a stub that fails closed in production until wired to ETEN's real session. | Recruiter API routes call the **same** `getSessionUser()`. Recruiter adds role assignments on top; it never creates its own login. |
| Data model | Additive PostgreSQL migration `db/migrations/001_*` (`ti_*` tables keyed by ETEN `member_id`). | `002_recruiter` adds `rc_*` tables only, keyed to the same member/user ID and to `ti_skill`. Nothing is copied or altered. |
| Skills intelligence | `skillStanding()` (provenance rules), `computeGap()`, taxonomy of 8 domains, 31 roles and their competencies. | Vacancy competencies use TI skill IDs. Matching calls `skillStanding()` so provenance is enforced in one place. Job posts can start from a TI role template. |
| Permissions | `src/domain/permissions.ts`, a role/action matrix for ETEN roles. | `src/domain/recruiter/permissions.ts` adds recruiter roles and an **organisation-scope** check (tenant isolation) using the same pattern. |
| Academy | Deep links plus a signed, idempotent webhook read-model. | Recruiter reads the same learning read-model for "learning recommendations"; it creates no learning records. |
| Deployment | Static click-through preview (`npm run preview:build` → `preview-dist/`) served by a Cloudflare Worker. Home at `/`, app at `/app/`. | Build also emits `preview-dist/recruiter/index.html`, served at `/recruiter/`. Existing outputs are unchanged. |
| Not present | Real auth, real DB connection, notifications, file storage, payments. | Recruiter does not invent these. Each is listed as an integration seam in §7. |

---

## 2. Three layers

```
 ┌──────────────────────────────── Layer A: public product website ───────────────────────────────┐
 │  /recruiter                Homepage (no login)                                                  │
 │  /recruiter/jobs           Published vacancies          /recruiter/employers   For employers    │
 │  /recruiter/services       Request recruitment services /recruiter/candidates  For candidates   │
 │  /recruiter/sign-in        "Continue with your Expervia account" (shared identity)              │
 └─────────────────────────────────────────────────────────────────────────────────────────────────┘
 ┌──────────────────────────────── Layer B: recruitment application ──────────────────────────────┐
 │  /recruiter/employer/*     Employer workspace (org-scoped)                                      │
 │  /recruiter/candidate/*    Candidate dashboard (the signed-in member's own data)               │
 │  /recruiter/consultant/*   Expervia consultant workspace (assigned engagements only)           │
 │  /api/recruiter/*          Route handlers: authN via shared session, authZ via recruiter policy │
 └─────────────────────────────────────────────────────────────────────────────────────────────────┘
 ┌──────────────────────────────── Layer C: shared talent infrastructure ─────────────────────────┐
 │  ETEN identity & member profile · ti_* skills, assessments, portfolio · taxonomy · Academy model │
 │  src/domain/proficiency.ts · gap.ts · taxonomy · services/api.ts · one PostgreSQL database      │
 └─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Layers A and B have their own presentation (Recruiter brand, navigation and shell). Layer C is shared and owned by ETEN / Talent Intelligence.

---

## 3. Frontend routes and navigation

### 3.1 Route map

| URL | Audience | Auth | Notes |
|---|---|---|---|
| `/recruiter` | Everyone | Public | Homepage: hero, value proposition, solutions for employers, candidates and consultants, how it works, talent intelligence, services, opportunities, CTAs, footer. |
| `/recruiter/jobs` | Everyone | Public | Published vacancies only. Draft, paused and closed vacancies are never public. |
| `/recruiter/employers`, `/recruiter/candidates` | Everyone | Public | Audience landing pages, with illustrative plans on the employers page. |
| `/recruiter/jobs/[id]` | Everyone | Public; applying needs sign-in | Shareable job page. |
| `/recruiter/services` | Organisations | Public form; submission creates a lead | "Request Recruitment Services". |
| `/recruiter/sign-in` | Everyone | – | Single sign-in through the shared identity provider; then routes by role. |
| `/recruiter/employer`, `…/vacancies`, `…/pipeline`, `…/talent` | Employer admin, recruiter, hiring manager | Session + org membership | Every query is filtered by the caller's `organisation_id`. |
| `/recruiter/candidate`, `…/profile`, `…/applications`, `…/privacy` | Candidate / ETEN member | Session | Reads Talent Intelligence data for the same member ID. |
| `/recruiter/consultant`, `…/engagements` | Expervia consultant | Session + Expervia staff role | Only engagements assigned to the consultant. |

### 3.2 Navigation

* **Public nav** (logged out): Home · For Employers · For Candidates · Find Jobs · Find Talent · Recruitment Services · Sign in · Get started.
* **App nav** (signed in) adapts to the active role: employer, candidate or consultant. A user holding several roles (for example, an ETEN member who is also a hiring manager) gets a workspace switcher, not a second account.
* Recruiter never shows the ETEN Career & Development sub-navigation, and ETEN never shows Recruiter's. They link to each other only where useful: the candidate dashboard links to "Improve my skills record in ETEN", and the ETEN landing page footer links to Recruiter.

### 3.3 How the route group works

```
src/app/
  layout.tsx            html/body + fonts only (shared)
  (eten)/layout.tsx     ETEN Providers + AppShell        → /career/*, /admin/talent
  (eten)/career/...     (moved, URLs unchanged)
  recruiter/layout.tsx  Recruiter providers + RecruiterShell → /recruiter/*
  api/recruiter/...     Recruiter route handlers
```

Route groups in parentheses do not appear in the URL, so every existing ETEN link keeps working.

---

## 4. The subdomain: recruiter.experviatechnologies.com

The product is built at the path `/recruiter` so it ships today on the existing deployment. Moving it to its own host later is a **routing change only**, with no code fork.

**Production Next.js app.** Add a `proxy.ts` (Next 16's name for middleware) that rewrites by host:

```ts
// proxy.ts (sketch — add when the subdomain goes live)
export function proxy(req: NextRequest) {
  const host = req.headers.get('host') ?? '';
  const { pathname } = req.nextUrl;
  if (host.startsWith('recruiter.') && !pathname.startsWith('/recruiter') && !pathname.startsWith('/api') && !pathname.startsWith('/_next')) {
    return NextResponse.rewrite(new URL(`/recruiter${pathname === '/' ? '' : pathname}`, req.url));
  }
  // Optional: send old path-based links to the subdomain with a 308.
}
```

* `recruiter.experviatechnologies.com/` → renders `/recruiter`; `/jobs` → `/recruiter/jobs`, and so on.
* Links inside Recruiter are built from the `RR` route table, which can drop the `/recruiter` prefix when `NEXT_PUBLIC_RECRUITER_HOST` is set.
* `/api/*` is shared by both hosts. CORS is not needed because both hosts call their own origin.

**Static preview on Cloudflare.** Add `recruiter.experviatechnologies.com` as a Custom Domain on the same Worker, and add a small Worker script that serves `/recruiter/index.html` when the host starts with `recruiter.`. This is documented but not switched on; DNS for the domain is a management action.

**Cookies.** The shared session cookie is set with `Domain=.experviatechnologies.com; Secure; HttpOnly; SameSite=Lax`, so a person signed in on ETEN is also signed in on Recruiter, and vice versa.

---

## 5. Authentication and identity: one account

1. **One identity provider.** ETEN's existing auth is the only login. Recruiter's sign-in page is a branded entry point to it ("Continue with your Expervia account"). `src/server/auth.ts → getSessionUser()` is the single function both products call.
2. **Account types, not separate accounts.** An employer user who is not an ETEN member is created in the **same** identity store with an `account_type` of `employer`. They do not get ETEN community access unless they also join ETEN.
3. **Roles are assignments.** Recruiter roles live in `rc_organisation_member` (employer roles per organisation) and `rc_staff_role` (Expervia consultant, recruitment admin). A user can hold several, so an ETEN member who is also a hiring manager switches workspace instead of signing in again.
4. **Server-side checks.** Every `/api/recruiter/*` handler: (a) gets the session, (b) checks `canRecruit(role, action)`, (c) checks the organisation scope with `inOrgScope()`, (d) writes an audit event for sensitive reads and every state change. The UI hides controls but is never the enforcement point.
5. **Preview.** The static preview has no server, so "Sign in" offers three demo personas (Employer, Candidate, Consultant). The candidate persona is the **same** sample ETEN member used by the Talent Intelligence preview, and both previews read the same browser storage, so a skill you change in `/app/` shows up in the Recruiter candidate profile.

---

## 6. Shared backend and data ownership

### 6.1 Who owns what

| Data | System of record | Recruiter access |
|---|---|---|
| Identity, member profile | ETEN | Read via session and member ID. Never copied. |
| Skills, provenance, assessments, portfolio | Talent Intelligence (`ti_*`) | Read-only **consent-scoped projection** (see §6.3). Recruiter cannot change a skill level. |
| Learning progress and completion | Expervia Academy (via TI read-model) | Read for recommendations only. Completion is never treated as proof of competence. |
| Organisations, vacancies, applications, pipeline, interviews, scorecards, engagements, shortlists | **Recruiter** (`rc_*`) | Owner. |
| Discovery consent, invitations, disclosure log | **Recruiter**, controlled by the candidate | Owner; candidate can view and withdraw. |

### 6.2 New tables (additive, `db/migrations/002_recruiter.up.sql`)

`rc_plan` (configurable plans, no hard-coded prices), `rc_organisation`, `rc_organisation_member`, `rc_staff_role`, `rc_vacancy` (→ `ti_career_role` template), `rc_vacancy_competency` (→ `ti_skill`), `rc_application` (idempotency key, one active application per candidate and vacancy), `rc_stage_event` (rejection requires a reason), `rc_application_note`, `rc_interview`, `rc_scorecard`, `rc_discovery_consent`, `rc_consent_history`, `rc_invitation`, `rc_disclosure_event`, `rc_service_request`, `rc_engagement`, `rc_engagement_vacancy`, `rc_shortlist`, `rc_audit_event`. Up and down migrations were applied and rolled back twice on PostgreSQL 16 together with `001`. All reference the existing member/user table by ID. The down migration drops only these tables.

### 6.3 Consent-first discovery

* Default is **off**. ETEN membership, Pod membership, Academy enrolment or a public portfolio link never imply consent.
* The candidate chooses a **disclosure scope**: `card` (headline, verified skills summary, location band, availability) or `profile` (adds portfolio items they marked public, assessment summaries). Pod discussions, mentorship notes and private portfolio items are never in any scope.
* Employers see only `card` data in search. Full profile is disclosed only after the candidate accepts an invitation or applies. Each disclosure writes `rc_disclosure_event` (who, what scope, why).
* Withdrawing consent removes the candidate from future searches immediately; existing applications follow the retention policy.
* The projection is built by `toDiscoveryCard()` in `src/domain/recruiter/consent.ts`, which is unit-tested to return nothing for non-consenting members.

### 6.4 Explainable matching (no AI decisions)

`src/domain/recruiter/matching.ts` compares a vacancy's competencies (TI skill IDs, required level, required or preferred) with the candidate's **skill standing** from `skillStanding()`. It returns, per requirement, *met and verified*, *met but self-reported*, *below level* or *not recorded*, with the evidence source, plus a headline that separates verified coverage from claimed coverage. It never ranks on protected characteristics, never rejects, and never changes a stage; a human moves candidates through the pipeline. A future AI copilot would call the same function and may only add a labelled, reviewable summary.

### 6.5 APIs

Recruiter routes live in the same app under `/api/recruiter/*`. This change adds two reference handlers; the rest follow the same pattern during integration.

| Method & path | Auth | Purpose |
|---|---|---|
| `GET /api/recruiter/vacancies` | Public | Published vacancies only, no internal fields. |
| `GET /api/recruiter/talent?vacancyId=` | Employer role + org scope | Consenting candidates as discovery cards with explainable match. |
| *(later)* `POST /api/recruiter/applications` | Candidate | Idempotency key per vacancy and candidate. |
| *(later)* `POST /api/recruiter/applications/:id/stage` | Employer role + org scope | Validated transition, writes `rc_stage_event`. |
| *(later)* `PUT /api/recruiter/me/consent` | Candidate | Grant, change or withdraw discovery consent. |

`src/server/recruiterSession.ts` turns the shared ETEN session into a Recruiter principal. Service interfaces are in `src/services/recruiterApi.ts`, next to the existing `src/services/api.ts`, and are implemented against the same database.

---

## 7. What is real and what is sample in this build

| Built and working in the preview | Sample or not connected |
|---|---|
| Dedicated Recruiter homepage, brand, public and in-app navigation | Vacancies, employers, candidates and engagements are **sample data**, labelled on screen |
| Employer workspace: overview, vacancies, post a job (from a TI role template), ATS pipeline with validated stage moves and history, consented talent discovery with explainable match, invitations | No real database, auth, email, calendar, file storage or payments |
| Candidate dashboard: profile read from the shared TI record with provenance, discovery consent controls, opportunities with match, applications, invitations, learning links | Plans and prices are illustrative and configurable, not approved |
| Consultant workspace: engagements, service requests, shortlists, placement tracking | Subdomain not live; DNS and Worker route are management actions |
| Domain logic and tests: pipeline, consent, matching, tenant scope | No AI provider is connected |

---

## 8. Phasing

1. **Now (this change):** route group split, Recruiter homepage and shell, three dashboards with sample data, domain logic and tests, migration draft, two reference API handlers, preview build.
2. **Integration:** wire `getSessionUser()` to ETEN auth; run `002_recruiter` on staging; implement `recruiterApi` services; replace the demo store actions with API calls.
3. **Pilot:** a small group of design-partner employers, managed and self-service vacancies, consent pilot with ETEN members.
4. **Later:** subdomain switch, notifications, calendar, file uploads with scanning, subscriptions and payment provider, AI copilot.

## 9. Decisions needed from management

1. Approve `recruiter.experviatechnologies.com` and who manages its DNS.
2. Confirm that ETEN's identity store may hold employer accounts (account type `employer`).
3. Approve the discovery consent wording and the two disclosure scopes, after Nigeria Data Protection Act review.
4. Confirm pilot pricing and whether subscriptions are in scope for the pilot.
5. Name the owner of Recruitment Services operations (consultant assignment, client contracts).

---

## 10. Where things are in the code

| Concern | Files |
|---|---|
| Routes (Next.js) | `src/app/recruiter/**` (one thin page per route), `src/app/recruiter/layout.tsx`, `providers.tsx`, `recruiter.css` |
| ETEN routes (unchanged URLs) | `src/app/(eten)/career/**`, `src/app/(eten)/admin/**`, `src/app/(eten)/layout.tsx` |
| Views | `src/features/recruiter/` — `RecruiterShell`, `PublicViews`, `EmployerViews`, `CandidateViews`, `ConsultantViews`, `common`, `routes` |
| Domain rules | `src/domain/recruiter/` — `types`, `pipeline`, `consent`, `matching`, `permissions`, `vacancy` |
| Demo state | `src/state/recruiterStore.tsx` (reads candidate skills from the shared `src/state/store.tsx`) |
| Sample data | `src/data/recruiter/sample.ts` (all fictional, labelled on screen) |
| Backend seams | `src/services/recruiterApi.ts`, `src/server/recruiterSession.ts`, `src/app/api/recruiter/**` |
| Database | `db/migrations/002_recruiter.up.sql` / `.down.sql` |
| Tests | `tests/recruiter.test.ts` |
| Preview | `src/preview/recruiter.tsx` → `preview-dist/recruiter/index.html` |

## 11. Trying the preview

1. Open `/recruiter/`. Sign in as **Candidate** and open *Privacy & discovery*: discovery is off, so employers cannot find Adaeze.
2. Turn discovery on. Switch the workspace to **Employer**, open *Talent discovery*: Adaeze now appears. Invite her.
3. Switch to **Candidate**, open *Applications & invitations*, accept. Switch to **Employer**: she is in the pipeline, and the disclosure is logged on her privacy page.
4. Open `/app/` (ETEN), change one of Adaeze's skills, and reload Recruiter: her profile and match change, because both read the same record.
