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
  Application, CandidateInvitation, DisclosureEvent, DiscoveryConsent, Interview, RecruiterAuditEvent, RecruitmentEngagement,
  ServiceRequest, Shortlist, Stage, StageEvent, Vacancy, VacancyStatus, Workspace,
} from '@/domain/recruiter/types';
import { checkTransition, stageLabel } from '@/domain/recruiter/pipeline';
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
  toast?: string;
}

const KEY = 'expervia-recruiter-demo-v2'; // bump when sample vacancies change so returning viewers see them
export const RC_TODAY = '2026-12-15';

const initial = (): RecruiterState => ({
  workspace: null,
  vacancies: seed.VACANCIES,
  applications: seed.APPLICATIONS,
  stageEvents: seed.STAGE_EVENTS,
  interviews: seed.INTERVIEWS,
  consents: seed.CONSENTS,
  invitations: [],
  disclosures: [],
  engagements: seed.ENGAGEMENTS,
  serviceRequests: seed.SERVICE_REQUESTS,
  shortlists: seed.SHORTLISTS,
  savedJobs: [],
  audit: seed.RC_AUDIT_SEED,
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

function useRecruiterImpl() {
  const [s, set] = useState<RecruiterState>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { set(load()); setLoaded(true); }, []);
  useEffect(() => { if (!loaded) return; try { localStorage.setItem(KEY, JSON.stringify({ ...s, toast: undefined })); } catch { /* ignore */ } }, [s, loaded]);
  useEffect(() => { if (!s.toast) return; const t = setTimeout(() => set((x) => ({ ...x, toast: undefined })), 3400); return () => clearTimeout(t); }, [s.toast]);

  const log = (x: RecruiterState, action: string, entity: string, detail?: string, organisationId?: string): RecruiterAuditEvent[] =>
    [{ id: uid('rau'), at: now(), actor: x.workspace ? ACTOR[x.workspace] : 'Public visitor', organisationId, action, entity, detail }, ...x.audit];

  return useMemo(() => ({
    s,
    loaded,
    signIn: (workspace: Workspace) => set((x) => ({ ...x, workspace, toast: `Signed in with your Expervia account as ${ACTOR[workspace]}` })),
    signOut: () => set((x) => ({ ...x, workspace: null, toast: 'Signed out' })),
    reset: () => { try { localStorage.removeItem(KEY); } catch { /* */ } set({ ...initial(), toast: 'Recruiter demo data reset' }); },
    toast: (msg: string) => set((x) => ({ ...x, toast: msg })),

    // ── Employer ──────────────────────────────────────────────────────────
    saveVacancy: (v: Omit<Vacancy, 'id' | 'createdAt' | 'organisationId'>) => set((x) => {
      const id = uid('v');
      const vac: Vacancy = { ...v, id, organisationId: seed.DEMO_ORG_ID, createdAt: RC_TODAY, publishedAt: v.status === 'published' ? RC_TODAY : undefined };
      return { ...x, vacancies: [vac, ...x.vacancies], audit: log(x, v.status === 'published' ? 'vacancy.published' : 'vacancy.draft_saved', id, v.title, seed.DEMO_ORG_ID), toast: v.status === 'published' ? 'Vacancy published. It now appears on the public jobs page.' : 'Draft saved. Only your team can see it.' };
    }),
    setVacancyStatus: (id: string, status: VacancyStatus) => set((x) => ({
      ...x, vacancies: x.vacancies.map((v) => (v.id === id ? { ...v, status, publishedAt: status === 'published' ? v.publishedAt ?? RC_TODAY : v.publishedAt } : v)),
      audit: log(x, `vacancy.${status}`, id, undefined, seed.DEMO_ORG_ID),
      toast: status === 'published' ? 'Published to the public jobs page' : status === 'paused' ? 'Paused. Hidden from the public jobs page.' : status === 'closed' ? 'Closed. No new applications.' : 'Updated',
    })),
    moveStage: (appId: string, to: Stage, reason?: string) => set((x) => {
      const a = x.applications.find((r) => r.id === appId);
      if (!a) return x;
      const chk = checkTransition(a.stage, to, { reason });
      if (!chk.ok) return { ...x, toast: chk.reason };
      const ev: StageEvent = { id: uid('se'), applicationId: appId, from: a.stage, to, actor: x.workspace ? ACTOR[x.workspace] : 'Unknown', reason, at: now() };
      return {
        ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, stage: to } : r)), stageEvents: [ev, ...x.stageEvents],
        audit: log(x, 'application.stage_changed', appId, `${stageLabel(a.stage)} → ${stageLabel(to)}${reason ? ` (${reason})` : ''}`, a.organisationId),
        toast: `Moved to ${stageLabel(to)}. Recorded in the activity history.`,
      };
    }),
    addNote: (appId: string, text: string) => set((x) => ({
      ...x, applications: x.applications.map((r) => (r.id === appId ? { ...r, notes: [...r.notes, { at: RC_TODAY, by: x.workspace ? ACTOR[x.workspace] : '', text }] } : r)), toast: 'Internal note added. Candidates never see internal notes.',
    })),
    scheduleInterview: (appId: string, at: string, format: Interview['format']) => set((x) => ({
      ...x, interviews: [...x.interviews, { id: uid('int'), applicationId: appId, at, format, panel: [ACTOR.employer], status: 'scheduled' }],
      audit: log(x, 'interview.scheduled', appId, at), toast: 'Interview scheduled. In production the candidate gets an invitation by email.',
    })),
    inviteCandidate: (candidateId: string, vacancyId: string, message: string) => set((x) => {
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
    return (candidateId: string) => (candidateId === seed.ETEN_MEMBER_ID ? mine : seed.CANDIDATE_SKILLS[candidateId] ?? []);
  }, [ti.skills, ti.assessments]);
}
