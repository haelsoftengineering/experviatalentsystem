/**
 * ETEN Talent Intelligence — domain model.
 *
 * These types mirror the PRD's logical entities (PRD §9). They are the contract
 * between the UI and the service layer (src/services). When integrating into the
 * existing ETEN codebase, map each type to the existing model where one exists
 * (e.g. `memberId` is the existing ETEN member ID — never a new identity).
 */

/** ETEN four-level proficiency framework (PRD §6.3.2). Not a vendor certification level. */
export type ProficiencyLevel = 0 | 1 | 2 | 3 | 4; // 0 = not yet held

/**
 * Where a skill level came from. The UI must always show this and must never
 * present `self_declared` or `self_assessed` as independently verified.
 */
export type Provenance = 'self_declared' | 'self_assessed' | 'formally_assessed' | 'evidence_validated';

export type Role = 'member' | 'mentor' | 'pod_leader' | 'assessor' | 'admin';

export type ContentStatus = 'draft' | 'in_review' | 'published' | 'archived';

export interface ContentMeta {
  version: string;
  status: ContentStatus;
  owner: string;
  reviewedAt: string; // ISO date
  nextReviewAt: string;
}

export interface CareerDomain {
  id: string;
  name: string;
  short: string;
  description: string;
  icon: string;
  podIds: string[];
  meta: ContentMeta;
}

export interface Skill {
  id: string;
  name: string;
  domainId: string;
  category: string;
  description: string;
  taxonomyVersion: string;
}

export interface RoleCompetency {
  skillId: string;
  requiredLevel: ProficiencyLevel;
  importance: 'core' | 'supporting';
}

export type RoleStage = 'entry' | 'mid' | 'senior' | 'lead';

export interface CareerRole {
  id: string;
  domainId: string;
  title: string;
  stage: RoleStage;
  summary: string;
  responsibilities: string[];
  entryExpectations: string;
  competencies: RoleCompetency[];
  projectIdeas: string[];
  nextRoleIds: string[];
  /** Alternative transitions into other domains (PRD CAREER-009). */
  alternativeRoleIds: string[];
  mentorshipTopics: string[];
  rubricVersion: string;
}

export interface AssessmentRecord {
  id: string;
  skillId: string;
  type: Exclude<Provenance, 'self_declared'>;
  level: ProficiencyLevel;
  status: 'pending_review' | 'approved' | 'changes_requested' | 'completed';
  /** Assessor or assessment source; for self-assessment this is the member. */
  source: string;
  rubricVersion: string;
  frameworkVersion: string;
  submittedAt: string;
  decidedAt?: string;
  feedback?: string;
  evidenceIds: string[];
}

export interface MemberSkill {
  skillId: string;
  declaredLevel: ProficiencyLevel;
  declaredAt: string;
  note?: string;
}

export interface DevelopmentGoal {
  id: string;
  text: string;
  targetRoleId?: string;
  targetDate: string;
  status: 'active' | 'achieved' | 'paused';
}

export type ActionType = 'course' | 'assessment' | 'project' | 'pod' | 'mentorship' | 'event' | 'portfolio';

export interface DevelopmentAction {
  id: string;
  goalId: string;
  title: string;
  type: ActionType;
  resourceRef?: string;
  skillIds: string[];
  dueDate: string;
  status: 'todo' | 'in_progress' | 'done';
  /** Who/what confirmed completion. `member` is only allowed for self-verifiable actions. */
  completionSource?: 'member' | 'academy_event' | 'assessor' | 'mentor' | 'pod_leader';
}

export interface Recommendation {
  id: string;
  type: ActionType;
  title: string;
  resourceRef: string;
  skillIds: string[];
  rationale: string;
  ruleId: string;
  engineVersion: string;
  /** 'rules' for the transparent engine; 'ai_assisted' must be labelled in the UI. */
  origin: 'rules' | 'ai_assisted';
  priority: number;
}

export type RecommendationState = 'new' | 'accepted' | 'saved' | 'dismissed';

export type Visibility = 'private' | 'mentor' | 'public';

export interface PortfolioItem {
  id: string;
  title: string;
  kind: 'project' | 'assignment' | 'experience' | 'publication' | 'credential';
  summary: string;
  role: string;
  contribution: string;
  outcome: string;
  technologies: string[];
  skillIds: string[];
  domainId: string;
  startDate: string;
  endDate?: string;
  links: { label: string; url: string }[];
  visibility: Visibility;
  reviewStatus: 'member_submitted' | 'review_requested' | 'reviewed' | 'changes_requested';
  reviewer?: string;
  reviewedAt?: string;
  reviewFeedback?: string;
}

export interface AcademyProgramme {
  id: string; // Academy catalogue identifier
  title: string;
  domainId: string;
  skillIds: string[];
  level: 'Foundation' | 'Intermediate' | 'Advanced';
  format: string;
  duration: string;
  status: 'published' | 'unpublished';
  deepLink: string;
}

/** Learning status as reported by Academy — the only source of truth for enrolment/completion. */
export interface LearningRecord {
  programmeId: string;
  status: 'link_opened' | 'enrolled' | 'in_progress' | 'completed';
  progressPct?: number; // only when Academy reports it
  lastEventId: string;
  lastEventAt: string;
  syncStatus: 'synced' | 'stale' | 'unavailable';
}

export interface LearningIntegrationEvent {
  sourceEventId: string;
  memberMappingId: string;
  eventType: 'enrolment.created' | 'progress.updated' | 'completion.confirmed';
  programmeRef: string;
  eventTime: string;
  progressPct?: number;
  signatureValid: boolean;
}

export interface Pod {
  id: string;
  name: string;
  domainIds: string[];
  skillIds: string[];
  leader: string;
  members: number;
  description: string;
}

export interface PodActivity {
  id: string;
  podId: string;
  title: string;
  kind: 'learning_session' | 'project' | 'knowledge_share' | 'event';
  date: string;
  skillIds: string[];
  linkedGoalId?: string;
}

export interface Mentor {
  id: string;
  name: string;
  title: string;
  domainIds: string[];
  topics: string[];
  availability: 'open' | 'limited' | 'full';
}

export interface MentorshipRelationship {
  id: string;
  mentorId: string;
  status: 'active' | 'ended';
  startedAt: string;
  /** What the mentee has explicitly chosen to share (PRD MENTOR-002). */
  sharing: { goals: boolean; pathway: boolean; skills: boolean; portfolio: boolean };
  milestones: { id: string; text: string; goalId?: string; due: string; status: 'agreed' | 'done' }[];
  feedback: { id: string; date: string; text: string; addToPortfolio: boolean }[];
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  detail?: string;
}

export interface MemberProfile {
  memberId: string;
  name: string;
  initials: string;
  headline: string;
  location: string;
  memberSince: string;
  identityVerified: boolean;
  careerInterests: string[];
  targetRoleId?: string;
  currentRoleId?: string;
  profileFields: { label: string; done: boolean; required: boolean }[];
}
