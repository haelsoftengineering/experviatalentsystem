import { NextResponse } from 'next/server';
import { services } from '@/server/services';
import { getSessionUser } from '@/server/auth';
import { computeGap } from '@/domain/gap';
import { recommend } from '@/domain/recommendations';
import { skillById } from '@/data/taxonomy';

/** GET /api/members/me/recommendations — rules-based, explainable (REC-001..004). */
export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const profile = await services.development.getProfile(user.memberId);
  const role = profile.targetRoleId ? await services.content.getRole(profile.targetRoleId) : undefined;
  if (!role) return NextResponse.json({ recommendations: [], reason: 'no target role' });
  const [skills, assessments, programmes, learning, pods, memberPodIds, mentors, mentorship, portfolio] = await Promise.all([
    services.development.listSkills(user.memberId), services.development.listAssessments(user.memberId), services.academy.listProgrammes(),
    services.academy.listLearning(user.memberId), services.community.listPods(), services.community.listMemberPodIds(user.memberId),
    services.community.listMentors(), services.community.getMentorship(user.memberId), services.development.listPortfolio(user.memberId),
  ]);
  const podActivities = await services.community.listPodActivities(memberPodIds);
  const gap = computeGap(role, skills, assessments);
  const recommendations = recommend({ role, gap, skillName: (id) => skillById(id)?.name ?? id, programmes, learning, pods, memberPodIds, podActivities, mentors, mentorship, portfolio, today: new Date().toISOString().slice(0, 10) });
  return NextResponse.json({ recommendations });
}
