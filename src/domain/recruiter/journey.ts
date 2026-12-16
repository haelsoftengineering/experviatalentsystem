/**
 * The employer journey (Recruiter PRD §7.1): register → vacancy → competencies → search consenting talent →
 * review evidence → invite → interview → decide → track outcomes.
 *
 * Pure rules and calculations so the same logic can run in the browser preview and behind /api/recruiter/*.
 * Nothing here decides for a person: it validates, summarises and counts.
 */
import type {
  Application, CandidateInvitation, CandidateRef, DiscoveryConsent, HiringDecision, Interview, Offer, Organisation,
  Recommendation, Scorecard, SkillEvidence, Stage, StageEvent, Vacancy, VacancyCompetency,
} from './types';
import { isDiscoverable } from './consent';
import { explainMatch } from './matching';
import { ACTIVE_STAGES } from './pipeline';

/* ── 1. Register an organisation ─────────────────────────────────── */

export interface RegistrationDraft {
  name: string;
  industry: string;
  sizeBand: Organisation['sizeBand'] | '';
  location: string;
  website: string;
  adminName: string;
  adminEmail: string;
  adminTitle: string;
  agreements: { genuineRoles: boolean; jobRelated: boolean; consent: boolean };
}

/** Free mail domains: an organisation must register with a work address so it can be verified. */
const FREE_MAIL = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'proton.me', 'protonmail.com', 'live.com', 'ymail.com'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export type RegistrationIssues = Partial<Record<'name' | 'industry' | 'sizeBand' | 'location' | 'adminName' | 'adminEmail' | 'agreements', string>>;

export function registrationIssues(d: RegistrationDraft, existingNames: string[] = []): RegistrationIssues {
  const out: RegistrationIssues = {};
  if (d.name.trim().length < 2) out.name = 'Enter your organisation’s registered name.';
  else if (existingNames.some((n) => n.trim().toLowerCase() === d.name.trim().toLowerCase())) out.name = 'An organisation with this name is already registered. Ask its administrator to invite you.';
  if (!d.industry) out.industry = 'Choose an industry.';
  if (!d.sizeBand) out.sizeBand = 'Choose a size.';
  if (d.location.trim().length < 2) out.location = 'Enter a city.';
  if (d.adminName.trim().length < 2) out.adminName = 'Enter your full name.';
  const email = d.adminEmail.trim().toLowerCase();
  if (!EMAIL.test(email)) out.adminEmail = 'Enter a valid work email address.';
  else if (FREE_MAIL.includes(email.split('@')[1])) out.adminEmail = 'Use your work email address so we can verify the organisation.';
  if (!d.agreements.genuineRoles || !d.agreements.jobRelated || !d.agreements.consent) out.agreements = 'Please accept all three commitments.';
  return out;
}

/**
 * Until Expervia verifies the organisation, it can draft vacancies, define competencies and see how many
 * consenting professionals fit. Publishing to the public jobs page and contacting candidates wait for
 * verification, so candidates are only ever approached by a checked organisation.
 */
export const canPublishOrInvite = (o: Pick<Organisation, 'verification'> | undefined) => o?.verification === 'verified';

/* ── 3–4. Competencies and the consenting talent pool ────────────── */

export interface TalentPool {
  /** Professionals currently open to discovery. */
  consenting: number;
  /** Meet every required competency at the target level with verified evidence. */
  allRequiredVerified: number;
  /** Meet every required competency, counting the candidate's own ratings too. */
  allRequiredAny: number;
  /** Meet at least half of the required competencies (any basis). */
  closeFit: number;
}

/**
 * How many consenting professionals fit a set of competencies. COUNTS ONLY: used before an employer is
 * verified and while drafting, so no identity is shown. Non-consenting people are never counted.
 */
export function talentPool(competencies: VacancyCompetency[], candidates: CandidateRef[], consents: DiscoveryConsent[], evidence: (id: string) => SkillEvidence[]): TalentPool {
  const open = candidates.filter((c) => isDiscoverable(consents.find((x) => x.candidateId === c.candidateId)));
  const out: TalentPool = { consenting: open.length, allRequiredVerified: 0, allRequiredAny: 0, closeFit: 0 };
  if (!competencies.some((c) => c.required)) return out;
  for (const c of open) {
    const m = explainMatch({ competencies }, evidence(c.candidateId));
    if (m.requiredMetVerified === m.required) out.allRequiredVerified++;
    if (m.requiredMetAny === m.required) out.allRequiredAny++;
    if (m.requiredMetAny * 2 >= m.required) out.closeFit++;
  }
  return out;
}

export const LEVEL_PLAIN: Record<1 | 2 | 3 | 4, { name: string; plain: string }> = {
  1: { name: 'Beginner', plain: 'Knows the basics and works with guidance' },
  2: { name: 'Intermediate', plain: 'Does routine work independently' },
  3: { name: 'Advanced', plain: 'Handles complex work and helps others' },
  4: { name: 'Expert', plain: 'Sets direction and is the go-to person' },
};

/** Warnings while defining competencies. Advisory only: the employer decides. */
export function competencyWarnings(cs: VacancyCompetency[]): string[] {
  const w: string[] = [];
  const req = cs.filter((c) => c.required);
  if (!req.length) w.push('Mark at least one competency as required so candidates and talent search know what matters most.');
  if (req.length > 8) w.push(`${req.length} required competencies is a lot. Long must-have lists put off good candidates; consider moving some to preferred.`);
  if (req.length >= 3 && req.every((c) => c.targetLevel === 4)) w.push('Every requirement is at Expert level. Check this matches the seniority and salary of the role.');
  return w;
}

/* ── 7. Interviews and scorecards ────────────────────────────────── */

export const RATING_LABEL: Record<1 | 2 | 3 | 4, string> = { 1: 'Not shown', 2: 'Partly shown', 3: 'Meets', 4: 'Exceeds' };
export const RECOMMENDATION_LABEL: Record<Recommendation, string> = { strong_yes: 'Strong yes', yes: 'Yes', no: 'No', strong_no: 'Strong no' };

export interface ScorecardSummary {
  count: number;
  /** Average rating per competency across interviewers (1–4). */
  bySkill: Record<string, number>;
  average: number | null;
  recommendations: Record<Recommendation, number>;
  /** Interviewers disagree: at least one yes and at least one no. */
  split: boolean;
}

export function summariseScorecards(cards: Scorecard[]): ScorecardSummary {
  const recommendations: Record<Recommendation, number> = { strong_yes: 0, yes: 0, no: 0, strong_no: 0 };
  const sums: Record<string, { t: number; n: number }> = {};
  let total = 0; let n = 0;
  for (const c of cards) {
    recommendations[c.recommendation]++;
    for (const r of c.ratings) {
      sums[r.skillId] ??= { t: 0, n: 0 };
      sums[r.skillId].t += r.rating; sums[r.skillId].n++;
      total += r.rating; n++;
    }
  }
  const bySkill = Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, Math.round((v.t / v.n) * 10) / 10]));
  const yes = recommendations.strong_yes + recommendations.yes;
  const no = recommendations.no + recommendations.strong_no;
  return { count: cards.length, bySkill, average: n ? Math.round((total / n) * 10) / 10 : null, recommendations, split: yes > 0 && no > 0 };
}

export function scorecardIssues(card: Pick<Scorecard, 'interviewer' | 'ratings' | 'notes'>, competencies: VacancyCompetency[]): string | null {
  if (!card.interviewer) return 'Choose who is submitting this scorecard.';
  const required = competencies.filter((c) => c.required).map((c) => c.skillId);
  const rated = new Set(card.ratings.map((r) => r.skillId));
  if (required.some((id) => !rated.has(id))) return 'Rate every required competency.';
  if (card.notes.trim().length < 10) return 'Add a short note with job-related evidence for your recommendation.';
  return null;
}

/* ── 8. Hiring decisions ─────────────────────────────────────────── */

/**
 * Checks before an offer. Blocking issues stop the offer; warnings are shown and the person decides.
 * A rationale is always required, so every decision can be explained later.
 */
export function offerChecks(app: Pick<Application, 'stage'>, interviews: Pick<Interview, 'status' | 'scorecards'>[], rationale: string): { blocking: string[]; warnings: string[] } {
  const blocking: string[] = [];
  const warnings: string[] = [];
  if (['hired', 'rejected', 'withdrawn', 'offer'].includes(app.stage)) blocking.push('This candidate already has a final outcome or an open offer.');
  if (rationale.trim().length < 15) blocking.push('Write a short, job-related reason for this decision.');
  const done = interviews.filter((i) => i.status === 'completed');
  if (!done.length) warnings.push('No completed interview is recorded for this candidate.');
  else if (!done.some((i) => (i.scorecards ?? []).length)) warnings.push('No interview scorecard has been submitted yet.');
  const sum = summariseScorecards(done.flatMap((i) => i.scorecards ?? []));
  if (sum.split) warnings.push('Interviewers disagree on this candidate. Consider discussing before you decide.');
  return { blocking, warnings };
}

/* ── 9. Recruitment outcomes ─────────────────────────────────────── */

const DAY = 86_400_000;
const days = (a: string, b: string) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY));
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

export type FunnelStep = 'applied' | 'reviewed' | 'interviewed' | 'offered' | 'hired';
export const FUNNEL_LABEL: Record<FunnelStep, string> = { applied: 'Applied', reviewed: 'Reviewed', interviewed: 'Interviewed', offered: 'Offered', hired: 'Hired' };

/** The furthest point an application reached, using its stage history (rejected people still count as interviewed). */
export function furthestStep(app: Application, events: StageEvent[], interviews: Interview[], offers: Offer[]): FunnelStep {
  const seen = new Set<Stage>([app.stage, ...events.filter((e) => e.applicationId === app.id).flatMap((e) => [e.to, ...(e.from ? [e.from] : [])])]);
  if (seen.has('hired')) return 'hired';
  if (seen.has('offer') || offers.some((o) => o.applicationId === app.id)) return 'offered';
  if (seen.has('interview') || seen.has('final_review') || interviews.some((i) => i.applicationId === app.id && i.status === 'completed')) return 'interviewed';
  const idx = (s: Stage) => ACTIVE_STAGES.indexOf(s);
  if ([...seen].some((s) => idx(s) > 0) || app.stage === 'rejected') return 'reviewed';
  return 'applied';
}

export interface Outcomes {
  funnel: Record<FunnelStep, number>;
  hires: number;
  /** Median days from application to hire. */
  medianDaysToHire: number | null;
  offerAcceptance: { extended: number; accepted: number; declined: number; rate: number | null };
  invitations: { sent: number; accepted: number; declined: number; awaiting: number; rate: number | null };
  bySource: { source: Application['source']; applications: number; hires: number }[];
  rejectionReasons: { reason: string; count: number }[];
  /** Hires who met every required competency with verified evidence. */
  verifiedHires: number;
  perVacancy: { vacancy: Vacancy; applications: number; interviewed: number; offered: number; hired: number; daysOpen: number; daysToFill: number | null }[];
}

export interface OutcomeInput {
  vacancies: Vacancy[];
  applications: Application[];
  stageEvents: StageEvent[];
  interviews: Interview[];
  offers: Offer[];
  invitations: CandidateInvitation[];
  evidence: (candidateId: string) => SkillEvidence[];
  today: string;
}

const FUNNEL_ORDER: FunnelStep[] = ['applied', 'reviewed', 'interviewed', 'offered', 'hired'];

export function recruitmentOutcomes(x: OutcomeInput): Outcomes {
  const reach = new Map(x.applications.map((a) => [a.id, furthestStep(a, x.stageEvents, x.interviews, x.offers)]));
  const atLeast = (a: Application, step: FunnelStep) => FUNNEL_ORDER.indexOf(reach.get(a.id)!) >= FUNNEL_ORDER.indexOf(step);
  const funnel = Object.fromEntries(FUNNEL_ORDER.map((st) => [st, x.applications.filter((a) => atLeast(a, st)).length])) as Record<FunnelStep, number>;

  const hiredAt = (a: Application) => x.stageEvents.find((e) => e.applicationId === a.id && e.to === 'hired')?.at;
  const hired = x.applications.filter((a) => a.stage === 'hired');
  const ttH = hired.map((a) => { const h = hiredAt(a); return h ? days(a.submittedAt, h) : null; }).filter((d): d is number => d !== null);

  const accepted = x.offers.filter((o) => o.status === 'accepted').length;
  const declined = x.offers.filter((o) => o.status === 'declined').length;
  const invAcc = x.invitations.filter((i) => i.status === 'accepted').length;
  const invDec = x.invitations.filter((i) => i.status === 'declined').length;

  const sources = Array.from(new Set(x.applications.map((a) => a.source)));
  const reasons = new Map<string, number>();
  for (const e of x.stageEvents) if (e.to === 'rejected' && x.applications.some((a) => a.id === e.applicationId)) reasons.set(e.reason ?? 'No reason recorded', (reasons.get(e.reason ?? 'No reason recorded') ?? 0) + 1);

  const vacById = new Map(x.vacancies.map((v) => [v.id, v]));
  const verifiedHires = hired.filter((a) => {
    const v = vacById.get(a.vacancyId);
    if (!v) return false;
    const m = explainMatch(v, x.evidence(a.candidateId));
    return m.required > 0 && m.requiredMetVerified === m.required;
  }).length;

  const perVacancy = x.vacancies.map((v) => {
    const apps = x.applications.filter((a) => a.vacancyId === v.id);
    const hiredHere = apps.filter((a) => a.stage === 'hired');
    const firstHire = hiredHere.map(hiredAt).filter((d): d is string => !!d).sort()[0];
    const start = v.publishedAt ?? v.createdAt;
    return {
      vacancy: v, applications: apps.length,
      interviewed: apps.filter((a) => atLeast(a, 'interviewed')).length,
      offered: apps.filter((a) => atLeast(a, 'offered')).length,
      hired: hiredHere.length,
      daysOpen: days(start, v.status === 'closed' && firstHire ? firstHire : x.today),
      daysToFill: firstHire ? days(start, firstHire) : null,
    };
  });

  return {
    funnel, hires: hired.length, medianDaysToHire: median(ttH),
    offerAcceptance: { extended: x.offers.length, accepted, declined, rate: accepted + declined ? accepted / (accepted + declined) : null },
    invitations: { sent: x.invitations.length, accepted: invAcc, declined: invDec, awaiting: x.invitations.filter((i) => i.status === 'sent').length, rate: invAcc + invDec ? invAcc / (invAcc + invDec) : null },
    bySource: sources.map((source) => ({ source, applications: x.applications.filter((a) => a.source === source).length, hires: hired.filter((a) => a.source === source).length })),
    rejectionReasons: [...reasons].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    verifiedHires,
    perVacancy,
  };
}

export const SOURCE_LABEL: Record<Application['source'], string> = {
  public_job_page: 'Public job page', eten_invitation: 'Your invitation', recruiter_added: 'Added by your team', managed_sourcing: 'Expervia sourcing',
};

/** Outcomes as CSV for the employer's own reporting. Aggregates only: no candidate names. */
export function outcomesCsv(o: Outcomes): string {
  const rows = [['Vacancy', 'Status', 'Applications', 'Interviewed', 'Offered', 'Hired', 'Days open', 'Days to fill']];
  for (const r of o.perVacancy) rows.push([r.vacancy.title, r.vacancy.status, r.applications, r.interviewed, r.offered, r.hired, r.daysOpen, r.daysToFill ?? ''].map(String));
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
}

/* ── The journey as a checklist ──────────────────────────────────── */

export type JourneyStepId = 'register' | 'vacancy' | 'competencies' | 'search' | 'evidence' | 'invite' | 'interview' | 'decide' | 'outcomes';

export interface JourneyInput {
  organisation: Organisation | undefined;
  vacancies: Vacancy[];
  applications: Application[];
  invitations: CandidateInvitation[];
  interviews: Interview[];
  decisions: HiringDecision[];
  marks: string[];
}

export const JOURNEY: { id: JourneyStepId; title: string; plain: string }[] = [
  { id: 'register', title: 'Register your organisation', plain: 'Create your employer account. We verify it so candidates know you are genuine.' },
  { id: 'vacancy', title: 'Create a vacancy', plain: 'Describe the role, where it is based and what it pays.' },
  { id: 'competencies', title: 'Define the skills you need', plain: 'Pick required and preferred skills and the level you expect for each.' },
  { id: 'search', title: 'Search people open to offers', plain: 'Only professionals who chose to be found appear. Nobody is listed without their consent.' },
  { id: 'evidence', title: 'Review evidence of skills', plain: 'See which skills were checked by Expervia and which are the candidate’s own rating.' },
  { id: 'invite', title: 'Invite candidates', plain: 'Send a personal invitation. They decide whether to apply and share more.' },
  { id: 'interview', title: 'Manage interviews', plain: 'Schedule interviews, choose the panel and collect structured feedback.' },
  { id: 'decide', title: 'Make hiring decisions', plain: 'Compare finalists, record your reasons, make and track offers.' },
  { id: 'outcomes', title: 'Track recruitment outcomes', plain: 'Time to hire, offer acceptance, where hires came from.' },
];

export function journeyStatus(x: JourneyInput): Record<JourneyStepId, boolean> {
  return {
    register: !!x.organisation,
    vacancy: x.vacancies.length > 0,
    competencies: x.vacancies.some((v) => v.competencies.some((c) => c.required)),
    search: x.marks.includes('search') || x.invitations.length > 0,
    evidence: x.marks.includes('evidence') || x.applications.some((a) => a.stage !== 'new'),
    invite: x.invitations.length > 0,
    interview: x.interviews.length > 0,
    decide: x.decisions.length > 0 || x.applications.some((a) => ['offer', 'hired'].includes(a.stage)),
    outcomes: x.marks.includes('outcomes'),
  };
}
