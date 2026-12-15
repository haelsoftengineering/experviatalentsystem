/**
 * SAMPLE aggregate metrics for the Talent Intelligence admin console (ADMIN-001..008).
 * Illustrative numbers only — not ETEN performance data and not targets (PRD §14).
 * In production these are computed server-side from source records with
 * minimum-cohort suppression (see domain/permissions.ts → MIN_COHORT).
 */
export const DATA_FRESHNESS = { generatedAt: '2026-12-15T06:00:00Z', academySyncAt: '2026-12-15T05:45:00Z', source: 'Nightly aggregate job (sample)' };

export const HEADLINE = {
  eligibleMembers: 2480,
  profilesStarted: 1312,
  pathwaySelected: 964,
  withAnySkill: 1188,
  withVerifiedSkill: 341,
  planActive: 612,
  portfolioItems: 455,
  portfolioReviewed: 118,
};

/** Members with ≥1 skill in the domain, split by strongest provenance. */
export const SKILLS_BY_DOMAIN: { domainId: string; self_declared: number; self_assessed: number; verified: number }[] = [
  { domainId: 'cloud', self_declared: 182, self_assessed: 96, verified: 88 },
  { domainId: 'swe', self_declared: 214, self_assessed: 71, verified: 64 },
  { domainId: 'data', self_declared: 156, self_assessed: 58, verified: 41 },
  { domainId: 'cyber', self_declared: 131, self_assessed: 62, verified: 47 },
  { domainId: 'devops', self_declared: 97, self_assessed: 44, verified: 39 },
  { domainId: 'itops', self_declared: 88, self_assessed: 30, verified: 36 },
  { domainId: 'ai', self_declared: 141, self_assessed: 39, verified: 18 },
  { domainId: 'lead', self_declared: 47, self_assessed: 12, verified: 8 },
];

export const PATHWAY_ADOPTION: { domainId: string; members: number }[] = [
  { domainId: 'cloud', members: 218 }, { domainId: 'swe', members: 187 }, { domainId: 'data', members: 142 },
  { domainId: 'ai', members: 133 }, { domainId: 'cyber', members: 121 }, { domainId: 'devops', members: 92 },
  { domainId: 'itops', members: 52 }, { domainId: 'lead', members: 19 },
];

export const ASSESSMENT_FUNNEL = [
  { label: 'Started a self-assessment', n: 702 },
  { label: 'Completed self-assessment', n: 588 },
  { label: 'Requested formal assessment or evidence review', n: 263 },
  { label: 'Outcome recorded by assessor', n: 214 },
];

export const REVIEW_QUEUE_SAMPLE = [
  { id: 'rq-1', member: 'Member #6120', skill: 'siem', type: 'formally_assessed', submitted: '2026-12-01', assignedTo: 'You', ageDays: 14 },
  { id: 'rq-2', member: 'Member #2219', skill: 'etl', type: 'evidence_validated', submitted: '2026-12-04', assignedTo: 'Assessor B', ageDays: 11 },
  { id: 'rq-3', member: 'Member #7731', skill: 'backend-apis', type: 'evidence_validated', submitted: '2026-12-08', assignedTo: 'You', ageDays: 7 },
];

export const ACADEMY_FUNNEL = [
  { label: 'Programme links opened from ETEN', n: 1460, note: 'ETEN click events' },
  { label: 'Enrolments confirmed by Academy', n: 498, note: 'Academy webhook' },
  { label: 'Completions confirmed by Academy', n: 173, note: 'Academy webhook' },
];

export const ENGAGEMENT = [
  { label: 'Active mentorships with a linked development milestone', n: 146 },
  { label: 'Members in mapped Pod learning or project activities', n: 389 },
  { label: 'Recommendations accepted (last 30 days)', n: 731 },
  { label: 'Recommendations dismissed (last 30 days)', n: 402 },
  { label: 'Recommendations reported as inaccurate', n: 6 },
];

export const POD_ROWS = [
  { pod: 'Cloud Engineering Pod', members: 214, inDevActivities: 92, topTheme: 'Infrastructure as code' },
  { pod: 'Software Engineering Pod', members: 231, inDevActivities: 81, topTheme: 'Backend & APIs' },
  { pod: 'Data & AI Pod', members: 205, inDevActivities: 77, topTheme: 'LLM application development' },
  { pod: 'Cybersecurity Pod', members: 192, inDevActivities: 64, topTheme: 'Security monitoring (SIEM)' },
  { pod: 'DevOps & Platform Pod', members: 156, inDevActivities: 51, topTheme: 'Docker & Kubernetes' },
  { pod: 'Tech Leadership Circle', members: 61, inDevActivities: 8, topTheme: 'Technical leadership' },
];

export const METRIC_DEFINITIONS: { name: string; def: string }[] = [
  { name: 'Skills profile coverage', def: 'Members with at least one recorded skill, split by the strongest provenance they hold. Self-declared and verified counts are never added together.' },
  { name: 'Verified', def: 'Skill level from an approved formal assessment or evidence review by an authorised assessor.' },
  { name: 'Pathway adoption', def: 'Members who have saved a target role in the domain.' },
  { name: 'Development plan activation', def: 'Members who accepted or created at least one development action.' },
  { name: 'Academy completions', def: 'Only completion.confirmed events received from Expervia Academy and reconciled. ETEN never infers completion.' },
  { name: 'Pod development participation', def: 'Members who joined a mapped Pod learning or project activity. Participation is not proficiency validation.' },
  { name: 'Suppression', def: 'Any cell under 10 members is hidden to reduce re-identification risk.' },
];
