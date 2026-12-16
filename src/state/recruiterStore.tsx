'use client';
/**
 * Expervia Recruiter demo state.
 *
 * Like the ETEN demo store, everything lives in the browser so every flow can be clicked through.
 * Candidate skills are NOT kept here: they are read from the shared Talent Intelligence store
 * (useStore) for the ETEN member, which is the point of the integration. When integrating, replace
 * each action body with a call to /api/recruiter/* (see src/services/recruiterApi.ts).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  Application, CandidateInvitation, DisclosureEvent, DiscoveryConsent, HiringDecision, Interview, Offer, Organisation, OrganisationMember,
  RecruiterAuditEvent, RecruitmentEngagement, Scorecard, ServiceRequest, Shortlist, Stage, StageEvent, Vacancy, VacancyCompetency, VacancyStatus, Workspace,
} from '@/domain/recruiter/types';
import type { Principal } from '@/domain/recruiter/permissions';
import { canPublishOrInvite, type RegistrationDraft } from '@/domain/recruiter/journey';
import * as J from '@/data/recruiter/journeySample';
import { setRegisteredOrganisations } from '@/data/recruiter/registry';
import { ACTIVE_STAGES as ACTIVE_ORDER, checkTransition, stageLabel } from '@/domain/recruiter/pipeline';
import { CONSENT_VERSION, isDiscoverable } from '@/domain/recruiter/consent';
import * as seed from '@/data/recruiter/sample';
import { useStore } from './store';
import { skillStanding } from '@/domain/proficiency';
import type { SkillEvidence } from '@/domain/recruiter/types';

export interface RecruiterState {
  workspace: Workspace | null; // null = signed out (public site)
  vacancies: Vacancy[];
  applications: Application[];
  stageEvents: StageEvent[];
  interviews: Interview[];
  consents: DiscoveryConsent[];
  invitations: CandidateInvitation[];
  disclosures: DisclosureEvent[];
  engagements: RecruitmentEngagement[];
  serviceRequests: ServiceRequest[];
  shortlists: Shortlist[];
  savedJobs: string[];
  audit: RecruiterAuditEvent[];
  /** Employer journey: organisations registered in this browser, plus the sample ones. */
  organisations: Organisation[];
  orgMembers: OrganisationMember[];
  /** The organisation the employer workspace is acting for. */
  activeOrgId: string;
  offers: Offer[];
  decisions: HiringDecision[];
  /** Journey steps that are "done" by visiting a page (search, evidence, outcomes), per organisation. */
  journeyMarks: Record<string, string[]>;
  toast?: string;
}

const KEY = 'expervia-recruiter-demo-v3'; // bump when sample vacancies change so returning viewers see them
export const RC_TODAY = '2026-12-15';

const initial = (): RecruiterState => ({
  workspace: null,
  vacancies: [...seed.VACANCIES, ...J.JOURNEY_VACANCIES],
  applications: [...seed.APPLICATIONS, ...J.JOURNEY_APPLICATIONS],
  stageEvents: [...seed.STAGE_EVENTS, ...J.JOURNEY_STAGE_EVENTS],
  interviews: [...seed.INTERVIEWS, ...J.JOURNEY_INTERVIEWS],
  consents: seed.CONSENTS,
  invitations: J.JOURNEY_INVITATIONS,
  disclosures: [],
  engagements: seed.ENGAGEMENTS,
  serviceRequests: seed.SERVICE_REQUESTS,
  shortlists: seed.SHORTLISTS,
  savedJobs: [],
  audit: seed.RC_AUDIT_SEED,
  organisations: seed.ORGANISATIONS,
  orgMembers: seed.ORG_MEMBERS,
  activeOrgId: seed.DEMO_ORG_ID,
  offers: J.JOURNEY_OFFERS,
  decisions: J.JOURNEY_DECISIONS,
  journeyMarks: {},
});

function load(): RecruiterState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw), toast: undefined };
  } catch { /* storage unavailable */ }
  return initial();
}

let n = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;
const now = () => new Date().toISOString();

/** Who is acting in each demo workspace. In production this comes from the shared session. */
export const ACTOR: Record<Workspace, string> = { employer: 'Chioma Eze', candidate: 'Adaeze Okafor', consultant: 'Tobi Adebayo' };

/** The employer acting now: the sample administrator, or whoever registered the active organisation. */
const employerActor = (x: Pick<RecruiterState, 'organisations' | 'activeOrgId'>) => x.organisations.find((o) => o.id === x.activeOrgId)?.adminName ?? ACTOR.employer;
const actorOf = (x: RecruiterState) => (x.workspace === 'employer' ? employerActor(x) : x.workspace ? ACTOR[x.workspace] : 'Unknown');
const activeOrg = (x: RecruiterState) => x.organisations.find((o) => o.id === x.activeOrgId);
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'org';

function useRecruiterImpl() {
  const [s, set] = useState<RecruiterState>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { set(load()); setLoaded(true); }, []);
  useEffect(() => { if (!loaded) return; try { localStorage.setItem(KEY, JSON.stringify({ ...s, toast: undefined })); } catch { /* ignore */ } }, [s, loaded]);
  setRegisteredOrganisations(s.organisations);
  useEffect(() => { if (!s.toast) return; const t = setTimeout(() => set((x) => ({ ...x, toast: undefined })), 3400); return () => clearTimeout(t); }, [s.toast]);

  const log = (x: RecruiterState, action: string, entity: string, detail?: string, organisationId?: string): RecruiterAuditEvent[] =>
    [{ id: uid('rau'), at: now(), actor: x.workspace ? actorOf(x) : 'Public visitor', organisationId, action, entity, detail }, ...x.audit];

  return useMemo(() => ({
    s,
    loaded,
    signIn: (workspace: Workspace, orgId?: string) => set((x) => {
      const y = { ...x, workspace, activeOrgId: orgId ?? x.activeOrgId };
      return { ...y, toast: `Signed in with your Expervia account as ${workspace === 'employer' ? employerActor(y) : ACTOR[workspace]}` };
    }),
    signOut: () => set((x) => ({ ...x, workspace: null, toast: 'Signed out' })),
    reset: () => { try { localStorage.removeItem(KEY); } catch { /* */ } set({ ...initial(), toast: 'Recruiter demo data reset' }); },
    toast: (msg: string) => set((x) => ({ ...x, toast: msg })),

    // ── Employer ──────────────────────────────────────────────────────────
    saveVacancy: (v: Omit<Vacancy, 'id' | 'createdAt' | 'organisationId'>) => set((x) => {
      const id = uid('v');
      const held = v.status === 'published' && !canPublishOrInvite(activeOrg(x));
      const status: VacancyStatus = held ? 'draft' : v.status;
      const vac: Vacancy = { ...v, status, id, organisationId: x.activeOrgId, createdAt: RC_TODAY, publishedAt: status === 'published' ? RC_TODAY : undefined };
      return { ...x, vacancies: [vac, ...x.vacancies], audit: log(x, status === 'published' ? 'vacancy.published' : 'vacancy.draft_saved', id, v.title, x.activeOrgId),
        toast: held ? 'Saved as a draft. You can publish once your organisation is verified.' : status === 'published' ? 'Vacancy published. It now appears on the public jobs page.' : 'Draft saved. Only your team can see it.' };
    }),
    setVacancyStatus: (id: string, status: VacancyStatus) => set((x) => (status === 'published' && !canPublishOrInvite(activeOrg(x)) ? { ...x, toast: 'Publishing opens once Expervia has verified your organisation.' } : {
      ...x, vacancies: x.vacancies.map((v) => (v.id === id ? { ...v, status, publishedAt: status === 'published' ? v.publishedAt ?? RC_TODAY : v.publishedAt } : v)),
      audit: log(x, `vacancy.${status}`, id, undefined, x.activeOrgId),
      toast: status === 'published' ? 'Published to the public jobs page' : status === 'paused' ? 'Paused. Hidden from the public jobs page.' : status === 'closed' ? 'Closed. No new applications.' : 'Updated',
    })),
    moveStage: (appId: string, to: Stage, reason?: string) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      const chk = checkTransition(a.stage, to, { reason });
      if (!chk.ok) return { ...x, toast: chk.reason };
      const ev: StageEvent = { id: uid('se'), applicationId: appId, from: a.stage, to, actor: actorOf(x), reason, at: now() };
      const decision: HiringDecision[] = to === 'rejected' ? [{ id: uid('dec'), applicationId: appId, organisationId: a.organisationId, decision: 'reject', rationale: reason ?? '', decidedBy: actorOf(x), at: now() }] : [];
      return {
        ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, stage: to } : r)), stageEvents: [ev, ...x.stageEvents], decisions: [...decision, ...x.decisions],
        audit: log(x, 'application.stage_changed', appId, `${stageLabel(a.stage)} → ${stageLabel(to)}${reason ? ` (${reason})` : ''}`, a.organisationId),
        toast: `Moved to ${stageLabel(to)}. Recorded in the activity history.`,
      };
    }),
    addNote: (appId: string, text: string) => set((x) => ({
      ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, notes: [...r.notes, { at: RC_TODAY, by: actorOf(x), text }] } : r)), toast: 'Internal note added. Candidates never see internal notes.',
    })),
    scheduleInterview: (appId: string, at: string, format: Interview['format'], more: { panel?: string[]; durationMins?: number; where?: string } = {}) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      // Scheduling an interview moves an earlier-stage candidate to Interview, recorded like any other move.
      const early = ACTIVE_ORDER.indexOf(a.stage) >= 0 && ACTIVE_ORDER.indexOf(a.stage) < ACTIVE_ORDER.indexOf('interview');
      const ev: StageEvent[] = early ? [{ id: uid('se'), applicationId: appId, from: a.stage, to: 'interview', actor: actorOf(x), reason: 'Interview scheduled', at: now() }] : [];
      return {
        ...x,
        interviews: [...x.interviews, { id: uid('int'), applicationId: appId, at, format, panel: more.panel?.length ? more.panel : [actorOf(x)], durationMins: more.durationMins ?? 45, where: more.where, status: 'scheduled' }],
        applications: early ? x.applications.map((r) => (r.id === appId ? { ...r, stage: 'interview' as Stage } : r)) : x.applications,
        stageEvents: [...ev, ...x.stageEvents],
        audit: log(x, 'interview.scheduled', appId, at, a.organisationId), toast: 'Interview scheduled. In production the candidate and panel get a calendar invitation by email.',
      };
    }),
    rescheduleInterview: (id: string, at: string) => set((x) => ({
      ...x, interviews: x.interviews.map((i) => (i.id === id ? { ...i, at } : i)), audit: log(x, 'interview.rescheduled', id, at, x.activeOrgId), toast: 'Interview moved. The candidate and panel are told the new time.',
    })),
    cancelInterview: (id: string, reason: string) => set((x) => ({
      ...x, interviews: x.interviews.map((i) => (i.id === id ? { ...i, status: 'cancelled' as const, cancelReason: reason } : i)), audit: log(x, 'interview.cancelled', id, reason, x.activeOrgId), toast: 'Interview cancelled and the reason recorded.',
    })),
    submitScorecard: (interviewId: string, card: Omit<Scorecard, 'submittedAt'>) => set((x) => ({
      ...x,
      interviews: x.interviews.map((i) => (i.id === interviewId ? { ...i, status: 'completed' as const, scorecards: [...(i.scorecards ?? []).filter((c) => c.interviewer !== card.interviewer), { ...card, submittedAt: RC_TODAY }] } : i)),
      audit: log(x, 'scorecard.submitted', interviewId, card.interviewer, x.activeOrgId), toast: `Scorecard from ${card.interviewer} saved. Candidates never see scorecards.`,
    })),
    markJourney: (mark: string) => set((x) => {
      const cur = x.journeyMarks[x.activeOrgId] ?? [];
      return cur.includes(mark) ? x : { ...x, journeyMarks: { ...x.journeyMarks, [x.activeOrgId]: [...cur, mark] } };
    }),

    // ── Employer journey: register, team, competencies, decisions ────
    registerOrganisation: (d: RegistrationDraft & { planId: string; team: { name: string; email: string; role: OrganisationMember['role'] }[]; firstRoleId?: string; firstVacancy?: Omit<Vacancy, 'id' | 'createdAt' | 'organisationId' | 'status'> }) => set((x) => {
      const id = `org-${slug(d.name)}-${(n++).toString(36)}`;
      const org: Organisation = { id, name: d.name.trim(), industry: d.industry, sizeBand: d.sizeBand as Organisation['sizeBand'], location: d.location.trim(), website: d.website.trim() || undefined, verification: 'pending', planId: d.planId, createdAt: RC_TODAY, adminName: d.adminName.trim(), adminEmail: d.adminEmail.trim(), adminTitle: d.adminTitle.trim() || undefined };
      const members: OrganisationMember[] = [
        { organisationId: id, userId: `u-${id}-admin`, name: org.adminName!, role: 'employer_admin', status: 'active' },
        ...d.team.filter((t) => t.name.trim()).map((t, i) => ({ organisationId: id, userId: `u-${id}-${i}`, name: t.name.trim(), role: t.role, status: 'invited' as const })),
      ];
      const vac: Vacancy[] = d.firstVacancy ? [{ ...d.firstVacancy, id: uid('v'), organisationId: id, status: 'draft', createdAt: RC_TODAY }] : [];
      const y: RecruiterState = { ...x, organisations: [...x.organisations, org], orgMembers: [...x.orgMembers, ...members], activeOrgId: id, workspace: 'employer', vacancies: [...vac, ...x.vacancies] };
      return { ...y, audit: log(y, 'organisation.registered', id, `${org.name}, verification pending`, id), toast: `Welcome, ${org.adminName!.split(' ')[0]}. ${org.name} is registered${vac.length ? ' and your first vacancy is drafted' : ''}.` };
    }),
    verifyOrganisation: () => set((x) => ({
      ...x, organisations: x.organisations.map((o) => (o.id === x.activeOrgId ? { ...o, verification: 'verified' as const } : o)),
      audit: log(x, 'organisation.verified', x.activeOrgId, 'Preview: verification completed', x.activeOrgId), toast: 'Organisation verified. You can now publish vacancies and invite candidates.',
    })),
    inviteTeamMember: (name: string, role: OrganisationMember['role']) => set((x) => ({
      ...x, orgMembers: [...x.orgMembers, { organisationId: x.activeOrgId, userId: uid('u'), name: name.trim(), role, status: 'invited' }],
      audit: log(x, 'team.invited', name, role, x.activeOrgId), toast: `${name.trim()} invited. They sign in with their own Expervia account.`,
    })),
    updateCompetencies: (vacancyId: string, competencies: VacancyCompetency[]) => set((x) => ({
      ...x, vacancies: x.vacancies.map((v) => (v.id === vacancyId ? { ...v, competencies } : v)),
      audit: log(x, 'vacancy.competencies_updated', vacancyId, `${competencies.filter((c) => c.required).length} required, ${competencies.filter((c) => !c.required).length} preferred`, x.activeOrgId),
      toast: 'Requirements saved. Matching and talent search now use them.',
    })),
    makeOffer: (appId: string, o: { amount?: number; startDate: string; expiresAt: string; rationale: string }) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      const chk = checkTransition(a.stage, 'offer');
      if (!chk.ok) return { ...x, toast: chk.reason };
      const offer: Offer = { id: uid('off'), applicationId: appId, organisationId: a.organisationId, salary: o.amount ? { amount: o.amount, currency: 'NGN', period: 'month' } : undefined, startDate: o.startDate, expiresAt: o.expiresAt, status: 'extended', extendedAt: RC_TODAY };
      const ev: StageEvent = { id: uid('se'), applicationId: appId, from: a.stage, to: 'offer', actor: actorOf(x), reason: o.rationale, at: now() };
      return {
        ...x, offers: [offer, ...x.offers], applications: x.applications.map((r) => (r.id === appId ? { ...r, stage: 'offer' as Stage } : r)), stageEvents: [ev, ...x.stageEvents],
        decisions: [{ id: uid('dec'), applicationId: appId, organisationId: a.organisationId, decision: 'offer', rationale: o.rationale, decidedBy: actorOf(x), at: now() }, ...x.decisions],
        audit: log(x, 'offer.extended', appId, o.rationale, a.organisationId), toast: 'Offer recorded. Mark it accepted or declined when the candidate replies.',
      };
    }),
    recordOfferResponse: (offerId: string, accepted: boolean, note?: string) => set((x) => {
      const off = x.offers.find((o) => o.id === offerId);
      const a = off && x.applications.find((r) => r.id === off.applicationId);
      if (!off || !a || off.status !== 'extended') return x;
      const to: Stage = accepted ? 'hired' : 'withdrawn';
      const reason = accepted ? `Offer accepted. Start date ${off.startDate}.` : `Declined offer${note ? `: ${note}` : ''}`;
      const ev: StageEvent = { id: uid('se'), applicationId: a.id, from: a.stage, to, actor: actorOf(x), reason, at: now() };
      return {
        ...x,
        offers: x.offers.map((o) => (o.id === offerId ? { ...o, status: accepted ? 'accepted' as const : 'declined' as const, respondedAt: RC_TODAY } : o)),
        applications: x.applications.map((r) => (r.id === a.id ? { ...r, stage: to, ...(accepted ? {} : { withdrawnAt: RC_TODAY }) } : r)),
        stageEvents: [ev, ...x.stageEvents],
        decisions: [{ id: uid('dec'), applicationId: a.id, organisationId: a.organisationId, decision: accepted ? 'hire' : 'offer_declined', rationale: reason, decidedBy: actorOf(x), at: now() }, ...x.decisions],
        audit: log(x, accepted ? 'offer.accepted' : 'offer.declined', a.id, reason, a.organisationId),
        toast: accepted ? 'Hire recorded. It now counts in your recruitment outcomes.' : 'Offer declined and recorded.',
      };
    }),
    advanceWithReason: (appId: string, to: Stage, rationale: string) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      const chk = checkTransition(a.stage, to, { reason: rationale });
      if (!chk.ok) return { ...x, toast: chk.reason };
      const ev: StageEvent = { id: uid('se'), applicationId: appId, from: a.stage, to, actor: actorOf(x), reason: rationale, at: now() };
      return {
        ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, stage: to } : r)), stageEvents: [ev, ...x.stageEvents],
        decisions: [{ id: uid('dec'), applicationId: appId, organisationId: a.organisationId, decision: to === 'rejected' ? 'reject' : 'advance', rationale, decidedBy: actorOf(x), at: now() }, ...x.decisions],
        audit: log(x, 'application.stage_changed', appId, `${stageLabel(a.stage)} → ${stageLabel(to)} (${rationale})`, a.organisationId),
        toast: `Moved to ${stageLabel(to)}. Your reason is recorded.`,
      };
    }),
    /** PREVIEW ONLY: sample candidates cannot sign in, so the employer can play their reply to see the flow. */
    simulateInvitationReply: (invId: string, accept: boolean) => set((x) => {
      const inv = x.invitations.find((i) => i.id === invId);
      if (!inv || inv.status !== 'sent' || inv.candidateId === seed.ETEN_MEMBER_ID) return x;
      const invitations = x.invitations.map((i) => (i.id === invId ? { ...i, status: accept ? 'accepted' as const : 'declined' as const, respondedAt: RC_TODAY } : i));
      if (!accept) return { ...x, invitations, toast: 'Preview: the candidate declined. You are told only that they declined.' };
      const app: Application = { id: uid('app'), vacancyId: inv.vacancyId, organisationId: inv.organisationId, candidateId: inv.candidateId, source: 'eten_invitation', stage: 'new', submittedAt: RC_TODAY, notes: [] };
      return { ...x, invitations, applications: [app, ...x.applications], disclosures: [{ id: uid('dis'), candidateId: inv.candidateId, organisationId: inv.organisationId, scope: 'profile', basis: 'invitation_accepted', at: now() }, ...x.disclosures], toast: 'Preview: the candidate accepted and is now in your pipeline as a new application.' };
    }),
    inviteCandidate: (candidateId: string, vacancyId: string, message: string) => set((x) => {
      if (x.workspace === 'employer' && !canPublishOrInvite(activeOrg(x))) return { ...x, toast: 'You can invite candidates once Expervia has verified your organisation.' };
      const consent = x.consents.find((c) => c.candidateId === candidateId);
      if (!isDiscoverable(consent)) return { ...x, toast: 'This person is not open to discovery.' };
      if (x.invitations.some((i) => i.candidateId === candidateId && i.vacancyId === vacancyId && i.status === 'sent')) return { ...x, toast: 'Invitation already sent for this vacancy.' };
      const v = x.vacancies.find((r) => r.id === vacancyId)!;
      const inv: CandidateInvitation = { id: uid('inv'), candidateId, organisationId: v.organisationId, vacancyId, message, status: 'sent', sentAt: RC_TODAY, expiresAt: '2027-01-15' };
      return { ...x, invitations: [inv, ...x.invitations], audit: log(x, 'invitation.sent', candidateId, v.title, v.organisationId), toast: 'Invitation sent. The candidate decides whether to share more.' };
    }),

    // ── Candidate ─────────────────────────────────────────────────────────
    setConsent: (patch: Partial<Pick<DiscoveryConsent, 'status' | 'scope' | 'availability' | 'openTo' | 'shareGithub'>>) => set((x) => {
      const id = seed.ETEN_MEMBER_ID;
      const cur = x.consents.find((c) => c.candidateId === id);
      const next: DiscoveryConsent = cur
        ? { ...cur, ...patch, updatedAt: RC_TODAY }
        : { candidateId: id, status: 'opted_in', scope: 'card', availability: '3_months', openTo: { roles: ['Cloud Engineer'], arrangements: ['hybrid', 'remote'], locations: ['Lagos', 'Remote'] }, consentVersion: CONSENT_VERSION, grantedAt: RC_TODAY, updatedAt: RC_TODAY, ...patch };
      const msg = patch.status === 'opted_in' ? 'Recruiter discovery is on. Employers can see your discovery card.'
        : patch.status === 'paused' ? 'Discovery paused. You are hidden from new searches.'
          : patch.status === 'withdrawn' ? 'Consent withdrawn. You are removed from all future searches.'
            : patch.shareGithub !== undefined ? (patch.shareGithub ? 'Employers who find you can now see your GitHub summary.' : 'Your GitHub summary is hidden from employers.') : 'Discovery preferences saved';
      return { ...x, consents: [...x.consents.filter((c) => c.candidateId !== id), next], audit: log(x, `consent.${patch.status ?? 'updated'}`, id, `scope ${next.scope}, ${CONSENT_VERSION}`), toast: msg };
    }),
    respondInvitation: (invId: string, accept: boolean) => set((x) => {
      const inv = x.invitations.find((i) => i.id === invId);
      if (!inv || inv.status !== 'sent') return x;
      const invitations = x.invitations.map((i) => (i.id === invId ? { ...i, status: accept ? 'accepted' as const : 'declined' as const, respondedAt: RC_TODAY } : i));
      if (!accept) return { ...x, invitations, audit: log(x, 'invitation.declined', invId), toast: 'Invitation declined. The employer is told only that you declined.' };
      const app: Application = { id: uid('app'), vacancyId: inv.vacancyId, organisationId: inv.organisationId, candidateId: inv.candidateId, source: 'eten_invitation', stage: 'new', submittedAt: RC_TODAY, notes: [] };
      const disc: DisclosureEvent = { id: uid('dis'), candidateId: inv.candidateId, organisationId: inv.organisationId, scope: 'profile', basis: 'invitation_accepted', at: now() };
      return { ...x, invitations, applications: [app, ...x.applications], disclosures: [disc, ...x.disclosures], audit: log(x, 'invitation.accepted', invId, 'Profile shared with employer', inv.organisationId), toast: 'Accepted. Your profile is shared with this employer and you are in their pipeline.' };
    }),
    apply: (vacancyId: string) => set((x) => {
      const id = seed.ETEN_MEMBER_ID;
      if (x.applications.some((a) => a.vacancyId === vacancyId && a.candidateId === id && a.stage !== 'withdrawn')) return { ...x, toast: 'You have already applied for this vacancy.' };
      const v = x.vacancies.find((r) => r.id === vacancyId)!;
      const app: Application = { id: uid('app'), vacancyId, organisationId: v.organisationId, candidateId: id, source: 'public_job_page', stage: 'new', submittedAt: RC_TODAY, notes: [] };
      const disc: DisclosureEvent = { id: uid('dis'), candidateId: id, organisationId: v.organisationId, scope: 'profile', basis: 'application', at: now() };
      return { ...x, applications: [app, ...x.applications], disclosures: [disc, ...x.disclosures], audit: log(x, 'application.submitted', app.id, v.title, v.organisationId), toast: `Applied for ${v.title}. You used your existing Expervia account and skills record.` };
    }),
    withdraw: (appId: string) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      const chk = checkTransition(a.stage, 'withdrawn', { byCandidate: true });
      if (!chk.ok) return { ...x, toast: chk.reason };
      return { ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, stage: 'withdrawn', withdrawnAt: RC_TODAY } : r)), stageEvents: [{ id: uid('se'), applicationId: appId, from: a.stage, to: 'withdrawn', actor: ACTOR.candidate, at: now() }, ...x.stageEvents], toast: 'Application withdrawn' };
    }),
    toggleSaved: (vacancyId: string) => set((x) => ({ ...x, savedJobs: x.savedJobs.includes(vacancyId) ? x.savedJobs.filter((v) => v !== vacancyId) : [...x.savedJobs, vacancyId] })),

    // ── Consultant / services ────────────────────────────────────────────
    toggleMilestone: (engId: string, idx: number) => set((x) => ({
      ...x, engagements: x.engagements.map((e) => (e.id === engId ? { ...e, milestones: e.milestones.map((m, i) => (i === idx ? { ...m, done: !m.done } : m)) } : e)),
    })),
    addToShortlist: (engId: string, candidateId: string) => set((x) => {
      const sl = x.shortlists.find((r) => r.engagementId === engId);
      if (sl?.candidateIds.includes(candidateId)) return { ...x, toast: 'Already on the shortlist' };
      const shortlists = sl ? x.shortlists.map((r) => (r.id === sl.id ? { ...r, candidateIds: [...r.candidateIds, candidateId] } : r)) : [...x.shortlists, { id: uid('sl'), engagementId: engId, candidateIds: [candidateId], sharedFields: 'card' as const }];
      return { ...x, shortlists, audit: log(x, 'shortlist.candidate_added', engId, candidateId), toast: 'Added to the draft shortlist. The client sees it only when you share it.' };
    }),
    shareShortlist: (engId: string) => set((x) => ({
      ...x, shortlists: x.shortlists.map((r) => (r.engagementId === engId ? { ...r, sharedAt: RC_TODAY, expiresAt: '2027-01-15' } : r)),
      engagements: x.engagements.map((e) => (e.id === engId && ['sourcing', 'screening', 'scoping'].includes(e.status) ? { ...e, status: 'shortlist_shared' } : e)),
      audit: log(x, 'shortlist.shared', engId, 'Card fields, 30-day expiry'), toast: 'Shortlist shared with the client for 30 days (card fields only)',
    })),
    setEngagementStatus: (engId: string, status: RecruitmentEngagement['status']) => set((x) => ({ ...x, engagements: x.engagements.map((e) => (e.id === engId ? { ...e, status } : e)), audit: log(x, 'engagement.status_changed', engId, status) })),
    submitServiceRequest: (r: Omit<ServiceRequest, 'id' | 'receivedAt' | 'status'>) => set((x) => ({
      ...x, serviceRequests: [{ ...r, id: uid('sr'), receivedAt: RC_TODAY, status: 'new' }, ...x.serviceRequests], audit: log(x, 'service_request.received', r.organisationName),
      toast: 'Request received. An Expervia recruitment consultant will contact you within two working days.',
    })),
    setRequestStatus: (id: string, status: ServiceRequest['status']) => set((x) => {
      const r = x.serviceRequests.find((q) => q.id === id);
      if (!r) return x;
      const engagements = status === 'converted' && !x.engagements.some((e) => e.id === `eng-${id}`)
        ? [{ id: `eng-${id}`, organisationId: `org-${id}`, title: `${r.roles} for ${r.organisationName}`, hires: r.hires, consultantId: seed.DEMO_CONSULTANT_ID, consultantName: ACTOR.consultant, status: 'scoping' as const, commercialModel: 'to_be_quoted' as const, vacancyIds: [], requestedAt: r.receivedAt, targetDate: '2027-03-31', placementsConfirmed: 0, milestones: ['Scope and terms agreed', 'Sourcing', 'Screening', 'Shortlist shared with client', 'Client interviews', 'Offer and placement'].map((label) => ({ label, done: false })) }, ...x.engagements]
        : x.engagements;
      return { ...x, engagements, serviceRequests: x.serviceRequests.map((q) => (q.id === id ? { ...q, status } : q)), toast: status === 'converted' ? 'Engagement created and assigned to you' : 'Marked as contacted' };
    }),
  }), [s, loaded]);
}

export type RecruiterStore = ReturnType<typeof useRecruiterImpl>;
const Ctx = createContext<RecruiterStore | null>(null);
export function RecruiterStoreProvider({ children }: { children: ReactNode }) {
  const store = useRecruiterImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
export const useRecruiter = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useRecruiter outside RecruiterStoreProvider');
  return c;
};

/**
 * Skill evidence for any candidate, via the shared Talent Intelligence record.
 * For the shared ETEN member this reads the live TI state (same browser storage as the ETEN preview),
 * resolved through skillStanding() so provenance rules are applied in exactly one place.
 */
export function useSkillEvidence(): (candidateId: string) => SkillEvidence[] {
  const { s: ti } = useStore();
  return useMemo(() => {
    const ids = Array.from(new Set([...ti.skills.map((k) => k.skillId), ...ti.assessments.map((a) => a.skillId)]));
    const mine: SkillEvidence[] = ids.map((id) => {
      const st = skillStanding(id, ti.skills, ti.assessments);
      return { skillId: id, level: st.level, provenance: st.provenance, source: st.verified?.source };
    }).filter((x) => x.level > 0);
    return (candidateId: string) => (candidateId === seed.ETEN_MEMBER_ID ? mine : seed.CANDIDATE_SKILLS[candidateId] ?? J.JOURNEY_SKILLS[candidateId] ?? []);
  }, [ti.skills, ti.assessments]);
}

/**
 * The employer context: which organisation the workspace acts for, who is acting, and the principal used for
 * tenant isolation. In production this comes from the shared session and rc_organisation_member.
 */
export function useEmployer() {
  const { s } = useRecruiter();
  return useMemo(() => {
    const org = s.organisations.find((o) => o.id === s.activeOrgId) ?? s.organisations[0];
    const principal: Principal = { userId: org.id === seed.DEMO_ORG_ID ? 'u-chioma' : `u-${org.id}-admin`, role: 'employer_admin', organisationIds: [org.id] };
    const members = s.orgMembers.filter((m) => m.organisationId === org.id);
    const plan = seed.PLANS.find((p) => p.id === org.planId) ?? seed.PLANS[0];
    return { org, principal, actor: employerActor(s), members, plan, verified: canPublishOrInvite(org), marks: s.journeyMarks[org.id] ?? [] };
  }, [s]);
}
