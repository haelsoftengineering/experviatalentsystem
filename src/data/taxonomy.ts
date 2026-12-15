/**
 * Starter career taxonomy (PRD §7.1).
 *
 * SAMPLE CONTENT: role names, competencies and expected levels are a proposed
 * starting point and require subject-matter-expert validation before publication
 * (PRD §6.2, §7.3). No salary, job-demand or certification-equivalence claims
 * are included on purpose.
 */
import type { CareerDomain, CareerRole, ContentMeta, ProficiencyLevel, RoleStage, Skill } from '../domain/types';

const meta = (owner: string, version = '1.0.0', status: ContentMeta['status'] = 'published'): ContentMeta => ({
  version, status, owner, reviewedAt: '2026-11-28', nextReviewAt: '2027-11-28',
});

export const DOMAINS: CareerDomain[] = [
  { id: 'cloud', name: 'Cloud Engineering', short: 'Cloud', icon: 'cloud', podIds: ['pod-cloud', 'pod-azure'], meta: meta('Cloud SME panel'),
    description: 'Design, build and operate workloads on public and hybrid cloud platforms such as Azure, AWS, GCP and Huawei Cloud.' },
  { id: 'cyber', name: 'Cybersecurity', short: 'Security', icon: 'shield', podIds: ['pod-cyber'], meta: meta('Security SME panel'),
    description: 'Protect systems, data and people through monitoring, incident response, secure architecture and governance.' },
  { id: 'devops', name: 'DevOps & Platform Engineering', short: 'DevOps', icon: 'infinity', podIds: ['pod-devops'], meta: meta('Platform SME panel'),
    description: 'Automate delivery, run reliable platforms and give engineering teams paved roads to production.' },
  { id: 'swe', name: 'Software Engineering', short: 'Software', icon: 'code', podIds: ['pod-swe'], meta: meta('Software SME panel'),
    description: 'Build and maintain web, mobile and backend software with quality, testing and sound architecture.' },
  { id: 'data', name: 'Data Engineering & Analytics', short: 'Data', icon: 'database', podIds: ['pod-data'], meta: meta('Data SME panel'),
    description: 'Turn raw data into trustworthy pipelines, models and insight that organisations can act on.' },
  { id: 'ai', name: 'AI Engineering', short: 'AI', icon: 'spark', podIds: ['pod-data', 'pod-ai'], meta: meta('AI SME panel', '0.9.0', 'in_review'),
    description: 'Build, evaluate and responsibly deploy machine learning and generative AI systems.' },
  { id: 'itops', name: 'IT Support & Systems Administration', short: 'IT Ops', icon: 'server', podIds: ['pod-azure'], meta: meta('Infrastructure SME panel'),
    description: 'Keep users productive and systems healthy across endpoints, identity, networks and servers.' },
  { id: 'lead', name: 'Technology Leadership', short: 'Leadership', icon: 'compass', podIds: ['pod-lead'], meta: meta('Leadership SME panel'),
    description: 'Lead engineering teams, shape architecture and connect technology decisions to outcomes.' },
];

type S = [id: string, name: string, category: string, description: string];
const skillRows: Record<string, S[]> = {
  cloud: [
    ['cloud-fundamentals', 'Cloud fundamentals', 'Foundations', 'Service models, shared responsibility, regions and pricing basics.'],
    ['cloud-networking', 'Cloud networking', 'Infrastructure', 'Virtual networks, subnets, routing, DNS, load balancing and private connectivity.'],
    ['cloud-iam', 'Identity & access management', 'Security', 'Roles, policies, least privilege and workload identities.'],
    ['iac', 'Infrastructure as code', 'Automation', 'Terraform, Bicep or CloudFormation to define repeatable environments.'],
    ['cloud-compute', 'Compute & containers', 'Infrastructure', 'VMs, serverless and managed container services.'],
    ['cloud-arch', 'Cloud solution architecture', 'Design', 'Well-architected design for reliability, cost, security and performance.'],
    ['finops', 'Cost management', 'Operations', 'Budgets, tagging, rightsizing and cost reporting.'],
  ],
  cyber: [
    ['sec-fundamentals', 'Security fundamentals', 'Foundations', 'CIA triad, threat landscape, common attack techniques.'],
    ['siem', 'Security monitoring (SIEM)', 'Operations', 'Log collection, detection rules and alert triage.'],
    ['incident-response', 'Incident response', 'Operations', 'Containment, eradication, recovery and post-incident review.'],
    ['vuln-mgmt', 'Vulnerability management', 'Operations', 'Scanning, prioritisation and remediation tracking.'],
    ['cloud-security', 'Cloud security', 'Architecture', 'Securing cloud identities, networks, data and workloads.'],
    ['grc', 'Governance, risk & compliance', 'Governance', 'Policies, risk registers, controls and audit readiness.'],
  ],
  devops: [
    ['linux', 'Linux administration', 'Foundations', 'Shell, processes, permissions, services and troubleshooting.'],
    ['cicd', 'CI/CD pipelines', 'Delivery', 'Build, test and deploy automation with GitHub Actions, GitLab CI or Azure DevOps.'],
    ['containers', 'Docker & Kubernetes', 'Platform', 'Container images, orchestration, Helm and cluster operations.'],
    ['observability', 'Observability', 'Reliability', 'Metrics, logs, traces, SLOs and alerting.'],
    ['scripting', 'Scripting & automation', 'Automation', 'Bash, Python or PowerShell to automate operational work.'],
    ['sre', 'Site reliability practices', 'Reliability', 'Error budgets, incident management and capacity planning.'],
  ],
  swe: [
    ['programming', 'Programming fundamentals', 'Foundations', 'Data structures, control flow and idiomatic code in at least one language.'],
    ['web-frontend', 'Frontend development', 'Build', 'HTML, CSS, JavaScript/TypeScript and a modern UI framework.'],
    ['backend-apis', 'Backend & APIs', 'Build', 'Designing and building services, REST/GraphQL APIs and data access.'],
    ['testing', 'Software testing', 'Quality', 'Unit, integration and end-to-end testing; test design.'],
    ['git', 'Version control & collaboration', 'Practice', 'Git workflows, code review and pull requests.'],
    ['sw-design', 'Software design & architecture', 'Design', 'Patterns, modularity, trade-offs and system design.'],
  ],
  data: [
    ['sql', 'SQL', 'Foundations', 'Querying, joins, window functions and performance basics.'],
    ['data-modelling', 'Data modelling', 'Design', 'Dimensional and relational modelling for analytics.'],
    ['etl', 'Data pipelines (ETL/ELT)', 'Build', 'Batch and streaming ingestion, orchestration and data quality.'],
    ['bi', 'BI & visualisation', 'Insight', 'Dashboards and reporting with Power BI, Looker or similar.'],
    ['python-data', 'Python for data', 'Build', 'pandas, notebooks and scripting for data work.'],
    ['data-governance', 'Data governance', 'Governance', 'Lineage, cataloguing, privacy and access policies.'],
  ],
  ai: [
    ['ml-fundamentals', 'Machine learning fundamentals', 'Foundations', 'Supervised/unsupervised learning, evaluation and overfitting.'],
    ['llm-apps', 'LLM application development', 'Build', 'Prompting, retrieval, tool use and building with model APIs.'],
    ['mlops', 'MLOps', 'Operations', 'Model packaging, deployment, monitoring and retraining.'],
    ['ai-eval', 'AI evaluation & safety', 'Quality', 'Evaluation design, red-teaming and responsible AI controls.'],
    ['deep-learning', 'Deep learning', 'Build', 'Neural network architectures and training.'],
  ],
  itops: [
    ['endpoint', 'Endpoint management', 'Operations', 'Device provisioning, patching and policy with Intune or similar.'],
    ['identity-dir', 'Directory & identity services', 'Identity', 'Active Directory / Entra ID users, groups and access.'],
    ['networking-basics', 'Networking fundamentals', 'Foundations', 'TCP/IP, DHCP, DNS, VPNs and troubleshooting.'],
    ['service-desk', 'Service desk & ITSM', 'Service', 'Ticket handling, SLAs, ITIL practices and user communication.'],
    ['windows-server', 'Server administration', 'Operations', 'Windows/Linux servers, backups and maintenance.'],
  ],
  lead: [
    ['tech-leadership', 'Technical leadership', 'Leadership', 'Setting technical direction and raising team quality.'],
    ['people-mgmt', 'People management', 'Leadership', 'Hiring, coaching, feedback and performance conversations.'],
    ['delivery-mgmt', 'Delivery management', 'Delivery', 'Planning, prioritisation, risk and stakeholder updates.'],
    ['enterprise-arch', 'Enterprise architecture', 'Design', 'Capability maps, standards and long-range technology roadmaps.'],
    ['communication', 'Technical communication', 'Practice', 'Writing, presenting and explaining technical trade-offs.'],
  ],
};

export const SKILLS: Skill[] = Object.entries(skillRows).flatMap(([domainId, rows]) =>
  rows.map(([id, name, category, description]) => ({ id, name, domainId, category, description, taxonomyVersion: '2026.1' })),
);

type R = {
  id: string; title: string; stage: RoleStage; summary: string; resp: string[]; entry: string;
  comp: [skillId: string, level: ProficiencyLevel, importance?: 'core' | 'supporting'][];
  projects: string[]; next?: string[]; alt?: string[]; topics: string[];
};

const roleRows: Record<string, R[]> = {
  cloud: [
    { id: 'cloud-support', title: 'Cloud Support Associate', stage: 'entry', summary: 'Supports cloud users and workloads, resolves common issues and follows runbooks.',
      resp: ['Triage cloud tickets and escalate with clear notes', 'Perform routine provisioning and access changes', 'Monitor resources and respond to alerts'],
      entry: 'IT support or networking background; interest in cloud platforms.',
      comp: [['cloud-fundamentals', 2], ['cloud-networking', 1], ['cloud-iam', 1], ['networking-basics', 2, 'supporting']],
      projects: ['Deploy a static website with HTTPS and custom DNS', 'Write a runbook for resetting access to a storage account'],
      next: ['cloud-engineer'], alt: ['sysadmin'], topics: ['Getting started in cloud', 'Certification planning'] },
    { id: 'cloud-engineer', title: 'Cloud Engineer', stage: 'mid', summary: 'Builds and operates secure, automated cloud environments for applications and data.',
      resp: ['Provision environments with infrastructure as code', 'Design network and identity foundations', 'Automate deployments and operational tasks', 'Optimise cost and reliability'],
      entry: 'Hands-on experience with at least one cloud platform and basic scripting.',
      comp: [['cloud-fundamentals', 3], ['cloud-networking', 3], ['cloud-iam', 3], ['iac', 3], ['cloud-compute', 3], ['cicd', 2, 'supporting'], ['finops', 2, 'supporting']],
      projects: ['Build a three-tier app landing zone in Terraform with private networking', 'Automate a blue/green deployment with a CI/CD pipeline', 'Produce a cost report with tagging and a rightsizing plan'],
      next: ['cloud-architect'], alt: ['devops-engineer', 'cloud-sec-engineer'], topics: ['Landing zone design', 'Moving from support to engineering'] },
    { id: 'cloud-architect', title: 'Cloud Solutions Architect', stage: 'senior', summary: 'Designs cloud solutions that balance security, reliability, performance and cost.',
      resp: ['Lead solution design and architecture reviews', 'Define reference architectures and guardrails', 'Advise stakeholders on trade-offs'],
      entry: 'Several years delivering cloud solutions end to end.',
      comp: [['cloud-arch', 4], ['cloud-networking', 3], ['cloud-iam', 3], ['iac', 3], ['cloud-security', 3, 'supporting'], ['communication', 3, 'supporting']],
      projects: ['Write and defend an architecture decision record for a multi-region service', 'Run a well-architected review for a community project'],
      next: ['enterprise-architect'], alt: ['eng-manager'], topics: ['Architecture reviews', 'Stakeholder communication'] },
    { id: 'cloud-platform-lead', title: 'Head of Cloud Platform', stage: 'lead', summary: 'Owns cloud platform strategy, governance and the team that runs it.',
      resp: ['Set platform roadmap and standards', 'Lead and grow a cloud team', 'Own platform cost and risk'],
      entry: 'Proven architecture and team leadership experience.',
      comp: [['cloud-arch', 4], ['finops', 3], ['tech-leadership', 3], ['people-mgmt', 3]],
      projects: ['Draft a cloud governance policy and adoption roadmap'], next: [], alt: ['enterprise-architect'], topics: ['Platform strategy'] },
  ],
  cyber: [
    { id: 'soc-analyst', title: 'SOC Analyst', stage: 'entry', summary: 'Monitors alerts, investigates suspicious activity and escalates incidents.',
      resp: ['Triage SIEM alerts', 'Document investigations', 'Escalate confirmed incidents'], entry: 'Security fundamentals and networking basics.',
      comp: [['sec-fundamentals', 2], ['siem', 2], ['networking-basics', 2, 'supporting'], ['incident-response', 1]],
      projects: ['Build detection rules for brute-force sign-ins in a lab SIEM', 'Write an incident timeline from sample logs'], next: ['security-analyst'], alt: [], topics: ['Breaking into security'] },
    { id: 'security-analyst', title: 'Security Analyst', stage: 'mid', summary: 'Leads investigations, improves detections and manages vulnerabilities.',
      resp: ['Lead incident investigations', 'Tune detections', 'Run vulnerability management'], entry: 'SOC or IT operations experience.',
      comp: [['siem', 3], ['incident-response', 3], ['vuln-mgmt', 3], ['sec-fundamentals', 3]],
      projects: ['Run a vulnerability scan and remediation plan for a lab network'], next: ['security-architect'], alt: ['cloud-sec-engineer'], topics: ['Threat hunting'] },
    { id: 'cloud-sec-engineer', title: 'Cloud Security Engineer', stage: 'mid', summary: 'Secures cloud identities, networks and workloads with automation.',
      resp: ['Implement cloud security controls', 'Automate policy enforcement', 'Review cloud designs for risk'], entry: 'Cloud engineering or security analyst experience.',
      comp: [['cloud-security', 3], ['cloud-iam', 3], ['iac', 2], ['cloud-networking', 2], ['vuln-mgmt', 2, 'supporting']],
      projects: ['Implement policy-as-code guardrails for a cloud subscription'], next: ['security-architect'], alt: ['cloud-architect'], topics: ['Cloud security posture'] },
    { id: 'security-architect', title: 'Security Architect', stage: 'senior', summary: 'Designs security architecture and governance across the organisation.',
      resp: ['Define security architecture', 'Own risk assessments', 'Guide teams on secure design'], entry: 'Broad security experience across operations and engineering.',
      comp: [['cloud-security', 4], ['grc', 3], ['incident-response', 3], ['communication', 3, 'supporting']],
      projects: ['Produce a threat model and control map for a fintech app'], next: [], alt: ['enterprise-architect'], topics: ['Security leadership'] },
  ],
  devops: [
    { id: 'junior-devops', title: 'Junior DevOps Engineer', stage: 'entry', summary: 'Supports pipelines, environments and automation under guidance.',
      resp: ['Maintain CI/CD pipelines', 'Automate routine tasks', 'Support deployments'], entry: 'Linux and scripting basics.',
      comp: [['linux', 2], ['scripting', 2], ['git', 2], ['cicd', 1]], projects: ['Containerise an app and build it in CI'], next: ['devops-engineer'], alt: [], topics: ['DevOps foundations'] },
    { id: 'devops-engineer', title: 'DevOps Engineer', stage: 'mid', summary: 'Builds delivery pipelines and container platforms that teams rely on.',
      resp: ['Design CI/CD', 'Operate Kubernetes', 'Implement observability'], entry: 'Experience automating builds and deployments.',
      comp: [['cicd', 3], ['containers', 3], ['observability', 2], ['iac', 3], ['linux', 3], ['scripting', 3, 'supporting']],
      projects: ['Deploy a microservice to Kubernetes with Helm and GitOps', 'Add SLO dashboards and alerts to a service'], next: ['sre', 'platform-engineer'], alt: ['cloud-engineer'], topics: ['Kubernetes in production'] },
    { id: 'sre', title: 'Site Reliability Engineer', stage: 'senior', summary: 'Keeps services reliable using SLOs, automation and incident practice.',
      resp: ['Own SLOs', 'Lead incident response', 'Reduce toil'], entry: 'Strong operations and software skills.',
      comp: [['sre', 4], ['observability', 3], ['containers', 3], ['incident-response', 3, 'supporting']], projects: ['Run a game day and publish the post-incident review'], next: [], alt: [], topics: ['Reliability culture'] },
    { id: 'platform-engineer', title: 'Platform Engineer', stage: 'senior', summary: 'Builds internal developer platforms and paved roads.',
      resp: ['Design platform services', 'Build self-service tooling', 'Measure developer experience'], entry: 'DevOps experience with product mindset.',
      comp: [['containers', 4], ['iac', 3], ['cicd', 3], ['sw-design', 3, 'supporting']], projects: ['Build a self-service environment template'], next: [], alt: ['cloud-architect'], topics: ['Platform as a product'] },
  ],
  swe: [
    { id: 'junior-dev', title: 'Junior Software Developer', stage: 'entry', summary: 'Delivers well-scoped features with support from senior engineers.',
      resp: ['Implement features', 'Write tests', 'Participate in code review'], entry: 'Programming fundamentals and a portfolio of small projects.',
      comp: [['programming', 2], ['git', 2], ['testing', 1], ['web-frontend', 1, 'supporting']], projects: ['Build and deploy a CRUD app with tests'], next: ['software-engineer'], alt: ['junior-devops'], topics: ['First engineering role'] },
    { id: 'software-engineer', title: 'Software Engineer', stage: 'mid', summary: 'Owns features end to end across frontend, backend and testing.',
      resp: ['Design and build features', 'Improve quality', 'Mentor juniors'], entry: 'Shipping production code in a team.',
      comp: [['programming', 3], ['backend-apis', 3], ['web-frontend', 2], ['testing', 3], ['git', 3], ['sw-design', 2]], projects: ['Build an API with auth, tests and CI'], next: ['senior-engineer'], alt: ['devops-engineer', 'data-engineer'], topics: ['Code quality'] },
    { id: 'senior-engineer', title: 'Senior Software Engineer', stage: 'senior', summary: 'Leads technical design and raises engineering standards.',
      resp: ['Lead design', 'Own reliability of services', 'Mentor team'], entry: 'Several years of delivery and design ownership.',
      comp: [['sw-design', 4], ['backend-apis', 3], ['testing', 3], ['communication', 3, 'supporting']], projects: ['Write a design doc and lead its implementation'], next: ['tech-lead'], alt: ['platform-engineer'], topics: ['System design'] },
    { id: 'software-architect', title: 'Software Architect', stage: 'lead', summary: 'Shapes architecture across systems and teams.',
      resp: ['Define architecture', 'Govern standards', 'Guide trade-offs'], entry: 'Senior engineering and cross-team design.',
      comp: [['sw-design', 4], ['enterprise-arch', 3], ['communication', 3]], projects: ['Publish a reference architecture'], next: [], alt: ['enterprise-architect'], topics: ['Architecture'] },
  ],
  data: [
    { id: 'data-analyst', title: 'Data Analyst', stage: 'entry', summary: 'Answers business questions with SQL, dashboards and clear communication.',
      resp: ['Query and clean data', 'Build dashboards', 'Present insights'], entry: 'Comfort with spreadsheets and basic statistics.',
      comp: [['sql', 2], ['bi', 2], ['python-data', 1], ['communication', 2, 'supporting']], projects: ['Build a dashboard from a public dataset'], next: ['analytics-engineer', 'data-engineer'], alt: [], topics: ['Analytics careers'] },
    { id: 'analytics-engineer', title: 'Analytics Engineer', stage: 'mid', summary: 'Models data and builds tested transformations for analysts.',
      resp: ['Model data', 'Build tested transformations', 'Document datasets'], entry: 'Strong SQL and analytics experience.',
      comp: [['sql', 3], ['data-modelling', 3], ['etl', 2], ['testing', 2, 'supporting']], projects: ['Build a dbt project with tests and docs'], next: [], alt: ['data-engineer'], topics: ['Modern data stack'] },
    { id: 'data-engineer', title: 'Data Engineer', stage: 'mid', summary: 'Builds reliable pipelines and data platforms.',
      resp: ['Build pipelines', 'Own data quality', 'Operate data platform'], entry: 'Programming and SQL experience.',
      comp: [['etl', 3], ['sql', 3], ['python-data', 3], ['data-modelling', 2], ['cloud-fundamentals', 2, 'supporting']], projects: ['Build an orchestrated ELT pipeline with quality checks'], next: ['data-architect'], alt: ['ml-engineer'], topics: ['Pipelines at scale'] },
    { id: 'data-architect', title: 'Data Architect', stage: 'senior', summary: 'Designs data platforms, governance and long-term data strategy.',
      resp: ['Design data platform', 'Define governance', 'Advise leadership'], entry: 'Senior data engineering experience.',
      comp: [['data-modelling', 4], ['data-governance', 3], ['etl', 3], ['cloud-arch', 2, 'supporting']], projects: ['Design a lakehouse reference architecture'], next: [], alt: ['enterprise-architect'], topics: ['Data strategy'] },
  ],
  ai: [
    { id: 'ai-developer', title: 'AI Developer', stage: 'entry', summary: 'Builds applications that use AI model APIs responsibly.',
      resp: ['Integrate model APIs', 'Write prompts and evaluations', 'Ship AI features'], entry: 'Programming fundamentals.',
      comp: [['programming', 2], ['llm-apps', 2], ['ai-eval', 1], ['ml-fundamentals', 1]], projects: ['Build a retrieval-based assistant over your own documents with an evaluation set'], next: ['ml-engineer', 'applied-ai-engineer'], alt: [], topics: ['Building with AI'] },
    { id: 'ml-engineer', title: 'ML Engineer', stage: 'mid', summary: 'Trains, deploys and monitors machine learning models in production.',
      resp: ['Train models', 'Deploy and monitor', 'Build ML pipelines'], entry: 'Python and ML fundamentals.',
      comp: [['ml-fundamentals', 3], ['mlops', 3], ['python-data', 3], ['deep-learning', 2]], projects: ['Deploy a model with monitoring and drift alerts'], next: ['ai-architect'], alt: ['data-engineer'], topics: ['MLOps'] },
    { id: 'applied-ai-engineer', title: 'Applied AI Engineer', stage: 'mid', summary: 'Designs AI-powered products with strong evaluation and safety.',
      resp: ['Design AI systems', 'Own evaluation', 'Apply safety controls'], entry: 'Shipping AI features.',
      comp: [['llm-apps', 3], ['ai-eval', 3], ['backend-apis', 2], ['sw-design', 2, 'supporting']], projects: ['Build an agent with tool use and a red-team report'], next: ['ai-architect'], alt: [], topics: ['Responsible AI'] },
    { id: 'ai-architect', title: 'AI Solutions Architect', stage: 'senior', summary: 'Designs AI solutions and governance for organisations.',
      resp: ['Architect AI solutions', 'Define AI governance', 'Advise stakeholders'], entry: 'Senior AI or architecture experience.',
      comp: [['llm-apps', 3], ['ai-eval', 4], ['cloud-arch', 3], ['communication', 3]], projects: ['Write an AI use-case assessment and risk review'], next: [], alt: ['enterprise-architect'], topics: ['AI strategy'] },
  ],
  itops: [
    { id: 'it-support', title: 'IT Support Specialist', stage: 'entry', summary: 'Helps users with devices, accounts and everyday IT issues.',
      resp: ['Resolve tickets', 'Set up devices', 'Manage accounts'], entry: 'Basic computing and communication skills.',
      comp: [['service-desk', 2], ['networking-basics', 1], ['endpoint', 1], ['identity-dir', 1]], projects: ['Document a laptop provisioning checklist'], next: ['sysadmin'], alt: ['cloud-support'], topics: ['Starting in IT'] },
    { id: 'sysadmin', title: 'Systems Administrator', stage: 'mid', summary: 'Runs servers, identity and backups so the organisation stays productive.',
      resp: ['Administer servers', 'Manage identity', 'Own backups and patching'], entry: 'IT support experience.',
      comp: [['windows-server', 3], ['identity-dir', 3], ['networking-basics', 3], ['scripting', 2]], projects: ['Automate user onboarding with PowerShell'], next: ['endpoint-admin'], alt: ['cloud-support', 'junior-devops'], topics: ['Infrastructure operations'] },
    { id: 'endpoint-admin', title: 'Endpoint Administrator', stage: 'mid', summary: 'Manages device fleets, compliance and software deployment.',
      resp: ['Manage device policies', 'Deploy software', 'Report compliance'], entry: 'Systems administration experience.',
      comp: [['endpoint', 3], ['identity-dir', 3], ['sec-fundamentals', 2]], projects: ['Build a compliance policy set for a lab tenant'], next: ['it-manager'], alt: [], topics: ['Modern workplace'] },
    { id: 'it-manager', title: 'IT Operations Manager', stage: 'lead', summary: 'Leads IT operations, service quality and the team.',
      resp: ['Lead IT team', 'Own service levels', 'Plan budgets'], entry: 'Senior operations experience.',
      comp: [['service-desk', 3], ['people-mgmt', 3], ['delivery-mgmt', 3]], projects: ['Design an IT service catalogue'], next: [], alt: ['eng-manager'], topics: ['IT leadership'] },
  ],
  lead: [
    { id: 'tech-lead', title: 'Technical Lead', stage: 'senior', summary: 'Guides a team’s technical direction while still building.',
      resp: ['Set technical direction', 'Unblock team', 'Own quality'], entry: 'Senior engineering experience.',
      comp: [['tech-leadership', 3], ['sw-design', 3], ['communication', 3], ['delivery-mgmt', 2]], projects: ['Lead a cross-Pod project from proposal to demo'], next: ['eng-manager', 'enterprise-architect'], alt: [], topics: ['First-time tech lead'] },
    { id: 'eng-manager', title: 'Engineering Manager', stage: 'lead', summary: 'Grows people and teams and delivers outcomes through them.',
      resp: ['Hire and coach', 'Plan delivery', 'Manage stakeholders'], entry: 'Tech lead or team lead experience.',
      comp: [['people-mgmt', 3], ['delivery-mgmt', 3], ['communication', 3], ['tech-leadership', 2]], projects: ['Run a quarterly planning cycle for a Pod'], next: [], alt: [], topics: ['Engineering management'] },
    { id: 'enterprise-architect', title: 'Enterprise Architect', stage: 'lead', summary: 'Aligns technology architecture with organisational strategy.',
      resp: ['Define target architecture', 'Govern standards', 'Advise executives'], entry: 'Architecture experience across domains.',
      comp: [['enterprise-arch', 4], ['communication', 4], ['cloud-arch', 3, 'supporting']], projects: ['Build a capability map and roadmap'], next: [], alt: [], topics: ['Enterprise architecture'] },
  ],
};

export const ROLES: CareerRole[] = Object.entries(roleRows).flatMap(([domainId, rows]) =>
  rows.map((r) => ({
    id: r.id, domainId, title: r.title, stage: r.stage, summary: r.summary, responsibilities: r.resp, entryExpectations: r.entry,
    competencies: r.comp.map(([skillId, requiredLevel, importance]) => ({ skillId, requiredLevel, importance: importance ?? 'core' })),
    projectIdeas: r.projects, nextRoleIds: r.next ?? [], alternativeRoleIds: r.alt ?? [], mentorshipTopics: r.topics, rubricVersion: 'ETEN-RB-2026.1',
  })),
);

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
export const roleById = (id?: string) => ROLES.find((r) => r.id === id);
export const domainById = (id?: string) => DOMAINS.find((d) => d.id === id);
export const rolesInDomain = (domainId: string) => ROLES.filter((r) => r.domainId === domainId);
