import { NextResponse } from 'next/server';
import { services } from '@/server/services';
import { getSessionUser } from '@/server/auth';

/** GET /api/career/pathways — published domains with their roles (CAREER-001/002). */
export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const domains = await services.content.listDomains({ includeDrafts: user.role === 'admin' });
  const roles = await services.content.listRoles();
  return NextResponse.json({
    domains: domains.map((d) => ({ ...d, roles: roles.filter((r) => r.domainId === d.id).map(({ id, title, stage, summary }) => ({ id, title, stage, summary })) })),
  });
}
