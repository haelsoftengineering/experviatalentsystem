/**
 * SAMPLE reference data for Academy, Pods and Mentorship.
 *
 * In production these come from their systems of record:
 *  - Academy programmes  → Expervia Academy catalogue API (ACADEMY-002)
 *  - Pods & activities   → existing ETEN Pods module (POD-002)
 *  - Mentors             → existing ETEN Mentorship module (MENTOR-001)
 * None of the entries below claim to be live Academy courses or real people.
 */
import type { AcademyProgramme, Mentor, Pod, PodActivity } from '../domain/types';

const ACADEMY_BASE = 'https://academy.expervia.example/programmes/';

const p = (id: string, title: string, domainId: string, skillIds: string[], level: AcademyProgramme['level'], format: string, duration: string, status: AcademyProgramme['status'] = 'published'): AcademyProgramme =>
  ({ id, title, domainId, skillIds, level, format, duration, status, deepLink: ACADEMY_BASE + id });

export const PROGRAMMES: AcademyProgramme[] = [
  p('ACA-CLD-101', 'Cloud Foundations', 'cloud', ['cloud-fundamentals'], 'Foundation', 'Self-paced + live labs', '4 weeks'),
  p('ACA-CLD-210', 'Cloud Networking in Practice', 'cloud', ['cloud-networking'], 'Intermediate', 'Cohort, live labs', '5 weeks'),
  p('ACA-CLD-220', 'Identity & Access on Azure and AWS', 'cloud', ['cloud-iam', 'cloud-security'], 'Intermediate', 'Cohort', '4 weeks'),
  p('ACA-CLD-230', 'Terraform for Cloud Engineers', 'cloud', ['iac'], 'Intermediate', 'Self-paced + project', '6 weeks'),
  p('ACA-CLD-310', 'Cloud Architecture Studio', 'cloud', ['cloud-arch', 'finops'], 'Advanced', 'Cohort, case studies', '8 weeks'),
  p('ACA-CLD-240', 'Containers on Managed Cloud', 'cloud', ['cloud-compute', 'containers'], 'Intermediate', 'Self-paced', '3 weeks'),
  p('ACA-CLD-400', 'Multi-cloud Strategy (coming 2027)', 'cloud', ['cloud-arch'], 'Advanced', 'Cohort', '6 weeks', 'unpublished'),
  p('ACA-SEC-101', 'Cybersecurity Foundations', 'cyber', ['sec-fundamentals'], 'Foundation', 'Self-paced', '4 weeks'),
  p('ACA-SEC-210', 'SOC Operations & SIEM', 'cyber', ['siem', 'incident-response'], 'Intermediate', 'Cohort, labs', '6 weeks'),
  p('ACA-SEC-230', 'Cloud Security Engineering', 'cyber', ['cloud-security', 'cloud-iam'], 'Advanced', 'Cohort', '6 weeks'),
  p('ACA-DOP-110', 'Linux & Scripting Bootcamp', 'devops', ['linux', 'scripting'], 'Foundation', 'Cohort', '4 weeks'),
  p('ACA-DOP-210', 'CI/CD Pipelines with GitHub Actions', 'devops', ['cicd', 'git'], 'Intermediate', 'Self-paced + project', '4 weeks'),
  p('ACA-DOP-220', 'Kubernetes for Practitioners', 'devops', ['containers'], 'Intermediate', 'Cohort, labs', '6 weeks'),
  p('ACA-DOP-310', 'Observability & SRE', 'devops', ['observability', 'sre'], 'Advanced', 'Cohort', '5 weeks'),
  p('ACA-SWE-110', 'Programming with TypeScript', 'swe', ['programming', 'web-frontend'], 'Foundation', 'Self-paced', '6 weeks'),
  p('ACA-SWE-220', 'Backend APIs with Node.js', 'swe', ['backend-apis', 'testing'], 'Intermediate', 'Cohort', '6 weeks'),
  p('ACA-DAT-110', 'SQL for Analysts', 'data', ['sql'], 'Foundation', 'Self-paced', '3 weeks'),
  p('ACA-DAT-220', 'Data Engineering Pipelines', 'data', ['etl', 'data-modelling', 'python-data'], 'Intermediate', 'Cohort', '8 weeks'),
  p('ACA-DAT-120', 'Power BI Essentials', 'data', ['bi'], 'Foundation', 'Self-paced', '3 weeks'),
  p('ACA-AI-110', 'Building with Claude', 'ai', ['llm-apps', 'ai-eval'], 'Foundation', 'Cohort, project', '4 weeks'),
  p('ACA-AI-210', 'Machine Learning Engineering', 'ai', ['ml-fundamentals', 'mlops'], 'Intermediate', 'Cohort', '8 weeks'),
  p('ACA-ITS-110', 'Modern Workplace Administration', 'itops', ['endpoint', 'identity-dir'], 'Foundation', 'Self-paced', '4 weeks'),
  p('ACA-LDR-210', 'Technical Leadership Programme', 'lead', ['tech-leadership', 'communication', 'delivery-mgmt'], 'Intermediate', 'Cohort, coaching', '8 weeks'),
];

export const PODS: Pod[] = [
  { id: 'pod-cloud', name: 'Cloud Engineering Pod', domainIds: ['cloud'], skillIds: ['cloud-fundamentals', 'cloud-networking', 'iac', 'cloud-arch'], leader: 'Pod Leader (Cloud)', members: 214, description: 'Weekly build sessions, architecture clinics and community labs across Azure, AWS, GCP and Huawei Cloud.' },
  { id: 'pod-azure', name: 'Microsoft & Infrastructure Pod', domainIds: ['itops', 'cloud'], skillIds: ['identity-dir', 'endpoint', 'windows-server'], leader: 'Pod Leader (Microsoft)', members: 168, description: 'Microsoft 365, Entra ID, Intune and Windows Server practitioners.' },
  { id: 'pod-cyber', name: 'Cybersecurity Pod', domainIds: ['cyber'], skillIds: ['siem', 'incident-response', 'cloud-security'], leader: 'Pod Leader (Security)', members: 192, description: 'Blue-team labs, CTF nights and security career clinics.' },
  { id: 'pod-devops', name: 'DevOps & Platform Pod', domainIds: ['devops'], skillIds: ['cicd', 'containers', 'observability'], leader: 'Pod Leader (DevOps)', members: 156, description: 'Pipelines, Kubernetes and SRE practice with real community projects.' },
  { id: 'pod-swe', name: 'Software Engineering Pod', domainIds: ['swe'], skillIds: ['programming', 'backend-apis', 'web-frontend'], leader: 'Pod Leader (Software)', members: 231, description: 'Code reviews, build-in-public projects and system design sessions.' },
  { id: 'pod-data', name: 'Data & AI Pod', domainIds: ['data', 'ai'], skillIds: ['sql', 'etl', 'ml-fundamentals', 'llm-apps'], leader: 'Pod Leader (Data & AI)', members: 205, description: 'Analytics, data engineering and applied AI study groups.' },
  { id: 'pod-ai', name: 'Women in Tech Builders Circle', domainIds: ['ai', 'swe'], skillIds: ['llm-apps', 'programming'], leader: 'Head of Women in Tech', members: 88, description: 'Project-based learning and peer support for women building in tech.' },
  { id: 'pod-lead', name: 'Tech Leadership Circle', domainIds: ['lead'], skillIds: ['tech-leadership', 'people-mgmt'], leader: 'Pod Leader (Leadership)', members: 61, description: 'Cross-Pod forum for leads, managers and architects.' },
];

export const POD_ACTIVITIES: PodActivity[] = [
  { id: 'act-1', podId: 'pod-cloud', title: 'Landing zone build night: hub-and-spoke networking', kind: 'project', date: '2026-12-18', skillIds: ['cloud-networking', 'iac'] },
  { id: 'act-2', podId: 'pod-cloud', title: 'Architecture clinic: reviewing member designs', kind: 'knowledge_share', date: '2027-01-08', skillIds: ['cloud-arch'] },
  { id: 'act-3', podId: 'pod-cloud', title: 'Terraform modules study group (4 sessions)', kind: 'learning_session', date: '2027-01-14', skillIds: ['iac'] },
  { id: 'act-4', podId: 'pod-devops', title: 'CI/CD pipeline pairing session', kind: 'learning_session', date: '2026-12-20', skillIds: ['cicd'] },
  { id: 'act-5', podId: 'pod-azure', title: 'Entra ID conditional access workshop', kind: 'event', date: '2027-01-10', skillIds: ['identity-dir', 'cloud-iam'] },
  { id: 'act-6', podId: 'pod-cyber', title: 'Blue-team lab: detecting credential attacks', kind: 'project', date: '2027-01-12', skillIds: ['siem', 'incident-response'] },
  { id: 'act-7', podId: 'pod-data', title: 'ELT pipeline community project', kind: 'project', date: '2027-01-16', skillIds: ['etl', 'sql'] },
];

export const MENTORS: Mentor[] = [
  { id: 'm-1', name: 'Tunde Bakare', title: 'Principal Cloud Engineer', domainIds: ['cloud', 'devops'], topics: ['Landing zone design', 'Moving from support to engineering', 'Infrastructure as code'], availability: 'limited' },
  { id: 'm-2', name: 'Zainab Bello', title: 'Cloud Security Lead', domainIds: ['cyber', 'cloud'], topics: ['Cloud security posture', 'Identity design'], availability: 'open' },
  { id: 'm-3', name: 'Kwame Mensah', title: 'Staff Platform Engineer', domainIds: ['devops'], topics: ['Kubernetes in production', 'Platform as a product'], availability: 'open' },
  { id: 'm-4', name: 'Ngozi Eze', title: 'Head of Data', domainIds: ['data', 'ai'], topics: ['Data strategy', 'Pipelines at scale'], availability: 'full' },
  { id: 'm-5', name: 'Amara Nwosu', title: 'Engineering Manager', domainIds: ['lead', 'swe'], topics: ['First-time tech lead', 'Engineering management'], availability: 'limited' },
];

export const programmeById = (id: string) => PROGRAMMES.find((x) => x.id === id);
export const podById = (id: string) => PODS.find((x) => x.id === id);
export const mentorById = (id: string) => MENTORS.find((x) => x.id === id);
