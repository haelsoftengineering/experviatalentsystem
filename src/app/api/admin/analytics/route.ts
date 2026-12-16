import { NextResponse } from 'next/server';
import { getSessionUser } from '@/server/auth';
import { can } from '@/domain/permissions';
import { MARKETS, summarise, type MarketCode } from '@/domain/platformAnalytics';
import { MARKET_SHARE, PLATFORM_FRESHNESS, PLATFORM_MONTHS, PRODUCT_LAUNCH } from '@/data/platformAnalytics';

/**
 * GET /api/admin/analytics?months=3|6|12&market=all|ng|gh|ke|za|gb|other
 * Platform analytics across ETEN Talent and Expervia Recruiter: sign-ups, verifications and hires.
 * 401 without a session, 403 without view_aggregate_analytics. Aggregates only; country cells under 10 are null.
 * INTEGRATION: read PLATFORM_MONTHS from the nightly aggregate table instead of the sample file.
 * Demo: on a non-production build, ?as=admin acts as an ETEN Administrator.
 */
export async function GET(req: Request) {
  const user = await getSessionUser(req); // fails closed in production until wired to ETEN auth
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const url = new URL(req.url);
  const role = url.searchParams.get('as') === 'admin' && process.env.NODE_ENV !== 'production' ? 'admin' : user.role;
  if (!can(role, 'view_aggregate_analytics')) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const months = Number(url.searchParams.get('months') ?? '6');
  if (![3, 6, 12].includes(months)) return NextResponse.json({ error: 'months must be 3, 6 or 12' }, { status: 400 });
  const market = (url.searchParams.get('market') ?? 'all') as MarketCode | 'all';
  if (market !== 'all' && !MARKETS.includes(market)) return NextResponse.json({ error: 'unknown market' }, { status: 400 });
  return NextResponse.json({ ...summarise(PLATFORM_MONTHS, { months, market, shares: MARKET_SHARE, launched: PRODUCT_LAUNCH }), freshness: PLATFORM_FRESHNESS, sample: true });
}
