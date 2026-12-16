/**
 * Expervia Recruiter logical data model (Recruiter PRD §9).
 *
 * These types are owned by Recruiter. Skills, assessments, portfolio and member
 * identity are NOT redefined here: they come from Talent Intelligence
 * (src/domain/types.ts) and are referenced by member ID and skill ID.
 */
import type { ProficiencyLevel, Provenance } from '../types';

/** Recruiter roles. Held as assignments on top of the single shared identity. */
export type RecruiterRole =
  | 'candidate'
  | 'employer_admin'
  | 'recruiter'
  | 'hiring_manager'
  | 'interviewer'
  | 'consultant'
  | 'recruitment_admin';

export type Workspace = 'employer' | 'candidate' | 'consultant';

export interface Organisation {
  id: string;
  name: string;
  industry: string;
  sizeBand: '1-10' | '11-50' | '51-200' | '201-1000' | '1000+';
  location: string;
  website?: string;
  verification: 'unverified' | 'pending' | 'verified';
  planId: string;
  createdAt: string;
  /** Set when the organisation registered through Recruiter (not sample data). */
  adminName?: string;
  adminEmail?: string;
  adminTitle?: string;
}

export interface OrganisationMember {
  organisationId: string;
  userId: string;
  name: string;
  role: Extract<RecruiterRole, 'employer_admin' | 'recruiter' | 'hiring_manager' | 'interviewer'>;
  status: 'active' | 'invited';
}

/** Configurable plans. Prices are illustrative test hypotheses, never hard-coded in views. */
export interface Plan {
  id: string;
  name: string;
  monthlyPriceNgn: number | null; // null = quoted
  priceNote: string;
  activeVacancies: number | null; // null = custom
  seats: number | null;
  discovery: 'none' | 'limited' | 'full';
  approved: false; // pilot hypothesis until management approves pricing
}

export type WorkArrangement = 'onsite' | 'hybrid' | 'remote';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'internship';
export type VacancyStatus = 'draft' | 'published' | 'paused' | 'closed' | 'archived';

export interface VacancyCompetency {
  skillId: string; // Talent Intelligence skill ID
  targetLevel: ProficiencyLevel;
  required: boolean; // required vs preferred (PRD 6.2)
}

export interface Vacancy {
  id: string;
  organisationId: string;
  title: string;
  /** Optional Talent Intelligence role template the vacancy was built from. */
  roleTemplateId?: string;
  domainId: string;
  summary: string;
  responsibilities: string[];
  location: string;
  arrangement: WorkArrangement;
  employmentType: EmploymentType;
  salary?: { min: number; max: number; currency: 'NGN' | 'USD'; period: 'month' | 'year' };
  experience: string;
  competencies: VacancyCompetency[];
  status: VacancyStatus;
  closesAt?: string;
  createdAt: string;
  publishedAt?: string;
  managed: boolean; // delivered with Expervia Recruitment Services
}

/** ATS stages (Master prompt §11). */
export type Stage =
  | 'new' | 'initial_review' | 'screening' | 'shortlisted' | 'assessment' | 'interview'
  | 'final_review' | 'offer' | 'hired' | 'rejected' | 'withdrawn';

export type ApplicationSource = 'public_job_page' | 'eten_invitation' | 'recruiter_added' | 'managed_sourcing';

export interface Application {
  id: string;
  vacancyId: string;
  organisationId: string;
  candidateId: string;
  source: ApplicationSource;
  stage: Stage;
  submittedAt: string;
  withdrawnAt?: string;
  notes: { at: string; by: string; text: string }[];
}

export interface StageEvent {
  id: string;
  applicationId: string;
  from: Stage | null;
  to: Stage;
  actor: string;
  reason?: string;
  at: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  at: string;
  format: 'video' | 'onsite' | 'phone';
  panel: string[];
  status: 'scheduled' | 'completed' | 'cancelled';
  durationMins?: number;
  /** Video link or on-site address. */
  where?: string;
  cancelReason?: string;
  scorecards?: Scorecard[];
}

/** Interview feedback per panel member. Internal to the employer; candidates never see it. */
export type ScoreRating = 1 | 2 | 3 | 4; // 1 not shown, 2 partly shown, 3 meets, 4 exceeds
export type Recommendation = 'strong_yes' | 'yes' | 'no' | 'strong_no';
export interface Scorecard {
  interviewer: string;
  ratings: { skillId: string; rating: ScoreRating }[];
  recommendation: Recommendation;
  notes: string;
  submittedAt: string;
}

/** A recorded offer. A candidate becomes Hired only once they accept it. */
export interface Offer {
  id: string;
  applicationId: string;
  organisationId: string;
  salary?: { amount: number; currency: 'NGN' | 'USD'; period: 'month' | 'year' };
  startDate: string;
  expiresAt: string;
  status: 'extended' | 'accepted' | 'declined';
  extendedAt: string;
  respondedAt?: string;
}

/** Every hiring decision is a person's decision with a job-related reason (PRD 6.3, 6.11). */
export interface HiringDecision {
  id: string;
  applicationId: string;
  organisationId: string;
  decision: 'advance' | 'offer' | 'hire' | 'reject' | 'offer_declined';
  rationale: string;
  decidedBy: string;
  at: string;
}

/** Candidate-controlled discovery consent (Recruiter PRD 6.4, §11). Default: none. */
export type DisclosureScope = 'card' | 'profile';
export interface DiscoveryConsent {
  candidateId: string;
  status: 'opted_in' | 'paused' | 'withdrawn';
  scope: DisclosureScope;
  openTo: { roles: string[]; arrangements: WorkArrangement[]; locations: string[] };
  availability: 'immediately' | '1_month' | '3_months' | 'not_looking';
  /** Separate opt-in: share the member's connected GitHub summary with employers. Off unless switched on. */
  shareGithub?: boolean;
  consentVersion: string;
  grantedAt: string;
  updatedAt: string;
}

export interface CandidateInvitation {
  id: string;
  candidateId: string;
  organisationId: string;
  vacancyId: string;
  message: string;
  status: 'sent' | 'accepted' | 'declined' | 'expired';
  sentAt: string;
  expiresAt: string;
  respondedAt?: string;
}

/** Every time candidate information leaves the candidate's control (PRD 7.2 step 6). */
export interface DisclosureEvent {
  id: string;
  candidateId: string;
  organisationId: string;
  scope: DisclosureScope;
  basis: 'discovery_consent' | 'invitation_accepted' | 'application';
  at: string;
}

/**
 * Candidate as Recruiter sees them. Identity and skills are READ from Talent
 * Intelligence by member ID; Recruiter stores only references and preferences.
 */
export interface CandidateRef {
  candidateId: string; // = ETEN member ID when the candidate is an ETEN member
  etenMember: boolean;
  name: string;
  initials: string;
  headline: string;
  location: string;
  yearsExperience: number;
  domainIds: string[];
}

/** Public GitHub summary a member connected in ETEN. Always "not reviewed": never a verified level. */
export interface GithubSummary {
  login: string;
  profileUrl: string;
  languages: { name: string; share: number }[];
  topRepos: { name: string; description: string | null; language: string | null; url: string; pushedAt: string }[];
  status: 'not_reviewed';
}

/** Talent Intelligence skill standing, as provided through the shared gateway. */
export interface SkillEvidence {
  skillId: string;
  level: ProficiencyLevel;
  provenance: Provenance | null;
  source?: string;
}

export type EngagementStatus = 'requested' | 'scoping' | 'sourcing' | 'screening' | 'shortlist_shared' | 'interviewing' | 'offer' | 'placed' | 'closed';

export interface RecruitmentEngagement {
  id: string;
  organisationId: string;
  title: string;
  hires: number;
  consultantId?: string;
  consultantName?: string;
  status: EngagementStatus;
  commercialModel: 'project_fee' | 'retainer' | 'placement_fee' | 'to_be_quoted';
  vacancyIds: string[];
  requestedAt: string;
  targetDate: string;
  placementsConfirmed: number;
  milestones: { label: string; done: boolean }[];
}

export interface ServiceRequest {
  id: string;
  organisationName: string;
  contactName: string;
  roles: string;
  hires: number;
  timeline: string;
  location: string;
  scope: 'full' | 'sourcing_only' | 'screening_and_assessment';
  receivedAt: string;
  status: 'new' | 'contacted' | 'converted';
}

export interface Shortlist {
  id: string;
  engagementId: string;
  candidateIds: string[];
  sharedFields: DisclosureScope;
  sharedAt?: string;
  expiresAt?: string;
}

export interface RecruiterAuditEvent {
  id: string;
  at: string;
  actor: string;
  organisationId?: string;
  action: string;
  entity: string;
  detail?: string;
}
