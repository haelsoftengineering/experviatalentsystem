/**
 * Recruiter access policy (Recruiter PRD §5). Same pattern as src/domain/permissions.ts.
 * MUST be enforced server-side in /api/recruiter/*. The UI only uses it to hide controls.
 */
import type { RecruiterRole } from './types';

export type RecruiterAction =
  | 'view_own_candidate_profile' | 'manage_own_consent' | 'apply'
  | 'manage_organisation' | 'manage_team' | 'manage_billing'
  | 'create_vacancy' | 'publish_vacancy' | 'view_applications' | 'move_stage' | 'search_talent' | 'invite_candidate'
  | 'view_assigned_applications' | 'submit_scorecard'
  | 'view_assigned_engagements' | 'manage_shortlist'
  | 'view_all_organisations' | 'view_audit_log';

const MATRIX: Record<RecruiterRole, RecruiterAction[]> = {
  candidate: ['view_own_candidate_profile', 'manage_own_consent', 'apply'],
  employer_admin: ['manage_organisation', 'manage_team', 'manage_billing', 'create_vacancy', 'publish_vacancy', 'view_applications', 'move_stage', 'search_talent', 'invite_candidate', 'submit_scorecard'],
  recruiter: ['create_vacancy', 'publish_vacancy', 'view_applications', 'move_stage', 'search_talent', 'invite_candidate', 'submit_scorecard'],
  hiring_manager: ['create_vacancy', 'view_applications', 'move_stage', 'submit_scorecard'],
  interviewer: ['view_assigned_applications', 'submit_scorecard'],
  consultant: ['view_assigned_engagements', 'manage_shortlist', 'view_applications', 'move_stage', 'search_talent', 'invite_candidate', 'submit_scorecard'],
  recruitment_admin: ['view_all_organisations', 'view_audit_log', 'view_assigned_engagements'],
};

export const canRecruit = (role: RecruiterRole, action: RecruiterAction) => MATRIX[role].includes(action);

export interface Principal {
  userId: string;
  role: RecruiterRole;
  /** Organisations this user belongs to (employer roles). */
  organisationIds: string[];
  /** Organisations whose engagements are assigned to this consultant. */
  assignedOrganisationIds?: string[];
}

/**
 * Tenant isolation: may this principal touch data belonging to `organisationId`?
 * Employer roles: only their own organisations. Consultants: only assigned clients.
 * Recruitment admins: read access across organisations (privileged and audited).
 * Candidates: never via employer resources.
 */
export function inOrgScope(p: Principal, organisationId: string): boolean {
  switch (p.role) {
    case 'candidate': return false;
    case 'consultant': return (p.assignedOrganisationIds ?? []).includes(organisationId);
    case 'recruitment_admin': return true;
    default: return p.organisationIds.includes(organisationId);
  }
}

/** Filter any org-owned records down to the principal's scope. Use on every list query. */
export const scoped = <T extends { organisationId: string }>(p: Principal, rows: T[]) => rows.filter((r) => inOrgScope(p, r.organisationId));

export const RECRUITER_ROLE_LABEL: Record<RecruiterRole, string> = {
  candidate: 'Candidate', employer_admin: 'Employer administrator', recruiter: 'Recruiter', hiring_manager: 'Hiring manager',
  interviewer: 'Interviewer', consultant: 'Recruitment consultant', recruitment_admin: 'Expervia recruitment admin',
};
