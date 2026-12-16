# Expervia Recruiter: the employer journey

An employer should get value from Recruiter without needing to understand the ETEN ecosystem. This document describes the nine-step journey as built, where each step lives, and the rules behind it.

| # | Step | Where | What the employer does | Rules |
|---|---|---|---|---|
| 1 | Register an organisation | `/recruiter/employers/register` (public), then *Organisation & team* | Three steps: organisation and administrator, optional first role, team invitations and plan, plus three commitments to candidates | Work email required (free mail domains refused), unique organisation name, all three commitments accepted. New organisations start **pending verification**: they can draft, define skills and see talent-pool counts; publishing and inviting open once Expervia verifies them. |
| 2 | Create a vacancy | *Post a job* | Start from a standard role or write their own | Hiring managers draft; recruiters and administrators publish. Only published, unexpired vacancies are public. |
| 3 | Define required competencies | *Post a job*, or *Job vacancies → Skills* on any vacancy | Choose required and preferred skills and the level for each (plain-language level descriptions) | Advisory warnings for no required skill, more than eight required, or every requirement at Expert. A live count shows how many consenting professionals fit. |
| 4 | Search consenting talent | *Find talent* | Search, filter, compare against a vacancy | Only people with an active opt-in appear. Counts shown before verification never include identities. |
| 5 | Review evidence of skills | *Find talent → Explain match*, *Candidate pipeline* | See per-skill evidence, its source, and whether it is verified | Verified (assessed, evidence-validated) and self-reported levels are never blended. A short guide explains each label in plain words. |
| 6 | Invite candidates | *Find talent → Invite*, *Invitations* | Send a personal invitation and track replies | One invitation per person per vacancy, no bulk messaging, verified organisations only. Fuller profiles are shared only if the candidate accepts. |
| 7 | Manage interviews | *Interviews*, or *Schedule interview* in the pipeline | Schedule with a panel, length and location; reschedule or cancel with a reason; submit structured scorecards | Scheduling moves earlier-stage candidates to Interview (recorded). Scorecards rate every required skill (1 not shown to 4 exceeds), carry a recommendation and a job-related note, and are never shown to candidates. |
| 8 | Make hiring decisions | *Hiring decisions* | Compare finalists, move to final review, make an offer, record acceptance or decline, reject | Every decision needs a job-related reason and goes into the decision record. Offers warn when there is no completed interview, no scorecard, or the panel disagrees. A candidate becomes Hired only when an offer is accepted. |
| 9 | Track recruitment outcomes | *Outcomes* | See hires, median time to hire, offer and invitation acceptance, funnel, sources, per-vacancy figures and rejection reasons; export CSV | Calculated only from the organisation's own records. The funnel counts rejected or withdrawn applications up to the furthest stage they reached. The CSV contains no candidate names. |

The employer overview shows these nine steps as a checklist with the next step highlighted, so a first-time employer always knows what to do next.

## Code

* Rules and calculations: `src/domain/recruiter/journey.ts` (registration checks, talent-pool counts, competency warnings, scorecard summaries, offer checks, outcomes, journey status). Tests: `tests/employer-journey.test.ts`.
* Screens: `src/features/recruiter/EmployerJourneyViews.tsx` (registration, checklist, skills editor, invitations, interviews, decisions, outcomes). Existing screens in `EmployerViews.tsx` now act for the active organisation instead of a fixed sample organisation.
* State: `src/state/recruiterStore.tsx` (`registerOrganisation`, `verifyOrganisation`, `inviteTeamMember`, `updateCompetencies`, `rescheduleInterview`, `cancelInterview`, `submitScorecard`, `makeOffer`, `recordOfferResponse`, `advanceWithReason`) and the `useEmployer()` hook.
* New data types: `Scorecard`, `Offer`, `HiringDecision`, and optional interview fields (`durationMins`, `where`, `cancelReason`, `scorecards`) in `src/domain/recruiter/types.ts`.
* Sample history: `src/data/recruiter/journeySample.ts` (a filled IT Service Desk Lead vacancy with interviews, offers, decisions and invitations).

## Preview-only behaviour

* **Preview: complete verification** stands in for Expervia's verification team.
* **Preview: accept / decline** on invitations plays a sample candidate's reply, because sample candidates cannot sign in. Adaeze Okafor (the shared ETEN member) still answers from her own candidate dashboard.
* Calendar invitations, offer letters and e-signature are not connected.

## For integration

* Enforce verification server-side: `canPublishOrInvite()` must gate `POST /api/recruiter/vacancies` (publish) and invitations.
* New tables: `rc_offer`, `rc_hiring_decision`, `rc_interview_scorecard`; extend `rc_interview` with duration, location and cancel reason. Scorecards and decisions are employer-internal and must never be returned to candidate endpoints.
* Organisation registration creates the organisation in the shared identity system without ETEN community access.
