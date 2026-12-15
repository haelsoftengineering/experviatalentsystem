'use client';
/**
 * Demo state container.
 *
 * In the preview, all state lives in the browser (localStorage) so the person
 * reviewing can click through every flow. When integrating, replace the bodies
 * of the action functions with calls to the service layer (src/services/api.ts)
 * — the component tree does not need to change.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AssessmentRecord, AuditEvent, DevelopmentAction, DevelopmentGoal, LearningRecord, MemberProfile, MemberSkill,
  MentorshipRelationship, PortfolioItem, ProficiencyLevel, Recommendation, RecommendationState, Role, Visibility,
} from '../domain/types';
import * as seed from '../data/sampleMember';

export interface State {
  role: Role;
  profile: MemberProfile;
  skills: MemberSkill[];
  assessments: AssessmentRecord[];
  goals: DevelopmentGoal[];
  actions: DevelopmentAction[];
  recState: Record<string, RecommendationState>;
  recReports: string[];
  portfolio: PortfolioItem[];
  learning: LearningRecord[];
  mentorship: MentorshipRelationship;
  podIds: string[];
  linkedActivities: Record<string, string>; // activityId -> goalId
  audit: AuditEvent[];
  toast?: string;
}

const KEY = 'eten-ti-demo-v1';
const TODAY = '2026-12-15';
export const today = () => TODAY;

const initial = (): State => ({
  role: 'member',
  profile: seed.PROFILE,
  skills: seed.SKILLS_DECLARED,
  assessments: seed.ASSESSMENTS,
  goals: seed.GOALS,
  actions: seed.ACTIONS,
  recState: { ...seed.REC_STATE },
  recReports: [],
  portfolio: seed.PORTFOLIO,
  learning: seed.LEARNING,
  mentorship: seed.MENTORSHIP,
  podIds: seed.MEMBER_POD_IDS,
  linkedActivities: { 'act-3': 'g-2' },
  audit: seed.AUDIT_SEED,
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw), toast: undefined };
  } catch { /* storage unavailable: fall back to seed */ }
  return initial();
}

let n = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

function useStoreImpl() {
  // Start from seed on both server and client (no hydration mismatch), then load saved demo state.
  const [s, set] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { set(load()); setLoaded(true); }, []);
  useEffect(() => { if (!loaded) return; try { localStorage.setItem(KEY, JSON.stringify({ ...s, toast: undefined })); } catch { /* ignore */ } }, [s, loaded]);
  useEffect(() => { if (!s.toast) return; const t = setTimeout(() => set((x) => ({ ...x, toast: undefined })), 3200); return () => clearTimeout(t); }, [s.toast]);

  const actor = (st: State) => (st.role === 'member' ? st.profile.name : st.role === 'assessor' ? 'Assessor (you)' : st.role === 'admin' ? 'Admin (you)' : st.role);
  const audit = (st: State, action: string, entityType: string, entityId: string, detail?: string): AuditEvent[] =>
    [{ id: uid('au'), at: new Date().toISOString(), actor: actor(st), actorRole: st.role, action, entityType, entityId, detail }, ...st.audit];

  return useMemo(() => ({
    s,
    setRole: (role: Role) => set((x) => ({ ...x, role, toast: `Viewing as ${role.replace('_', ' ')}` })),
    reset: () => { try { localStorage.removeItem(KEY); } catch { /* */ } set({ ...initial(), toast: 'Demo data reset' }); },
    toast: (msg: string) => set((x) => ({ ...x, toast: msg })),

    setTargetRole: (roleId: string) => set((x) => ({
      ...x, profile: { ...x.profile, targetRoleId: roleId },
      goals: x.goals.map((g) => (g.id === 'g-1' ? { ...g, targetRoleId: roleId } : g)),
      audit: audit(x, 'profile.target_role_set', 'MemberDevelopmentProfile', x.profile.memberId, roleId), toast: 'Target role saved to your development profile',
    })),

    upsertSkill: (skillId: string, declaredLevel: ProficiencyLevel, note?: string) => set((x) => {
      const exists = x.skills.some((k) => k.skillId === skillId);
      const skills = exists ? x.skills.map((k) => (k.skillId === skillId ? { ...k, declaredLevel, note, declaredAt: TODAY } : k)) : [...x.skills, { skillId, declaredLevel, note, declaredAt: TODAY }];
      return { ...x, skills, audit: audit(x, exists ? 'skill.declared_updated' : 'skill.declared_added', 'MemberSkill', skillId, `L${declaredLevel}`), toast: exists ? 'Self-declared level updated' : 'Skill added as self-declared' };
    }),
    removeSkill: (skillId: string) => set((x) => ({
      ...x, skills: x.skills.filter((k) => k.skillId !== skillId),
      audit: audit(x, 'skill.declared_removed', 'MemberSkill', skillId, 'Assessment history retained'), toast: 'Self-declared skill removed. Assessment history is kept for audit.',
    })),
    selfAssess: (skillId: string, level: ProficiencyLevel) => set((x) => ({
      ...x, assessments: [{ id: uid('as'), skillId, type: 'self_assessed', level, status: 'completed', source: 'Guided self-assessment', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: TODAY, evidenceIds: [] }, ...x.assessments],
      toast: 'Self-assessment saved. It stays labelled as self-assessed.',
    })),
    requestReview: (skillId: string, type: 'formally_assessed' | 'evidence_validated', level: ProficiencyLevel, evidenceIds: string[] = []) => set((x) => ({
      ...x, assessments: [{ id: uid('as'), skillId, type, level, status: 'pending_review', source: 'Awaiting assessor', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: TODAY, evidenceIds }, ...x.assessments],
      portfolio: x.portfolio.map((p) => (evidenceIds.includes(p.id) && p.reviewStatus === 'member_submitted' ? { ...p, reviewStatus: 'review_requested' } : p)),
      audit: audit(x, type === 'evidence_validated' ? 'evidence_review.requested' : 'assessment.requested', 'SkillAssessment', skillId), toast: 'Sent to the assessor queue',
    })),
    recordOutcome: (assessmentId: string, outcome: 'approved' | 'changes_requested', level: ProficiencyLevel, feedback: string) => set((x) => {
      const a = x.assessments.find((r) => r.id === assessmentId);
      if (!a) return x;
      return {
        ...x,
        assessments: x.assessments.map((r) => (r.id === assessmentId ? { ...r, status: outcome, level, feedback, decidedAt: TODAY, source: `${r.type === 'evidence_validated' ? 'Evidence review' : 'ETEN assessment'} · Assessor (demo)` } : r)),
        portfolio: x.portfolio.map((p) => (a.evidenceIds.includes(p.id) ? { ...p, reviewStatus: outcome === 'approved' ? 'reviewed' : 'changes_requested', reviewer: 'Assessor (demo)', reviewedAt: TODAY, reviewFeedback: feedback } : p)),
        audit: audit(x, 'assessment.outcome_recorded', 'SkillAssessment', assessmentId, `${outcome} at L${level}, rubric ${a.rubricVersion}`),
        toast: 'Outcome recorded and logged',
      };
    }),

    setRec: (rec: Recommendation, state: RecommendationState) => set((x) => {
      const actions = state === 'accepted' && !x.actions.some((a) => a.resourceRef === rec.resourceRef)
        ? [...x.actions, { id: uid('a'), goalId: 'g-1', title: rec.title, type: rec.type, resourceRef: rec.resourceRef, skillIds: rec.skillIds, dueDate: '2027-03-31', status: 'todo' as const }]
        : x.actions;
      return { ...x, recState: { ...x.recState, [rec.id]: state }, actions, toast: state === 'accepted' ? 'Added to your development plan' : state === 'saved' ? 'Saved for later' : state === 'dismissed' ? 'Dismissed. It won’t be suggested again.' : undefined };
    }),
    reportRec: (recId: string) => set((x) => ({ ...x, recReports: [...x.recReports, recId], toast: 'Thanks. Reported to the content team for review.' })),

    addGoal: (g: Omit<DevelopmentGoal, 'id' | 'status'>) => set((x) => ({ ...x, goals: [...x.goals, { ...g, id: uid('g'), status: 'active' }], toast: 'Goal added' })),
    addAction: (a: Omit<DevelopmentAction, 'id' | 'status'>) => set((x) => ({ ...x, actions: [...x.actions, { ...a, id: uid('a'), status: 'todo' }], toast: 'Action added' })),
    setActionStatus: (id: string, status: DevelopmentAction['status']) => set((x) => ({ ...x, actions: x.actions.map((a) => (a.id === id ? { ...a, status, completionSource: status === 'done' ? 'member' : undefined } : a)) })),
    setActionDue: (id: string, dueDate: string) => set((x) => ({ ...x, actions: x.actions.map((a) => (a.id === id ? { ...a, dueDate } : a)) })),

    addPortfolio: (p: Omit<PortfolioItem, 'id' | 'reviewStatus'>) => set((x) => ({ ...x, portfolio: [{ ...p, id: uid('pf'), reviewStatus: 'member_submitted' }, ...x.portfolio], profile: { ...x.profile }, toast: 'Portfolio entry saved as member-submitted' })),
    setVisibility: (id: string, visibility: Visibility) => set((x) => ({ ...x, portfolio: x.portfolio.map((p) => (p.id === id ? { ...p, visibility } : p)), audit: audit(x, 'portfolio.visibility_changed', 'PortfolioItem', id, visibility), toast: `Visibility set to ${visibility === 'mentor' ? 'shared with my mentor' : visibility}` })),
    removePortfolio: (id: string) => set((x) => ({ ...x, portfolio: x.portfolio.filter((p) => p.id !== id), toast: 'Entry removed' })),

    setSharing: (k: keyof MentorshipRelationship['sharing'], v: boolean) => set((x) => ({ ...x, mentorship: { ...x.mentorship, sharing: { ...x.mentorship.sharing, [k]: v } }, audit: audit(x, v ? 'mentor_sharing.granted' : 'mentor_sharing.revoked', 'MentorshipRelationship', x.mentorship.id, k), toast: v ? `Your mentor can now see your ${k}` : `Stopped sharing ${k} with your mentor` })),
    toggleMilestone: (id: string) => set((x) => ({ ...x, mentorship: { ...x.mentorship, milestones: x.mentorship.milestones.map((m) => (m.id === id ? { ...m, status: m.status === 'done' ? 'agreed' : 'done' } : m)) } })),
    feedbackToPortfolio: (id: string, v: boolean) => set((x) => ({ ...x, mentorship: { ...x.mentorship, feedback: x.mentorship.feedback.map((f) => (f.id === id ? { ...f, addToPortfolio: v } : f)) }, toast: v ? 'Feedback will appear on your portfolio' : 'Feedback kept private to the mentorship' })),

    joinPod: (podId: string) => set((x) => ({ ...x, podIds: x.podIds.includes(podId) ? x.podIds : [...x.podIds, podId], toast: 'Join request sent through ETEN Pods' })),
    linkActivity: (activityId: string, goalId: string | null) => set((x) => {
      const la = { ...x.linkedActivities };
      if (goalId) la[activityId] = goalId; else delete la[activityId];
      return { ...x, linkedActivities: la, toast: goalId ? 'Linked to your goal' : 'Unlinked' };
    }),

    openAcademy: (programmeId: string) => set((x) => {
      const exists = x.learning.some((l) => l.programmeId === programmeId);
      return { ...x, learning: exists ? x.learning : [...x.learning, { programmeId, status: 'link_opened', lastEventId: uid('local-open'), lastEventAt: new Date().toISOString(), syncStatus: 'synced' }], toast: 'Opened in Expervia Academy. Enrolment shows here once Academy confirms it.' };
    }),

    publishPathway: (domainId: string, version: string) => set((x) => ({ ...x, audit: audit(x, 'pathway.published', 'CareerDomain', domainId, version), toast: `Published ${version}` })),
  }), [s]);
}

export type Store = ReturnType<typeof useStoreImpl>;
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useStoreImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
};
