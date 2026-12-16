/**
 * SAMPLE data for the employer journey (interviews with scorecards, offers, decisions, invitations and a
 * filled vacancy), so Lumen Ledger's outcomes page has history to show. All FICTIONAL.
 * Kept apart from sample.ts so the two can evolve independently.
 */
import type {
  Application, CandidateInvitation, CandidateRef, HiringDecision, Interview, Offer, SkillEvidence, StageEvent, Vacancy,
} from '@/domain/recruiter/types';

const ORG = 'org-lumen';

/** A filled and closed Lumen Ledger vacancy. */
export const JOURNEY_VACANCIES: Vacancy[] = [
  { id: 'v-servicedesk-lead', organisationId: ORG, title: 'IT Service Desk Lead', domainId: 'itops',
    summary: 'Lead a five-person service desk and keep 180 staff productive across two offices.',
    responsibilities: ['Run the service desk and its SLAs', 'Own laptops, accounts and access', 'Coach the support team'],
    location: 'Lagos', arrangement: 'onsite', employmentType: 'full_time', salary: { min: 600000, max: 850000, currency: 'NGN', period: 'month' },
    experience: '3+ years in IT support, 1+ leading a team',
    competencies: [
      { skillId: 'service-desk', targetLevel: 3, required: true }, { skillId: 'identity-dir', targetLevel: 2, required: true },
      { skillId: 'endpoint', targetLevel: 2, required: true }, { skillId: 'communication', targetLevel: 3, required: true },
      { skillId: 'networking-basics', targetLevel: 2, required: false },
    ],
    status: 'closed', closesAt: '2026-10-31', createdAt: '2026-10-03', publishedAt: '2026-10-06', managed: false },
];

/** Applicants to the filled vacancy. They applied, so they are visible to Lumen; none are in talent search. */
export const JOURNEY_CANDIDATES: CandidateRef[] = [
  { candidateId: 'ETEN-005210', etenMember: true, name: 'Bisi Adewale', initials: 'BA', headline: 'IT Support Team Lead', location: 'Lagos, Nigeria', yearsExperience: 5, domainIds: ['itops'] },
  { candidateId: 'EXT-000231', etenMember: false, name: 'Chidi Okeke', initials: 'CO', headline: 'Senior IT Support Engineer', location: 'Lagos, Nigeria', yearsExperience: 6, domainIds: ['itops'] },
  { candidateId: 'ETEN-004120', etenMember: true, name: 'Halima Yusuf', initials: 'HY', headline: 'IT Support Specialist', location: 'Abuja, Nigeria', yearsExperience: 1, domainIds: ['itops'] },
  { candidateId: 'ETEN-003377', etenMember: true, name: 'Ruth Eko', initials: 'RE', headline: 'Service Desk Supervisor', location: 'Lagos, Nigeria', yearsExperience: 4, domainIds: ['itops'] },
];

const e = (skillId: string, level: 1 | 2 | 3 | 4, provenance: SkillEvidence['provenance'], source?: string): SkillEvidence => ({ skillId, level, provenance, source });
export const JOURNEY_SKILLS: Record<string, SkillEvidence[]> = {
  'ETEN-005210': [e('service-desk', 3, 'formally_assessed', 'ETEN Service Desk Practical v1'), e('identity-dir', 3, 'evidence_validated', 'Entra ID onboarding runbook'), e('endpoint', 2, 'formally_assessed', 'ETEN Endpoint Assessment'), e('communication', 3, 'evidence_validated', 'Mentor-reviewed incident write-ups'), e('networking-basics', 2, 'self_assessed')],
  'EXT-000231': [e('service-desk', 4, 'self_declared'), e('identity-dir', 3, 'self_declared'), e('endpoint', 3, 'self_declared'), e('communication', 3, 'self_declared'), e('networking-basics', 3, 'self_declared')],
  'ETEN-004120': [e('service-desk', 2, 'formally_assessed', 'ETEN Service Desk Practical v1'), e('endpoint', 1, 'self_assessed'), e('communication', 2, 'self_assessed')],
  'ETEN-003377': [e('service-desk', 3, 'formally_assessed', 'ETEN Service Desk Practical v1'), e('identity-dir', 2, 'self_assessed'), e('endpoint', 2, 'formally_assessed', 'ETEN Endpoint Assessment'), e('communication', 3, 'self_assessed')],
};

export const JOURNEY_APPLICATIONS: Application[] = [
  { id: 'app-j1', vacancyId: 'v-servicedesk-lead', organisationId: ORG, candidateId: 'ETEN-005210', source: 'eten_invitation', stage: 'hired', submittedAt: '2026-10-09', notes: [{ at: '2026-10-21', by: 'Femi Ogunleye', text: 'Walked us through a real access-review she ran. Clear and calm.' }] },
  { id: 'app-j2', vacancyId: 'v-servicedesk-lead', organisationId: ORG, candidateId: 'EXT-000231', source: 'public_job_page', stage: 'rejected', submittedAt: '2026-10-08', notes: [] },
  { id: 'app-j3', vacancyId: 'v-servicedesk-lead', organisationId: ORG, candidateId: 'ETEN-004120', source: 'public_job_page', stage: 'rejected', submittedAt: '2026-10-10', notes: [] },
  { id: 'app-j4', vacancyId: 'v-servicedesk-lead', organisationId: ORG, candidateId: 'ETEN-003377', source: 'public_job_page', stage: 'withdrawn', submittedAt: '2026-10-11', withdrawnAt: '2026-11-02', notes: [] },
];

const ev = (id: string, applicationId: string, from: StageEvent['from'], to: StageEvent['to'], at: string, actor = 'Chioma Eze', reason?: string): StageEvent => ({ id, applicationId, from, to, actor, at: `${at}T10:00:00Z`, ...(reason ? { reason } : {}) });
export const JOURNEY_STAGE_EVENTS: StageEvent[] = [
  ev('se-j1', 'app-j1', 'new', 'screening', '2026-10-12'), ev('se-j2', 'app-j1', 'screening', 'interview', '2026-10-15'),
  ev('se-j3', 'app-j1', 'interview', 'final_review', '2026-10-24', 'Femi Ogunleye'), ev('se-j4', 'app-j1', 'final_review', 'offer', '2026-10-28'),
  ev('se-j5', 'app-j1', 'offer', 'hired', '2026-11-03'),
  ev('se-j6', 'app-j2', 'new', 'screening', '2026-10-12'), ev('se-j7', 'app-j2', 'screening', 'interview', '2026-10-15'),
  ev('se-j8', 'app-j2', 'interview', 'rejected', '2026-10-27', 'Chioma Eze', 'Another candidate was a closer fit'),
  ev('se-j9', 'app-j3', 'new', 'rejected', '2026-10-13', 'Chioma Eze', 'Experience below what the role needs'),
  ev('se-j10', 'app-j4', 'new', 'screening', '2026-10-13'), ev('se-j11', 'app-j4', 'screening', 'interview', '2026-10-16'),
  ev('se-j12', 'app-j4', 'interview', 'offer', '2026-10-29'), ev('se-j13', 'app-j4', 'offer', 'withdrawn', '2026-11-02', 'Ruth Eko', 'Declined offer: accepted another role'),
];

export const JOURNEY_INTERVIEWS: Interview[] = [
  { id: 'int-j1', applicationId: 'app-j1', at: '2026-10-21T09:00:00Z', format: 'onsite', durationMins: 60, where: 'Lumen Ledger, 14 Admiralty Way, Lekki', panel: ['Femi Ogunleye', 'Chioma Eze'], status: 'completed',
    scorecards: [
      { interviewer: 'Femi Ogunleye', recommendation: 'strong_yes', notes: 'Ran a quarterly access review end to end and showed the runbook. Coached two juniors.', submittedAt: '2026-10-21',
        ratings: [{ skillId: 'service-desk', rating: 4 }, { skillId: 'identity-dir', rating: 3 }, { skillId: 'endpoint', rating: 3 }, { skillId: 'communication', rating: 4 }] },
      { interviewer: 'Chioma Eze', recommendation: 'yes', notes: 'Strong on SLAs and escalation; lighter on device management at scale.', submittedAt: '2026-10-22',
        ratings: [{ skillId: 'service-desk', rating: 3 }, { skillId: 'identity-dir', rating: 3 }, { skillId: 'endpoint', rating: 2 }, { skillId: 'communication', rating: 3 }] },
    ] },
  { id: 'int-j2', applicationId: 'app-j2', at: '2026-10-22T13:00:00Z', format: 'video', durationMins: 45, where: 'Video link sent by email', panel: ['Femi Ogunleye'], status: 'completed',
    scorecards: [{ interviewer: 'Femi Ogunleye', recommendation: 'no', notes: 'Good technical depth, but could not describe leading a team or running SLAs.', submittedAt: '2026-10-22',
      ratings: [{ skillId: 'service-desk', rating: 3 }, { skillId: 'identity-dir', rating: 3 }, { skillId: 'endpoint', rating: 3 }, { skillId: 'communication', rating: 2 }] }] },
  { id: 'int-j3', applicationId: 'app-j4', at: '2026-10-23T11:00:00Z', format: 'onsite', durationMins: 60, where: 'Lumen Ledger, 14 Admiralty Way, Lekki', panel: ['Femi Ogunleye', 'Chioma Eze'], status: 'completed',
    scorecards: [{ interviewer: 'Femi Ogunleye', recommendation: 'yes', notes: 'Solid supervisor; good SLA reporting examples.', submittedAt: '2026-10-23',
      ratings: [{ skillId: 'service-desk', rating: 3 }, { skillId: 'identity-dir', rating: 2 }, { skillId: 'endpoint', rating: 3 }, { skillId: 'communication', rating: 3 }] }] },
];

export const JOURNEY_OFFERS: Offer[] = [
  { id: 'off-j1', applicationId: 'app-j1', organisationId: ORG, salary: { amount: 780000, currency: 'NGN', period: 'month' }, startDate: '2026-12-01', expiresAt: '2026-11-04', status: 'accepted', extendedAt: '2026-10-28', respondedAt: '2026-11-03' },
  { id: 'off-j2', applicationId: 'app-j4', organisationId: ORG, salary: { amount: 700000, currency: 'NGN', period: 'month' }, startDate: '2026-12-01', expiresAt: '2026-11-05', status: 'declined', extendedAt: '2026-10-29', respondedAt: '2026-11-02' },
];

export const JOURNEY_DECISIONS: HiringDecision[] = [
  { id: 'dec-j1', applicationId: 'app-j1', organisationId: ORG, decision: 'offer', rationale: 'Met all four required skills with verified evidence; two yes recommendations from the panel.', decidedBy: 'Chioma Eze', at: '2026-10-28T10:00:00Z' },
  { id: 'dec-j2', applicationId: 'app-j4', organisationId: ORG, decision: 'offer', rationale: 'Second role approved for a deputy lead; strong SLA reporting evidence.', decidedBy: 'Chioma Eze', at: '2026-10-29T10:00:00Z' },
  { id: 'dec-j3', applicationId: 'app-j2', organisationId: ORG, decision: 'reject', rationale: 'Another candidate was a closer fit: no evidence of leading a team or running SLAs.', decidedBy: 'Chioma Eze', at: '2026-10-27T10:00:00Z' },
  { id: 'dec-j4', applicationId: 'app-j4', organisationId: ORG, decision: 'offer_declined', rationale: 'Declined offer: accepted another role', decidedBy: 'Chioma Eze', at: '2026-11-02T10:00:00Z' },
  { id: 'dec-j5', applicationId: 'app-j1', organisationId: ORG, decision: 'hire', rationale: 'Offer accepted. Start date 1 December 2026.', decidedBy: 'Chioma Eze', at: '2026-11-03T10:00:00Z' },
];

export const JOURNEY_INVITATIONS: CandidateInvitation[] = [
  { id: 'inv-j1', candidateId: 'ETEN-005210', organisationId: ORG, vacancyId: 'v-servicedesk-lead', message: 'Hello Bisi, your verified service desk skills fit our IT Service Desk Lead role. Would you like to apply?', status: 'accepted', sentAt: '2026-10-07', expiresAt: '2026-11-06', respondedAt: '2026-10-09' },
  { id: 'inv-j2', candidateId: 'ETEN-002291', organisationId: ORG, vacancyId: 'v-cloud-eng', message: 'Hello Ibrahim, we think your skills fit our Cloud Engineer role. Would you like to apply?', status: 'accepted', sentAt: '2026-11-28', expiresAt: '2026-12-28', respondedAt: '2026-11-30' },
  { id: 'inv-j3', candidateId: 'ETEN-000944', organisationId: ORG, vacancyId: 'v-devops', message: 'Hello Sola, would you consider our DevOps Engineer role?', status: 'declined', sentAt: '2026-12-04', expiresAt: '2027-01-03', respondedAt: '2026-12-06' },
  { id: 'inv-j4', candidateId: 'ETEN-003921', organisationId: ORG, vacancyId: 'v-data-scientist', message: 'Hello Amaka, your SQL and analytics work fits our Data Scientist role. Would you like to apply?', status: 'sent', sentAt: '2026-12-12', expiresAt: '2027-01-11' },
];
