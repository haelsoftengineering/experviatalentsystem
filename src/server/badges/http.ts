/**
 * HTTP handling for badges, independent of the host (the Cloudflare Worker uses it; ETEN can mount it too).
 *
 *   GET    /verify/<id>            public verification page (HTML, with LinkedIn preview tags)
 *   GET    /verify/<id>/badge.svg  the badge image, while it is shared
 *   GET    /api/badges             the signed-in member's badges
 *   POST   /api/badges             { skillId } share the member's current verified result for that skill
 *   DELETE /api/badges/<id>        stop sharing
 */
import { isBadgeId, linkedInAddToProfileUrl, linkedInShareUrl, suggestedPost } from '@/domain/badges';
import { badgeSvg } from '@/lib/badgeArt';
import type { BadgeService, BadgeWithState } from './service';
import { notFoundPage, verificationPage } from './page';

export interface BadgeHttpOptions {
  service: BadgeService | null; // null when no badge store is configured
  /** Member ID from the session, or null when nobody is signed in. */
  memberId: string | null;
  /** Optional numeric LinkedIn company page ID, so LinkedIn links the credential to the Expervia page. */
  linkedInOrganizationId?: string;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' } });

export const isBadgePath = (p: string) => p === '/api/badges' || p.startsWith('/api/badges/') || p.startsWith('/verify/');

export function withLinks(b: BadgeWithState, origin: string, orgId?: string) {
  const verifyUrl = `${origin}/verify/${b.id}`;
  return {
    ...b,
    links: {
      verify: verifyUrl,
      image: `${verifyUrl}/badge.svg`,
      linkedInAddToProfile: linkedInAddToProfileUrl(b, verifyUrl, orgId),
      linkedInShare: linkedInShareUrl(verifyUrl),
      suggestedPost: suggestedPost(b, verifyUrl),
    },
  };
}

export async function handleBadgeRequest(req: Request, o: BadgeHttpOptions): Promise<Response> {
  const url = new URL(req.url);
  const seg = url.pathname.split('/').filter(Boolean);
  const svc = o.service;

  if (seg[0] === 'verify') {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const id = seg[1] ?? '';
    const page = `${url.origin}/verify/${id}`;
    if (!svc) return html(notFoundPage(page), 503);
    const found = isBadgeId(id) ? await svc.verify(id) : null;
    if (seg.length === 3 && seg[2] === 'badge.svg') {
      if (!found?.badge) return new Response('Not found', { status: 404 });
      return new Response(badgeSvg(found.badge), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'Content-Disposition': `inline; filename="eten-badge-${id}.svg"` } });
    }
    if (seg.length !== 2 || !found) return html(notFoundPage(page), 404);
    return html(verificationPage({ ...found, url: page, origin: url.origin }));
  }

  // Member API
  if (!svc) return json({ error: 'Badge sharing is not set up on this site yet.' }, 503);
  if (!o.memberId) return json({ error: 'Sign in to ETEN to manage your badges.' }, 401);
  if (req.method !== 'GET') {
    // Changes come from our own pages only.
    const origin = req.headers.get('Origin');
    if (origin && origin !== url.origin) return json({ error: 'forbidden' }, 403);
  }
  const link = (b: BadgeWithState) => withLinks(b, url.origin, o.linkedInOrganizationId);

  if (seg.length === 2 && req.method === 'GET') return json({ badges: (await svc.listForMember(o.memberId)).map(link) });
  if (seg.length === 2 && req.method === 'POST') {
    const body = (await req.json().catch(() => null)) as { skillId?: unknown } | null;
    if (!body || typeof body.skillId !== 'string') return json({ error: 'skillId is required' }, 400);
    const r = await svc.share(o.memberId, body.skillId);
    return r.ok ? json({ badge: link(r.badge), created: r.created }, r.created ? 201 : 200) : json({ error: r.error }, r.status);
  }
  if (seg.length === 3 && req.method === 'DELETE') {
    const b = await svc.withdraw(o.memberId, seg[2]);
    return b ? json({ badge: link(b) }) : json({ error: 'Badge not found' }, 404);
  }
  return json({ error: 'not found' }, 404);
}
