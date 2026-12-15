/**
 * SAMPLE member state used by the demo adapter. Fictional person, fictional records.
 * Academy learning records here are demo fixtures, not real Academy progress.
 */
import type {
  AssessmentRecord, AuditEvent, DevelopmentAction, DevelopmentGoal, LearningIntegrationEvent, LearningRecord,
  MemberProfile, MemberSkill, MentorshipRelationship, PortfolioItem, RecommendationState,
} from '../domain/types';

export const PROFILE: MemberProfile = {
  memberId: 'ETEN-004817',
  name: 'Adaeze Okafor',
  initials: 'AO',
  headline: 'Cloud Support Associate',
  location: 'Lagos, Nigeria',
  memberSince: '2025-03-04',
  identityVerified: true,
  careerInterests: ['cloud', 'devops', 'cyber'],
  currentRoleId: 'cloud-support',
  targetRoleId: 'cloud-engineer',
  profileFields: [
    { label: 'Career interests', done: true, required: true },
    { label: 'Current role', done: true, required: true },
    { label: 'Target role', done: true, required: true },
    { label: 'At least 5 skills recorded', done: true, required: true },
    { label: 'Baseline self-assessment', done: true, required: false },
    { label: 'One portfolio project', done: true, required: false },
    { label: 'Work experience summary', done: false, required: false },
    { label: 'Mentor sharing preferences', done: true, required: false },
  ],
};

export const SKILLS_DECLARED: MemberSkill[] = [
  { skillId: 'cloud-fundamentals', declaredLevel: 3, declaredAt: '2026-06-02' },
  { skillId: 'cloud-networking', declaredLevel: 2, declaredAt: '2026-06-02' },
  { skillId: 'cloud-iam', declaredLevel: 2, declaredAt: '2026-06-02' },
  { skillId: 'iac', declaredLevel: 1, declaredAt: '2026-06-02' },
  { skillId: 'cloud-compute', declaredLevel: 2, declaredAt: '2026-07-19' },
  { skillId: 'networking-basics', declaredLevel: 3, declaredAt: '2026-06-02' },
  { skillId: 'linux', declaredLevel: 2, declaredAt: '2026-07-19' },
  { skillId: 'scripting', declaredLevel: 2, declaredAt: '2026-07-19', note: 'PowerShell mostly, some Bash.' },
  { skillId: 'service-desk', declaredLevel: 3, declaredAt: '2026-06-02' },
  { skillId: 'identity-dir', declaredLevel: 3, declaredAt: '2026-06-02' },
  { skillId: 'git', declaredLevel: 2, declaredAt: '2026-08-11' },
  { skillId: 'finops', declaredLevel: 1, declaredAt: '2026-10-03' },
];

export const ASSESSMENTS: AssessmentRecord[] = [
  { id: 'as-101', skillId: 'cloud-fundamentals', type: 'formally_assessed', level: 3, status: 'approved', source: 'ETEN Cloud Assessment v2 · reviewed by Assessor K. Adeyemi', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: '2026-09-14', decidedAt: '2026-09-21', feedback: 'Strong grasp of shared responsibility and pricing models. Scenario answers were well reasoned.', evidenceIds: [] },
  { id: 'as-102', skillId: 'identity-dir', type: 'evidence_validated', level: 3, status: 'approved', source: 'Evidence review · Assessor F. Mohammed', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: '2026-08-02', decidedAt: '2026-08-12', feedback: 'Onboarding automation project demonstrates group-based access design and clean runbooks.', evidenceIds: ['pf-2'] },
  { id: 'as-103', skillId: 'cloud-networking', type: 'self_assessed', level: 2, status: 'completed', source: 'Guided self-assessment', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: '2026-10-05', evidenceIds: [] },
  { id: 'as-104', skillId: 'cloud-iam', type: 'formally_assessed', level: 2, status: 'approved', source: 'ETEN IAM Practical v1 · reviewed by Assessor K. Adeyemi', rubricVersion: 'ETEN-RB-2025.2', frameworkVersion: '2025.2', submittedAt: '2026-03-09', decidedAt: '2026-03-15', feedback: 'Policies correct; least-privilege reasoning needs more depth for L3.', evidenceIds: [] },
  { id: 'as-105', skillId: 'cloud-compute', type: 'evidence_validated', level: 2, status: 'pending_review', source: 'Awaiting assessor', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: '2026-12-09', evidenceIds: ['pf-1'] },
  { id: 'as-106', skillId: 'service-desk', type: 'formally_assessed', level: 3, status: 'approved', source: 'ETEN ITSM Assessment v1 · reviewed by Assessor F. Mohammed', rubricVersion: 'ETEN-RB-2026.1', frameworkVersion: '2026.1', submittedAt: '2026-05-20', decidedAt: '2026-05-27', evidenceIds: [] },
];

export const GOALS: DevelopmentGoal[] = [
  { id: 'g-1', text: 'Move from Cloud Support into a Cloud Engineer role', targetRoleId: 'cloud-engineer', targetDate: '2027-09-30', status: 'active' },
  { id: 'g-2', text: 'Reach Advanced in infrastructure as code with reviewed evidence', targetDate: '2027-04-30', status: 'active' },
];

export const ACTIONS: DevelopmentAction[] = [
  { id: 'a-1', goalId: 'g-1', title: 'Cloud Foundations', type: 'course', resourceRef: 'ACA-CLD-101', skillIds: ['cloud-fundamentals'], dueDate: '2026-08-31', status: 'done', completionSource: 'academy_event' },
  { id: 'a-2', goalId: 'g-2', title: 'Terraform for Cloud Engineers', type: 'course', resourceRef: 'ACA-CLD-230', skillIds: ['iac'], dueDate: '2027-02-15', status: 'in_progress' },
  { id: 'a-3', goalId: 'g-1', title: 'Get container landing-page project reviewed', type: 'assessment', resourceRef: 'as-105', skillIds: ['cloud-compute'], dueDate: '2026-12-31', status: 'in_progress' },
  { id: 'a-4', goalId: 'g-1', title: 'Agree a 6-month plan with my mentor', type: 'mentorship', resourceRef: 'm-1', skillIds: [], dueDate: '2026-11-30', status: 'done', completionSource: 'mentor' },
  { id: 'a-5', goalId: 'g-2', title: 'Terraform modules study group', type: 'event', resourceRef: 'act-3', skillIds: ['iac'], dueDate: '2027-02-04', status: 'todo' },
];

export const REC_STATE: Record<string, RecommendationState> = {};

export const PORTFOLIO: PortfolioItem[] = [
  { id: 'pf-1', title: 'Containerised community landing page on Azure Container Apps', kind: 'project', domainId: 'cloud',
    summary: 'Packaged the Pod’s event landing page as a container and deployed it with managed TLS, scaling rules and a staging slot.',
    role: 'Sole builder', contribution: 'Wrote the Dockerfile, deployment config and runbook; set up scaling and health probes.',
    outcome: 'Page served the December meetup sign-ups with zero downtime during two updates.',
    technologies: ['Docker', 'Azure Container Apps', 'GitHub Actions'], skillIds: ['cloud-compute', 'cicd', 'containers'],
    startDate: '2026-10-15', endDate: '2026-11-20', links: [{ label: 'Repository', url: 'https://github.com/example/landing-aca' }],
    visibility: 'mentor', reviewStatus: 'review_requested' },
  { id: 'pf-2', title: 'Automated user onboarding for a 120-seat office', kind: 'experience', domainId: 'itops',
    summary: 'Replaced a manual onboarding checklist with a PowerShell + Entra ID script driven by HR exports.',
    role: 'IT Support (employer project)', contribution: 'Designed group-based access model and wrote the automation and runbook.',
    outcome: 'Onboarding time dropped from about two hours to fifteen minutes per starter (member-reported).',
    technologies: ['PowerShell', 'Entra ID', 'Microsoft 365'], skillIds: ['identity-dir', 'scripting'],
    startDate: '2026-02-01', endDate: '2026-04-30', links: [], visibility: 'public', reviewStatus: 'reviewed',
    reviewer: 'Assessor F. Mohammed', reviewedAt: '2026-08-12', reviewFeedback: 'Clear runbook and sensible least-privilege groups. Evidence supports Advanced in directory services.' },
  { id: 'pf-3', title: 'Article: What I learned migrating a file server to SharePoint', kind: 'publication', domainId: 'itops',
    summary: 'Blog post for the Microsoft Pod on planning and communicating a small migration.', role: 'Author', contribution: 'Wrote and published the article.', outcome: 'Shared in the Pod newsletter.',
    technologies: ['SharePoint', 'Migration'], skillIds: ['communication'], startDate: '2026-09-01', links: [{ label: 'Article', url: 'https://example.com/article' }],
    visibility: 'public', reviewStatus: 'member_submitted' },
];

export const LEARNING: LearningRecord[] = [
  { programmeId: 'ACA-CLD-101', status: 'completed', progressPct: 100, lastEventId: 'evt-9f21', lastEventAt: '2026-08-27T10:12:00Z', syncStatus: 'synced' },
  { programmeId: 'ACA-CLD-230', status: 'in_progress', progressPct: 45, lastEventId: 'evt-a733', lastEventAt: '2026-12-12T18:40:00Z', syncStatus: 'synced' },
  { programmeId: 'ACA-DOP-210', status: 'enrolled', lastEventId: 'evt-a0c4', lastEventAt: '2026-11-02T08:05:00Z', syncStatus: 'stale' },
  { programmeId: 'ACA-CLD-210', status: 'link_opened', lastEventId: 'local-open-1', lastEventAt: '2026-12-10T09:00:00Z', syncStatus: 'synced' },
];

export const MENTORSHIP: MentorshipRelationship = {
  id: 'rel-77', mentorId: 'm-1', status: 'active', startedAt: '2026-10-01',
  sharing: { goals: true, pathway: true, skills: true, portfolio: false },
  milestones: [
    { id: 'ms-1', text: 'Agree 6-month development plan', goalId: 'g-1', due: '2026-11-30', status: 'done' },
    { id: 'ms-2', text: 'Finish Terraform programme and build a landing zone', goalId: 'g-2', due: '2027-02-28', status: 'agreed' },
    { id: 'ms-3', text: 'Mock technical interview for a Cloud Engineer role', goalId: 'g-1', due: '2027-05-15', status: 'agreed' },
  ],
  feedback: [
    { id: 'fb-1', date: '2026-11-28', text: 'Good progress on fundamentals. Prioritise IaC depth over breadth for the next quarter and get your container project reviewed.', addToPortfolio: false },
  ],
};

export const MEMBER_POD_IDS = ['pod-cloud', 'pod-azure'];

/** Sample webhook stream used by the Admin integration view to demonstrate idempotency. */
export const SAMPLE_EVENTS: LearningIntegrationEvent[] = [
  { sourceEventId: 'evt-b101', memberMappingId: 'map-004817', eventType: 'progress.updated', programmeRef: 'ACA-CLD-230', eventTime: '2026-12-14T07:20:00Z', progressPct: 52, signatureValid: true },
  { sourceEventId: 'evt-b101', memberMappingId: 'map-004817', eventType: 'progress.updated', programmeRef: 'ACA-CLD-230', eventTime: '2026-12-14T07:20:00Z', progressPct: 52, signatureValid: true },
  { sourceEventId: 'evt-b0f9', memberMappingId: 'map-004817', eventType: 'progress.updated', programmeRef: 'ACA-CLD-230', eventTime: '2026-12-11T07:20:00Z', progressPct: 40, signatureValid: true },
  { sourceEventId: 'evt-b102', memberMappingId: 'map-009999', eventType: 'enrolment.created', programmeRef: 'ACA-SEC-101', eventTime: '2026-12-14T08:00:00Z', signatureValid: true },
  { sourceEventId: 'evt-b103', memberMappingId: 'map-004817', eventType: 'completion.confirmed', programmeRef: 'ACA-DOP-210', eventTime: '2026-12-14T09:00:00Z', signatureValid: false },
];

export const AUDIT_SEED: AuditEvent[] = [
  { id: 'au-1', at: '2026-12-09T14:03:00Z', actor: 'Adaeze Okafor', actorRole: 'member', action: 'evidence_review.requested', entityType: 'PortfolioItem', entityId: 'pf-1' },
  { id: 'au-2', at: '2026-12-02T10:15:00Z', actor: 'Content Admin', actorRole: 'admin', action: 'pathway.version_submitted', entityType: 'CareerDomain', entityId: 'ai', detail: 'AI Engineering 0.9.0 sent for SME review' },
  { id: 'au-3', at: '2026-11-28T16:40:00Z', actor: 'Content Admin', actorRole: 'admin', action: 'pathway.published', entityType: 'CareerDomain', entityId: 'cloud', detail: 'Cloud Engineering 1.0.0' },
  { id: 'au-4', at: '2026-09-21T09:02:00Z', actor: 'Assessor K. Adeyemi', actorRole: 'assessor', action: 'assessment.outcome_recorded', entityType: 'SkillAssessment', entityId: 'as-101', detail: 'Cloud fundamentals → Advanced (rubric ETEN-RB-2026.1)' },
];
