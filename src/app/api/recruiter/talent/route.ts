import { NextResponse } from 'next/server';
import { getRecruiterPrincipal } from '@/server/recruiterSession';
import { canRecruit, inOrgScope } from '@/domain/recruiter/permissions';
import { toDiscoveryCard } from '@/domain/recruiter/consent';
import { explainMatch } from '@/domain/recruiter/matching';
import { CANDIDATES, CANDIDATE_SKILLS, CONSENTS, VACANCIES } from '@/data/recruiter/sample';

/**
 * GET /api/recruiter/talent?vacancyId=… — consent-scoped talent discovery for an employer vacancy.
 * 401 without the shared session, 403 without search_talent or outside the vacancy's organisation.
 * Returns discovery cards ONLY for candidates with an active opt-in, plus an explainable match.
 * INTEGRATION: use DiscoveryService.search + TalentProfileGateway, and write rc_disclosure_event / rc_audit_event.
 */
export async function GET(req: Request) {
  const p = await getRecruiterPrincipal(req);
  if (!p) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  if (!canRecruit(p.role, 'search_talent')) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const vacancyId = new URL(req.url).searchParams.get('vacancyId') ?? '';
  if (!/^[a-z0-9-]{1,64}$/.test(vacancyId)) return NextResponse.json({ error: 'invalid vacancyId' }, { status: 400 });
  const v = VACANCIES.find((x) => x.id === vacancyId);
  if (!v || !inOrgScope(p, v.organisationId)) return NextResponse.json({ error: 'not found' }, { status: 404 }); // no existence leak across tenants
  const items = CANDIDATES
    .map((c) => toDiscoveryCard(c, CONSENTS.find((x) => x.candidateId === c.candidateId), CANDIDATE_SKILLS[c.candidateId] ?? []))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map((card) => ({ card, match: explainMatch(v, card.skills) }));
  return NextResponse.json({ vacancyId, items, sample: true, note: 'Order for review only. Not a ranking or a decision.' });
}
