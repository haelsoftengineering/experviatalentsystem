# Shareable verified-skill badges

Members can turn a **verified** skill into a public badge, add it to their LinkedIn profile, and post it. Each badge has
its own verification page that anyone can open.

## Rules

| Skill source | Can become a badge? |
|---|---|
| Structured ETEN assessment, approved by an assessor (`formally_assessed`) | Yes |
| Evidence review, approved by an assessor (`evidence_validated`) | Yes |
| Self-declared or self-assessed level | No |
| A review still pending, or sent back with changes requested | No |
| Evidence that no assessor has reviewed (portfolio items, connected GitHub repositories) | No, until an assessor approves an evidence review |

* **The server decides.** The badge API re-reads the member's record before issuing. A level that is only verified in
  the browser's demo data is refused.
* **Members choose.** Nothing is public until the member presses *Share badge* and confirms what will be shown.
  *Stop sharing* works at any time. The link then says "No longer shared" and shows nothing about the holder.
  Sharing again brings back the same link, so LinkedIn entries keep working.
* **Always current.** The verification page re-checks the assessment record on every view. If the member has a newer
  verified result it says *Verified, since updated*; if the result is no longer approved it says *No longer verified*.
* **Minimal public data.** Name, skill, level, how it was verified, date, rubric and framework versions, credential ID.
  Not shown: assessor names, feedback, answers, other skills, member ID. Pages carry `noindex`.

## Where it lives

| Piece | File |
|---|---|
| Rules (eligibility, state, LinkedIn links, IDs) | `src/domain/badges.ts` |
| Badge artwork (SVG) and LinkedIn preview images | `src/lib/badgeArt.ts`, `src/assets/badges/*.jpg` (regenerate with `node scripts/badges/render-og.mjs`) |
| Issue, withdraw, verify | `src/server/badges/service.ts` |
| Routes and public page | `src/server/badges/http.ts`, `src/server/badges/page.ts` |
| Worker entry | `worker/index.ts` |
| Member screen | My Skills → **Badges** tab (`src/features/skills/BadgesPanel.tsx`); verified rows also get a *Badge* button |
| ETEN database table | `db/migrations/003_skill_badges.up.sql` |
| Tests | `tests/badges.test.ts` |

Routes: `GET /verify/<id>` (public page), `GET /verify/<id>/badge.svg` (image), `GET|POST /api/badges`,
`DELETE /api/badges/<id>`.

## LinkedIn

* **Add to profile** opens LinkedIn's *Licenses & certifications* form pre-filled with the badge name, issuer
  (Expervia Technologies), issue month, credential ID and the verification URL, which LinkedIn shows as
  *Show credential*. To link the issuer to the Expervia LinkedIn company page instead of plain text, set the Worker
  variable `LINKEDIN_ORGANIZATION_ID` to the page's numeric ID.
* **Post on LinkedIn** opens LinkedIn's share dialog with the verification URL. LinkedIn builds the preview card from
  the page's Open Graph tags and a 1200 × 627 image for the level and route. LinkedIn no longer accepts pre-filled post
  text, so *Copy post text* puts a suggested caption on the clipboard.

## Deploying (Cloudflare Workers)

`wrangler.jsonc` now has a Worker entry (`worker/index.ts`) in front of the static preview, and a KV namespace bound as
`BADGES`. The namespace has no `id` on purpose: `wrangler deploy` 4.45+ creates it on the first deploy and links it to
the Worker. If the deploy log says it couldn't create it, create a KV namespace named e.g. `experviatalentsystem-badges`
in the Cloudflare dashboard (Storage & Databases → KV) and add its id to the `kv_namespaces` entry.

`BADGES_DEMO_MODE = "1"` (in `vars`) lets every visitor manage the fictional sample member's badges, because the preview
has no sign-in. Remove it once ETEN sign-in is connected; the member API then fails closed (401) while verification
pages keep working.

## Integrating with ETEN

1. Replace `sampleRecords` (`src/server/badges/sampleRecords.ts`) with a source that reads the member's profile,
   declared skills and assessment records from ETEN's database.
2. Resolve `memberId` from the ETEN session instead of `BADGES_DEMO_MODE`.
3. Either keep KV or implement `KeyValueStore` over the `ti_skill_badge` table.
4. When an assessor withdraws or replaces a result, nothing extra is needed: pages re-check the record on each view.
