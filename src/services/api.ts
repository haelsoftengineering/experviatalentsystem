/**
 * Service contracts (PRD §10).
 *
 * These interfaces are the integration seam. The preview ships an in-memory
 * implementation backed by sample data (`demoServices`). Engineers implement the
 * same interfaces against ETEN's real database / existing modules and swap the
 * export in src/server/services.ts. Route names follow PRD §10 resource
 * boundaries and should be renamed to match existing ETEN API conventions.
 */
import type {
  AcademyProgramme, AssessmentRecord, CareerDomain, CareerRole, LearningIntegrationEvent, LearningRecord, MemberProfile,
  MemberSkill, Mentor, MentorshipRelationship, Pod, PodActivity, PortfolioItem, Skill,
} from '@/domain/types';

export interface CareerContentService {
  listDomains(opts?: { includeDrafts?: boolean }): Promise<CareerDomain[]>;
  getDomain(id: string): Promise<CareerDomain | undefined>;
  listRoles(domainId?: string): Promise<CareerRole[]>;
  getRole(id: string): Promise<CareerRole | undefined>;
  listSkills(query?: string): Promise<Skill[]>;
}

export interface MemberDevelopmentService {
  getProfile(memberId: string): Promise<MemberProfile>;
  setTargetRole(memberId: string, roleId: string): Promise<void>;
  listSkills(memberId: string): Promise<MemberSkill[]>;
  upsertDeclaredSkill(memberId: string, skill: MemberSkill): Promise<void>;
  removeDeclaredSkill(memberId: string, skillId: string): Promise<void>;
  listAssessments(memberId: string): Promise<AssessmentRecord[]>;
  listPortfolio(memberId: string): Promise<PortfolioItem[]>;
}

export interface AssessmentService {
  /** Assessor-only. Must check assignment server-side before returning evidence. */
  listAssignedReviews(assessorId: string): Promise<AssessmentRecord[]>;
  recordOutcome(assessorId: string, assessmentId: string, outcome: 'approved' | 'changes_requested', level: number, feedback: string): Promise<void>;
}

export interface AcademyGateway {
  /** Approved catalogue metadata only (ACADEMY-002). */
  listProgrammes(): Promise<AcademyProgramme[]>;
  /** Learning status read-model built from Academy events (ACADEMY-004). */
  listLearning(memberId: string): Promise<LearningRecord[]>;
  ingest(event: LearningIntegrationEvent): Promise<'applied' | 'duplicate' | 'stale' | 'unmapped'>;
}

export interface CommunityGateway {
  /** Read from existing ETEN Pods module. */
  listPods(): Promise<Pod[]>;
  listMemberPodIds(memberId: string): Promise<string[]>;
  listPodActivities(podIds: string[]): Promise<PodActivity[]>;
  /** Read from existing ETEN Mentorship module, respecting its permissions. */
  listMentors(): Promise<Mentor[]>;
  getMentorship(memberId: string): Promise<MentorshipRelationship | undefined>;
}

export interface Services {
  content: CareerContentService;
  development: MemberDevelopmentService;
  assessments: AssessmentService;
  academy: AcademyGateway;
  community: CommunityGateway;
}
