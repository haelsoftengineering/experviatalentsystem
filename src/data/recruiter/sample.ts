/**
 * SAMPLE data for the Expervia Recruiter preview.
 *
 * Every organisation, vacancy, candidate, consultant and engagement below is FICTIONAL and is
 * labelled as sample on screen. Nothing here is a real job listing or a real person.
 * In production these come from rc_* tables; candidate skills come from Talent Intelligence.
 *
 * The candidate "Adaeze Okafor" (ETEN-004817) is the same sample ETEN member as the Talent
 * Intelligence preview. Her skills are NOT stored here: Recruiter reads them from the shared
 * Talent Intelligence state, to show one identity across both products.
 */
import type {
  Application, CandidateRef, DiscoveryConsent, GithubSummary, Interview, Organisation, OrganisationMember, Plan, RecruitmentEngagement,
  RecruiterAuditEvent, ServiceRequest, Shortlist, SkillEvidence, StageEvent, Vacancy,
} from '@/domain/recruiter/types';
import { competenciesFromRole } from '@/domain/recruiter/vacancy';
import { roleById } from '@/data/taxonomy';
import { CONSENT_VERSION } from '@/domain/recruiter/consent';

export const ETEN_MEMBER_ID = 'ETEN-004817';
export const DEMO_ORG_ID = 'org-lumen';
export const DEMO_CONSULTANT_ID = 'staff-tobi';

/** Illustrative pricing hypotheses (Recruiter PRD §13). Not approved prices. */
export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', monthlyPriceNgn: 75000, priceNote: 'per month, test price', activeVacancies: 3, seats: 2, discovery: 'none', approved: false },
  { id: 'professional', name: 'Professional', monthlyPriceNgn: 200000, priceNote: 'per month, test price', activeVacancies: 15, seats: 10, discovery: 'limited', approved: false },
  { id: 'enterprise', name: 'Enterprise', monthlyPriceNgn: 500000, priceNote: 'from, per month, test price', activeVacancies: null, seats: null, discovery: 'full', approved: false },
];

export const ORGANISATIONS: Organisation[] = [
  { id: 'org-lumen', name: 'Lumen Ledger', industry: 'Fintech', sizeBand: '51-200', location: 'Lagos', verification: 'verified', planId: 'professional', createdAt: '2026-10-02' },
  { id: 'org-savanna', name: 'Savanna Telecoms', industry: 'Telecoms', sizeBand: '1000+', location: 'Abuja', verification: 'verified', planId: 'enterprise', createdAt: '2026-09-15' },
  { id: 'org-orbit', name: 'Orbit Freight', industry: 'Logistics', sizeBand: '201-1000', location: 'Lagos', verification: 'pending', planId: 'starter', createdAt: '2026-11-20' },
];

export const ORG_MEMBERS: OrganisationMember[] = [
  { organisationId: 'org-lumen', userId: 'u-chioma', name: 'Chioma Eze', role: 'employer_admin', status: 'active' },
  { organisationId: 'org-lumen', userId: 'u-femi', name: 'Femi Ogunleye', role: 'hiring_manager', status: 'active' },
  { organisationId: 'org-lumen', userId: 'u-ngozi', name: 'Ngozi Nwosu', role: 'interviewer', status: 'invited' },
];

const tpl = (id: string) => competenciesFromRole(roleById(id)!);

export const VACANCIES: Vacancy[] = [
  { id: 'v-cloud-eng', organisationId: 'org-lumen', title: 'Cloud Engineer', roleTemplateId: 'cloud-engineer', domainId: 'cloud',
    summary: 'Build and run the secure, automated Azure and AWS environments behind our payments platform.',
    responsibilities: ['Provision environments with Terraform', 'Own network and identity foundations', 'Automate deployments with the platform team'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 900000, max: 1400000, currency: 'NGN', period: 'month' },
    experience: '2+ years hands-on with a major cloud platform', competencies: tpl('cloud-engineer'), status: 'published',
    closesAt: '2027-01-31', createdAt: '2026-11-25', publishedAt: '2026-11-28', managed: false },
  { id: 'v-devops', organisationId: 'org-lumen', title: 'DevOps Engineer', roleTemplateId: 'devops-engineer', domainId: 'devops',
    summary: 'Own CI/CD and our Kubernetes platform so product teams can ship safely every day.',
    responsibilities: ['Maintain GitHub Actions pipelines', 'Run and upgrade our Kubernetes clusters', 'Improve observability and on-call'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 1000000, max: 1600000, currency: 'NGN', period: 'month' },
    experience: '3+ years in DevOps or platform engineering', competencies: tpl('devops-engineer'), status: 'published',
    closesAt: '2027-02-15', createdAt: '2026-12-01', publishedAt: '2026-12-03', managed: false },
  { id: 'v-backend', organisationId: 'org-lumen', title: 'Backend Software Engineer', roleTemplateId: 'software-engineer', domainId: 'swe',
    summary: 'Design and build reliable APIs for card issuing and settlement.',
    responsibilities: ['Build and test services', 'Review code', 'Work with product on design'],
    location: 'Remote (Nigeria)', arrangement: 'remote', employmentType: 'full_time', experience: '3+ years building production APIs',
    competencies: tpl('software-engineer'), status: 'draft', createdAt: '2026-12-12', managed: false },
  { id: 'v-soc', organisationId: 'org-savanna', title: 'SOC Analyst (2 roles)', roleTemplateId: 'soc-analyst', domainId: 'cyber',
    summary: 'Monitor and investigate alerts across a national network in a 24/7 security operations centre.',
    responsibilities: ['Triage SIEM alerts', 'Investigate and escalate incidents', 'Improve playbooks'],
    location: 'Abuja', arrangement: 'onsite', employmentType: 'full_time', experience: '1+ year in IT support, networking or security',
    competencies: tpl('soc-analyst'), status: 'published', closesAt: '2027-01-20', createdAt: '2026-11-10', publishedAt: '2026-11-12', managed: true },
  { id: 'v-cloudsec', organisationId: 'org-savanna', title: 'Cloud Security Engineer', roleTemplateId: 'cloud-sec-engineer', domainId: 'cyber',
    summary: 'Secure cloud identities, networks and workloads as we move core systems to the cloud.',
    responsibilities: ['Design IAM guardrails', 'Automate security controls in IaC', 'Run vulnerability management for cloud'],
    location: 'Abuja or Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 1200000, max: 1900000, currency: 'NGN', period: 'month' },
    experience: '3+ years in cloud or security engineering', competencies: tpl('cloud-sec-engineer'), status: 'published',
    closesAt: '2027-02-28', createdAt: '2026-12-05', publishedAt: '2026-12-06', managed: false },
  { id: 'v-data', organisationId: 'org-orbit', title: 'Data Engineer', roleTemplateId: 'data-engineer', domainId: 'data',
    summary: 'Build the pipelines that turn shipment and fleet data into daily operational reporting.',
    responsibilities: ['Build ELT pipelines', 'Model warehouse tables', 'Add data quality checks'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'contract', experience: '2+ years building data pipelines',
    competencies: tpl('data-engineer'), status: 'published', closesAt: '2027-01-25', createdAt: '2026-11-22', publishedAt: '2026-11-24', managed: true },
  { id: 'v-it-support', organisationId: 'org-orbit', title: 'IT Support Engineer', roleTemplateId: 'it-support', domainId: 'itops',
    summary: 'Keep 400 staff across our Lagos hub and depots productive with fast, friendly IT support.',
    responsibilities: ['Resolve service desk tickets', 'Manage laptops and user accounts', 'Document fixes in the knowledge base'],
    location: 'Lagos', arrangement: 'onsite', employmentType: 'full_time', salary: { min: 350000, max: 550000, currency: 'NGN', period: 'month' },
    experience: '1+ year in IT support', competencies: tpl('it-support'), status: 'published',
    closesAt: '2027-02-10', createdAt: '2026-12-08', publishedAt: '2026-12-09', managed: false },
  { id: 'v-data-scientist', organisationId: 'org-lumen', title: 'Data Scientist', domainId: 'data',
    summary: 'Build and evaluate models for fraud detection and credit risk, and explain the results to product and risk teams.',
    responsibilities: ['Explore transaction data and engineer features', 'Train, evaluate and monitor models', 'Present findings to non-technical teams'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 1100000, max: 1700000, currency: 'NGN', period: 'month' },
    experience: '2+ years in data science or machine learning',
    competencies: [{ skillId: 'python-data', targetLevel: 3, required: true }, { skillId: 'ml-fundamentals', targetLevel: 3, required: true }, { skillId: 'sql', targetLevel: 3, required: true }, { skillId: 'ai-eval', targetLevel: 2, required: true }, { skillId: 'bi', targetLevel: 2, required: false }, { skillId: 'communication', targetLevel: 2, required: false }],
    status: 'published', closesAt: '2027-02-20', createdAt: '2026-12-11', publishedAt: '2026-12-12', managed: false },
  { id: 'v-senior-data-eng', organisationId: 'org-savanna', title: 'Senior Data Engineer', roleTemplateId: 'data-engineer', domainId: 'data',
    summary: 'Lead the data platform that turns network and billing events into trusted, near-real-time reporting.',
    responsibilities: ['Design streaming and batch pipelines', 'Set data quality and governance standards', 'Mentor data engineers'],
    location: 'Abuja or Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 1500000, max: 2300000, currency: 'NGN', period: 'month' },
    experience: '5+ years building data pipelines at scale',
    competencies: [...tpl('data-engineer').map((c) => ({ ...c, targetLevel: Math.min(4, c.targetLevel + (c.required ? 1 : 0)) as 1 | 2 | 3 | 4 })), { skillId: 'data-governance', targetLevel: 3, required: false }],
    status: 'published', closesAt: '2027-03-05', createdAt: '2026-12-12', publishedAt: '2026-12-13', managed: false },
  { id: 'v-digital-transformation', organisationId: 'org-orbit', title: 'Digital Transformation Lead', domainId: 'lead',
    summary: 'Lead the move from paper and spreadsheets to connected digital operations across our hubs and depots.',
    responsibilities: ['Own the transformation roadmap and business case', 'Lead delivery across operations, finance and IT', 'Manage vendors and change adoption'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 1800000, max: 2600000, currency: 'NGN', period: 'month' },
    experience: '7+ years in technology delivery, with at least 3 leading change programmes',
    competencies: [{ skillId: 'delivery-mgmt', targetLevel: 4, required: true }, { skillId: 'tech-leadership', targetLevel: 3, required: true }, { skillId: 'communication', targetLevel: 4, required: true }, { skillId: 'enterprise-arch', targetLevel: 2, required: false }, { skillId: 'people-mgmt', targetLevel: 3, required: false }],
    status: 'published', closesAt: '2027-02-28', createdAt: '2026-12-13', publishedAt: '2026-12-14', managed: true },
  { id: 'v-digital-marketing', organisationId: 'org-lumen', title: 'Digital Marketing Manager', domainId: 'data',
    summary: 'Grow card sign-ups through paid, social and lifecycle campaigns, with every decision backed by data.',
    responsibilities: ['Plan and run paid and social campaigns', 'Own the marketing analytics dashboard', 'Run experiments on onboarding and retention'],
    location: 'Lagos', arrangement: 'hybrid', employmentType: 'full_time', salary: { min: 800000, max: 1200000, currency: 'NGN', period: 'month' },
    experience: '4+ years in digital or performance marketing',
    // The ETEN skills framework has no marketing competencies yet; these are the closest existing skills.
    competencies: [{ skillId: 'communication', targetLevel: 3, required: true }, { skillId: 'bi', targetLevel: 3, required: true }, { skillId: 'sql', targetLevel: 2, required: false }, { skillId: 'delivery-mgmt', targetLevel: 2, required: false }],
    status: 'published', closesAt: '2027-02-15', createdAt: '2026-12-13', publishedAt: '2026-12-14', managed: false },
];

/** Other sample candidates. In production their skills come from Talent Intelligence through the gateway. */
export const CANDIDATES: CandidateRef[] = [
  { candidateId: ETEN_MEMBER_ID, etenMember: true, name: 'Adaeze Okafor', initials: 'AO', headline: 'Cloud Support Associate', location: 'Lagos, Nigeria', yearsExperience: 3, domainIds: ['cloud', 'itops'] },
  { candidateId: 'ETEN-002291', etenMember: true, name: 'Ibrahim Musa', initials: 'IM', headline: 'Cloud Engineer', location: 'Abuja, Nigeria', yearsExperience: 5, domainIds: ['cloud', 'devops'] },
  { candidateId: 'ETEN-003150', etenMember: true, name: 'Kemi Adeyemi', initials: 'KA', headline: 'DevOps Engineer', location: 'Lagos, Nigeria', yearsExperience: 4, domainIds: ['devops', 'cloud'] },
  { candidateId: 'ETEN-001877', etenMember: true, name: 'Emeka Obi', initials: 'EO', headline: 'Security Analyst', location: 'Port Harcourt, Nigeria', yearsExperience: 4, domainIds: ['cyber'] },
  { candidateId: 'ETEN-004402', etenMember: true, name: 'Zainab Bello', initials: 'ZB', headline: 'Junior DevOps Engineer', location: 'Kano, Nigeria', yearsExperience: 1, domainIds: ['devops'] },
  { candidateId: 'EXT-000118', etenMember: false, name: 'Tunde Bakare', initials: 'TB', headline: 'Systems Administrator', location: 'Ibadan, Nigeria', yearsExperience: 6, domainIds: ['itops', 'cloud'] },
  { candidateId: 'ETEN-003921', etenMember: true, name: 'Amaka Nnadi', initials: 'AN', headline: 'Data Analyst', location: 'Lagos, Nigeria', yearsExperience: 3, domainIds: ['data'] },
  { candidateId: 'ETEN-000944', etenMember: true, name: 'Sola Akinwale', initials: 'SA', headline: 'Senior Cloud Engineer', location: 'Lagos, Nigeria', yearsExperience: 8, domainIds: ['cloud'] },
];

const e = (skillId: string, level: 1 | 2 | 3 | 4, provenance: SkillEvidence['provenance'], source?: string): SkillEvidence => ({ skillId, level, provenance, source });

/** Sample Talent Intelligence projections for candidates other than the shared ETEN member. */
export const CANDIDATE_SKILLS: Record<string, SkillEvidence[]> = {
  'ETEN-002291': [e('cloud-fundamentals', 4, 'formally_assessed', 'ETEN Cloud Assessment v2'), e('cloud-networking', 3, 'evidence_validated', 'Hub-and-spoke network project'), e('cloud-iam', 3, 'formally_assessed', 'ETEN IAM Practical v1'), e('iac', 3, 'evidence_validated', 'Terraform landing zone project'), e('cloud-compute', 3, 'self_assessed'), e('cicd', 2, 'self_declared'), e('finops', 2, 'self_declared')],
  'ETEN-003150': [e('cicd', 3, 'evidence_validated', 'GitOps pipeline project'), e('containers', 3, 'formally_assessed', 'ETEN Kubernetes Practical'), e('observability', 2, 'self_assessed'), e('iac', 3, 'self_declared'), e('linux', 3, 'formally_assessed', 'ETEN Linux Assessment'), e('scripting', 3, 'self_declared'), e('cloud-fundamentals', 2, 'self_declared')],
  'ETEN-001877': [e('sec-fundamentals', 3, 'formally_assessed', 'ETEN Security Foundations'), e('siem', 3, 'evidence_validated', 'Detection rules portfolio'), e('incident-response', 2, 'self_assessed'), e('networking-basics', 3, 'self_declared'), e('cloud-security', 2, 'self_declared'), e('vuln-mgmt', 2, 'self_declared')],
  'ETEN-004402': [e('linux', 2, 'self_assessed'), e('scripting', 2, 'self_declared'), e('git', 2, 'self_declared'), e('cicd', 1, 'self_declared'), e('containers', 1, 'self_declared')],
  'EXT-000118': [e('windows-server', 3, 'self_declared'), e('identity-dir', 3, 'self_declared'), e('networking-basics', 3, 'self_declared'), e('cloud-fundamentals', 2, 'self_declared'), e('scripting', 2, 'self_declared')],
  'ETEN-003921': [e('sql', 3, 'formally_assessed', 'ETEN SQL Assessment'), e('bi', 3, 'evidence_validated', 'Sales dashboard project'), e('python-data', 2, 'self_assessed'), e('etl', 2, 'self_declared'), e('data-modelling', 2, 'self_declared')],
  'ETEN-000944': [e('cloud-fundamentals', 4, 'evidence_validated', 'Architecture review portfolio'), e('cloud-networking', 4, 'formally_assessed', 'ETEN Cloud Networking Assessment'), e('cloud-iam', 3, 'formally_assessed', 'ETEN IAM Practical v1'), e('iac', 4, 'evidence_validated', 'Terraform module library'), e('cloud-compute', 3, 'formally_assessed', 'ETEN Cloud Assessment v2'), e('cloud-arch', 3, 'self_assessed'), e('finops', 3, 'self_declared')],
};

/**
 * Sample public GitHub summaries (fictional). Ibrahim and Zainab have switched on GitHub sharing;
 * Sola connected GitHub but did NOT switch sharing on, so employers never see his.
 */
export const CANDIDATE_GITHUB: Record<string, GithubSummary> = {
  'ETEN-002291': { login: 'ibrahim-musa-cloud', profileUrl: 'https://github.com/ibrahim-musa-cloud', status: 'not_reviewed',
    languages: [{ name: 'HCL', share: 61 }, { name: 'Python', share: 22 }, { name: 'Shell', share: 17 }],
    topRepos: [
      { name: 'azure-landing-zone', description: 'Hub-and-spoke Azure landing zone in Terraform with policy guardrails', language: 'HCL', url: 'https://github.com/ibrahim-musa-cloud/azure-landing-zone', pushedAt: '2026-12-02' },
      { name: 'cost-report-bot', description: 'Daily cloud cost digest to Slack', language: 'Python', url: 'https://github.com/ibrahim-musa-cloud/cost-report-bot', pushedAt: '2026-10-19' },
    ] },
  'ETEN-004402': { login: 'zainab-builds', profileUrl: 'https://github.com/zainab-builds', status: 'not_reviewed',
    languages: [{ name: 'Shell', share: 38 }, { name: 'Dockerfile', share: 27 }, { name: 'YAML', share: 20 }, { name: 'Go', share: 15 }],
    topRepos: [
      { name: 'k8s-homelab', description: 'Three-node k3s cluster with GitOps (Flux) and Prometheus', language: 'Shell', url: 'https://github.com/zainab-builds/k8s-homelab', pushedAt: '2026-12-11' },
      { name: 'actions-playground', description: 'GitHub Actions pipelines for a small Go API', language: 'Go', url: 'https://github.com/zainab-builds/actions-playground', pushedAt: '2026-11-27' },
    ] },
  'ETEN-000944': { login: 'sola-akin', profileUrl: 'https://github.com/sola-akin', status: 'not_reviewed',
    languages: [{ name: 'HCL', share: 80 }, { name: 'Go', share: 20 }],
    topRepos: [{ name: 'terraform-modules', description: 'Reusable Terraform modules', language: 'HCL', url: 'https://github.com/sola-akin/terraform-modules', pushedAt: '2026-12-01' }] },
};

const consent = (candidateId: string, scope: DiscoveryConsent['scope'], roles: string[], availability: DiscoveryConsent['availability'], arrangements: DiscoveryConsent['openTo']['arrangements'] = ['hybrid', 'remote'], status: DiscoveryConsent['status'] = 'opted_in'): DiscoveryConsent =>
  ({ candidateId, status, scope, openTo: { roles, arrangements, locations: ['Lagos', 'Abuja', 'Remote'] }, availability, consentVersion: CONSENT_VERSION, grantedAt: '2026-11-01', updatedAt: '2026-11-01' });

/**
 * Discovery consents. The shared ETEN member starts with NO consent record: discovery is off by default.
 * Kemi has paused and Tunde (external) has not opted in, so neither appears in talent search.
 */
export const CONSENTS: DiscoveryConsent[] = [
  { ...consent('ETEN-002291', 'profile', ['Cloud Engineer', 'Cloud Security Engineer'], '1_month'), shareGithub: true },
  consent('ETEN-003150', 'card', ['DevOps Engineer'], '3_months', ['hybrid', 'remote'], 'paused'),
  consent('ETEN-001877', 'card', ['SOC Analyst', 'Security Analyst', 'Cloud Security Engineer'], 'immediately', ['onsite', 'hybrid']),
  { ...consent('ETEN-004402', 'card', ['Junior DevOps Engineer', 'DevOps Engineer'], 'immediately', ['remote', 'hybrid', 'onsite']), shareGithub: true },
  consent('ETEN-003921', 'profile', ['Data Engineer', 'Analytics Engineer'], '1_month'),
  consent('ETEN-000944', 'card', ['Cloud Engineer', 'Cloud Solutions Architect'], '3_months', ['remote', 'hybrid']),
];

export const APPLICATIONS: Application[] = [
  { id: 'app-1', vacancyId: 'v-cloud-eng', organisationId: 'org-lumen', candidateId: ETEN_MEMBER_ID, source: 'public_job_page', stage: 'screening', submittedAt: '2026-12-04', notes: [] },
  { id: 'app-2', vacancyId: 'v-cloud-eng', organisationId: 'org-lumen', candidateId: 'ETEN-002291', source: 'eten_invitation', stage: 'interview', submittedAt: '2026-11-30', notes: [{ at: '2026-12-08', by: 'Femi Ogunleye', text: 'Strong landing zone evidence. Panel interview booked.' }] },
  { id: 'app-3', vacancyId: 'v-cloud-eng', organisationId: 'org-lumen', candidateId: 'EXT-000118', source: 'public_job_page', stage: 'new', submittedAt: '2026-12-13', notes: [] },
  { id: 'app-4', vacancyId: 'v-cloud-eng', organisationId: 'org-lumen', candidateId: 'ETEN-000944', source: 'public_job_page', stage: 'shortlisted', submittedAt: '2026-12-02', notes: [] },
  { id: 'app-5', vacancyId: 'v-devops', organisationId: 'org-lumen', candidateId: 'ETEN-004402', source: 'public_job_page', stage: 'initial_review', submittedAt: '2026-12-10', notes: [] },
  { id: 'app-6', vacancyId: 'v-devops', organisationId: 'org-lumen', candidateId: 'ETEN-003150', source: 'public_job_page', stage: 'assessment', submittedAt: '2026-12-05', notes: [] },
  { id: 'app-7', vacancyId: 'v-soc', organisationId: 'org-savanna', candidateId: 'ETEN-001877', source: 'managed_sourcing', stage: 'shortlisted', submittedAt: '2026-11-25', notes: [] },
  { id: 'app-8', vacancyId: 'v-data', organisationId: 'org-orbit', candidateId: 'ETEN-003921', source: 'managed_sourcing', stage: 'screening', submittedAt: '2026-12-01', notes: [] },
];

export const STAGE_EVENTS: StageEvent[] = [
  { id: 'se-1', applicationId: 'app-2', from: 'shortlisted', to: 'interview', actor: 'Femi Ogunleye', at: '2026-12-08T10:00:00Z' },
  { id: 'se-2', applicationId: 'app-4', from: 'screening', to: 'shortlisted', actor: 'Chioma Eze', at: '2026-12-09T14:20:00Z' },
  { id: 'se-3', applicationId: 'app-1', from: 'initial_review', to: 'screening', actor: 'Chioma Eze', at: '2026-12-10T09:05:00Z' },
];

export const INTERVIEWS: Interview[] = [
  { id: 'int-1', applicationId: 'app-2', at: '2026-12-18T10:00:00Z', format: 'video', panel: ['Femi Ogunleye', 'Ngozi Nwosu'], status: 'scheduled' },
];

export const ENGAGEMENTS: RecruitmentEngagement[] = [
  { id: 'eng-1', organisationId: 'org-savanna', title: 'SOC Analysts for the Abuja security operations centre', hires: 2, consultantId: DEMO_CONSULTANT_ID, consultantName: 'Tobi Adebayo',
    status: 'shortlist_shared', commercialModel: 'placement_fee', vacancyIds: ['v-soc'], requestedAt: '2026-11-08', targetDate: '2027-01-31', placementsConfirmed: 0,
    milestones: [{ label: 'Scope and terms agreed', done: true }, { label: 'Sourcing', done: true }, { label: 'Screening', done: true }, { label: 'Shortlist shared with client', done: true }, { label: 'Client interviews', done: false }, { label: 'Offer and placement', done: false }] },
  { id: 'eng-2', organisationId: 'org-orbit', title: 'Data engineering team (3 hires)', hires: 3, consultantId: DEMO_CONSULTANT_ID, consultantName: 'Tobi Adebayo',
    status: 'sourcing', commercialModel: 'retainer', vacancyIds: ['v-data'], requestedAt: '2026-11-21', targetDate: '2027-03-15', placementsConfirmed: 0,
    milestones: [{ label: 'Scope and terms agreed', done: true }, { label: 'Sourcing', done: false }, { label: 'Screening', done: false }, { label: 'Shortlist shared with client', done: false }, { label: 'Client interviews', done: false }, { label: 'Offer and placement', done: false }] },
];

export const SERVICE_REQUESTS: ServiceRequest[] = [
  { id: 'sr-1', organisationName: 'Harbour Health Group', contactName: 'Dr. Funmi Ade', roles: 'IT Support Lead, Systems Administrator', hires: 2, timeline: 'Within 2 months', location: 'Lagos', scope: 'full', receivedAt: '2026-12-13', status: 'new' },
  { id: 'sr-2', organisationName: 'Crestview Microfinance', contactName: 'Uche Nwankwo', roles: 'Security Analyst', hires: 1, timeline: 'Q1 2027', location: 'Enugu', scope: 'screening_and_assessment', receivedAt: '2026-12-11', status: 'contacted' },
];

export const SHORTLISTS: Shortlist[] = [
  { id: 'sl-1', engagementId: 'eng-1', candidateIds: ['ETEN-001877'], sharedFields: 'card', sharedAt: '2026-12-09', expiresAt: '2027-01-09' },
];

export const RC_AUDIT_SEED: RecruiterAuditEvent[] = [
  { id: 'rau-1', at: '2026-12-10T09:05:00Z', actor: 'Chioma Eze', organisationId: 'org-lumen', action: 'application.stage_changed', entity: 'app-1', detail: 'Initial review → Screening' },
  { id: 'rau-2', at: '2026-12-09T11:00:00Z', actor: 'Tobi Adebayo', organisationId: 'org-savanna', action: 'shortlist.shared', entity: 'sl-1', detail: 'Card fields, expires 9 Jan 2027' },
];
