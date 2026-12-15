/**
 * Recruiter principal from the SHARED ETEN session. No second auth system: this calls getSessionUser()
 * and then looks up Recruiter role assignments (rc_organisation_member, rc_staff_role) for that same user.
 */
import 'server-only';
import { getSessionUser } from './auth';
import type { Principal } from '@/domain/recruiter/permissions';

export async function getRecruiterPrincipal(req: Request): Promise<Principal | null> {
  const user = await getSessionUser(req); // fails closed in production until wired to ETEN auth
  if (!user) return null;
  // INTEGRATION: replace with queries on rc_organisation_member / rc_staff_role for user.memberId.
  // Demo: the sample member is a candidate; ?as=employer on a demo build acts as the sample employer admin.
  const as = new URL(req.url).searchParams.get('as');
  if (as === 'employer' && process.env.NODE_ENV !== 'production') return { userId: 'u-chioma', role: 'employer_admin', organisationIds: ['org-lumen'] };
  return { userId: user.memberId, role: 'candidate', organisationIds: [] };
}
