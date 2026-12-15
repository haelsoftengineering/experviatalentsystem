/**
 * Role-based access rules (PRD §4).
 *
 * IMPORTANT: in production these checks MUST run server-side. This module is the
 * shared policy definition; the UI uses it only to hide controls. Port the same
 * rules into the existing ETEN API middleware.
 */
import type { Role } from './types';

export type Action =
  | 'view_own_development'
  | 'edit_own_skills'
  | 'record_assessment_outcome'
  | 'view_review_queue'
  | 'view_aggregate_analytics'
  | 'manage_career_content'
  | 'view_audit_log'
  | 'view_shared_mentee_profile'
  | 'add_mentor_feedback'
  | 'publish_pod_activity'
  | 'view_pod_aggregates'
  | 'view_member_assessment_detail'
  | 'export_reports';

const MATRIX: Record<Role, Action[]> = {
  member: ['view_own_development', 'edit_own_skills'],
  mentor: ['view_own_development', 'edit_own_skills', 'view_shared_mentee_profile', 'add_mentor_feedback'],
  pod_leader: ['view_own_development', 'edit_own_skills', 'publish_pod_activity', 'view_pod_aggregates'],
  assessor: ['view_own_development', 'edit_own_skills', 'view_review_queue', 'record_assessment_outcome', 'view_member_assessment_detail'],
  admin: ['view_own_development', 'edit_own_skills', 'view_aggregate_analytics', 'manage_career_content', 'view_audit_log', 'view_review_queue', 'export_reports'],
};

export interface AccessContext {
  /** For assessors: is this review assigned to them? */
  assigned?: boolean;
  /** For mentors: has the mentee shared this section with them? */
  sharedWithMentor?: boolean;
}

export function can(role: Role, action: Action, ctx: AccessContext = {}): boolean {
  if (!MATRIX[role].includes(action)) return false;
  if (action === 'record_assessment_outcome' || action === 'view_member_assessment_detail') return ctx.assigned === true;
  if (action === 'view_shared_mentee_profile') return ctx.sharedWithMentor === true;
  return true;
}

/** Minimum cohort size before an aggregate is shown (PRD §12, re-identification risk). */
export const MIN_COHORT = 10;
export const suppress = (n: number) => (n < MIN_COHORT ? null : n);

export const ROLE_LABEL: Record<Role, string> = {
  member: 'Member', mentor: 'Mentor', pod_leader: 'Pod Leader', assessor: 'Skills Assessor', admin: 'ETEN Administrator',
};
