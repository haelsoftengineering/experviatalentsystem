import { NextResponse } from 'next/server';
import { services } from '@/server/services';
import { getSessionUser } from '@/server/auth';
import { computeGap } from '@/domain/gap';

/** GET /api/members/me/gap?roleId=… — gap view for the signed-in member only (CAREER-007). */
export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const url = new URL(req.url);
  const profile = await services.development.getProfile(user.memberId);
  const roleId = url.searchParams.get('roleId') ?? profile.targetRoleId;
  if (!roleId || !/^[a-z0-9-]{1,64}$/.test(roleId)) return NextResponse.json({ error: 'invalid roleId' }, { status: 400 });
  const role = await services.content.getRole(roleId);
  if (!role) return NextResponse.json({ error: 'role not found' }, { status: 404 });
  const [skills, assessments] = await Promise.all([services.development.listSkills(user.memberId), services.development.listAssessments(user.memberId)]);
  return NextResponse.json({ roleId, rubricVersion: role.rubricVersion, ...computeGap(role, skills, assessments) });
}
