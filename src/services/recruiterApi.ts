/**
 * Expervia Recruiter service contracts (Recruiter PRD §10). Implemented in the SAME app against the
 * SAME database as Talent Intelligence; there is no separate Recruiter backend.
 * Every method that touches organisation data takes the caller's Principal and must apply inOrgScope().
 */
import type { Principal } from '@/domain/recruiter/permissions';
import type {
  Application, CandidateInvitation, CandidateRef, DiscoveryConsent, Organisation, RecruitmentEngagement, ServiceRequest,
  SkillEvidence, Stage, Vacancy,
} from '@/domain/recruiter/types';

export interface VacancyService {
  listPublic(today: string): Promise<Vacancy[]>;
  listForOrg(p: Principal, organisationId: string): Promise<Vacancy[]>;
  save(p: Principal, v: Vacancy): Promise<Vacancy>; // requires create_vacancy; publishing requires publish_vacancy
}

export interface ApplicationService {
  submit(candidateId: string, vacancyId: string, idempotencyKey: string): Promise<Application>;
  listForOrg(p: Principal, organisationId: string, vacancyId?: string): Promise<Application[]>;
  moveStage(p: Principal, applicationId: string, to: Stage, reason?: string): Promise<Application>; // checkTransition + rc_stage_event
  withdraw(candidateId: string, applicationId: string): Promise<void>;
}

/**
 * Read-only bridge to Talent Intelligence. Returns skills resolved through skillStanding(), so the
 * provenance rules live in one place. Recruiter never writes to ti_* tables.
 */
export interface TalentProfileGateway {
  getCandidate(candidateId: string): Promise<CandidateRef | undefined>;
  getSkillEvidence(candidateId: string): Promise<SkillEvidence[]>;
}

export interface DiscoveryService {
  getConsent(candidateId: string): Promise<DiscoveryConsent | undefined>;
  setConsent(candidateId: string, c: Omit<DiscoveryConsent, 'candidateId' | 'grantedAt' | 'updatedAt'>): Promise<void>; // + rc_consent_history
  /** Consenting candidates only (toDiscoveryCard). Requires search_talent and org scope. */
  search(p: Principal, organisationId: string, query: { vacancyId?: string; text?: string }): Promise<{ candidateId: string }[]>;
  invite(p: Principal, inv: Omit<CandidateInvitation, 'id' | 'status' | 'sentAt'>): Promise<CandidateInvitation>;
  respond(candidateId: string, invitationId: string, accept: boolean): Promise<void>; // accept → rc_disclosure_event + application
}

export interface EngagementService {
  listAssigned(p: Principal): Promise<RecruitmentEngagement[]>;
  receiveRequest(r: Omit<ServiceRequest, 'id' | 'receivedAt' | 'status'>): Promise<ServiceRequest>;
}

export interface OrganisationService {
  listForUser(userId: string): Promise<Organisation[]>;
}

export interface RecruiterServices {
  vacancies: VacancyService;
  applications: ApplicationService;
  talent: TalentProfileGateway;
  discovery: DiscoveryService;
  engagements: EngagementService;
  organisations: OrganisationService;
}
