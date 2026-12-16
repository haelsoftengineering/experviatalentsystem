# AI agents: ETEN Career Coach and Recruiter Talent Assistant

Two assistants built on Claude (model `claude-opus-5-5`, Anthropic Messages API with tool use). They share one agent loop in `src/agent/core.ts`.

| | ETEN Career Coach | Recruiter Talent Assistant |
|---|---|---|
| Who uses it | ETEN members | Employer users (admin, recruiter, hiring manager) |
| Where | Floating "Career Coach" button on every ETEN Career & Development page | Floating "Talent Assistant" button in the signed-in employer workspace |
| Endpoint | `POST /api/agent/career` | `POST /api/agent/recruiter` |
| Code | `src/agent/careerCoach.ts` | `src/agent/talentAssistant.ts` |
| What it can do | Explain the gap to a target role, suggest next learning, review a CV, talk through GitHub work, explore career paths | Search opted-in talent for a vacancy, explain each match, summarise the pipeline, suggest interview focus, draft outreach |

## Guardrails (enforced in code, not only in the prompt)

- **Read-only tools.** Neither agent can change a skill level, verify a skill, move a candidate, send an invitation or reject anyone. People do that in the UI.
- **Identity comes from the session.** The member ID and the employer's organisations are bound into the tools on the server. The model cannot choose whose data it reads.
- **Consent first.** `search_talent` uses the same `toDiscoveryCard` gate as the talent page: only members with an active discovery opt-in appear, with only what they chose to share.
- **Tenant isolation.** Every vacancy and pipeline call checks `inOrgScope`. Another organisation's vacancy looks like it does not exist.
- **Role permissions.** `search_talent` and `get_pipeline` are only given to roles that hold `search_talent` / `view_applications`.
- **Never shared.** Mentorship notes and feedback, Pod discussions, private portfolio items and contact details are not available to either agent.
- **Honest provenance.** Verified, self-reported and GitHub evidence are always labelled separately. GitHub evidence is "not reviewed" and never changes a level.
- **Fairness.** The Talent Assistant is told never to use or infer personal characteristics and to present an order for review, not a decision.
- Refusals are handled with the API's server-side fallback (`fallbacks: "default"`); input sizes, conversation length and tool rounds are capped; the public preview is rate limited per IP (10 requests a minute).

Tests: `tests/agent.test.ts` (privacy, tenant scope, role gating, GitHub signing, the agent loop).

## CV review

The member attaches a PDF or text CV with the paperclip in the Career Coach. It goes to Claude as a document for that conversation only and is not stored. Word files must be saved as PDF first. Maximum 5 MB.

## GitHub connection

Members connect GitHub from **My Skills → GitHub evidence**. The sign-in asks for **no scopes**, so GitHub only grants read access to public information. On return we read the member's own public, non-fork repositories once (languages, up to 8 recent repos), build a short summary, sign it, and drop the access token. Recruiter employers see the summary only when the member switches on **Share my GitHub summary** in Recruiter → Privacy.

> Preview note: the signed summary is kept in the member's browser. In production, store it on the member record server-side (keyed by the ETEN member ID from the session).

## Setup

### 1. Claude API key (required for both agents)

1. Create a key at <https://platform.claude.com/settings/keys> (Claude Console).
2. Cloudflare dashboard → Workers & Pages → `experviatalentsystem` → Settings → Variables and Secrets → Add → type **Secret**, name `ANTHROPIC_API_KEY`, paste the key. Deploy.

Without the key the chat panels show "The assistant is not switched on yet".

### 2. GitHub OAuth app (optional, for GitHub connection)

1. GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App** (or create it under the Expervia organisation).
2. Application name: `ETEN Career Coach`. Homepage URL: your site, for example `https://talent.experviatechnologies.com`.
3. Authorization callback URL: `https://<your site>/api/github/callback`.
4. Register, then **Generate a new client secret**.
5. In Cloudflare add two secrets: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Deploy.

### Local development

Next.js: put `ANTHROPIC_API_KEY` (and optionally the GitHub values) in `.env.local`, run `ETEN_DEMO_MODE=1 npm run dev`.
Worker preview: put the same values in `.dev.vars`, run `npm run preview:build && npx wrangler dev`.

## Costs

Each chat message is one or more Claude calls (one per tool round, usually 2 to 3). The system prompt is cached. Effort is set to `medium` to keep replies quick. Watch usage in the Claude Console and lower the per-IP rate limit in `wrangler.jsonc` if needed.
