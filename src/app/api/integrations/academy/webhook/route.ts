import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { services } from '@/server/services';
import type { LearningIntegrationEvent } from '@/domain/types';

/**
 * POST /api/integrations/academy/webhook (ACADEMY-004..006)
 * Header `x-academy-signature: sha256=<hex HMAC of raw body>` using ACADEMY_WEBHOOK_SECRET.
 * Confirm the real signing scheme with the Academy team before go-live.
 */
const TYPES = new Set(['enrolment.created', 'progress.updated', 'completion.confirmed']);

export async function POST(req: Request) {
  const secret = process.env.ACADEMY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'integration not configured' }, { status: 503 });
  const raw = await req.text();
  if (raw.length > 64_000) return NextResponse.json({ error: 'payload too large' }, { status: 413 });
  const sig = req.headers.get('x-academy-signature') ?? '';
  const expected = 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'invalid signature' }, { status: 401 });

  let body: Partial<LearningIntegrationEvent>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'invalid json' }, { status: 400 }); }
  if (!body.sourceEventId || !body.memberMappingId || !body.programmeRef || !body.eventTime || !TYPES.has(String(body.eventType)))
    return NextResponse.json({ error: 'invalid event' }, { status: 422 });
  if (body.progressPct !== undefined && (typeof body.progressPct !== 'number' || body.progressPct < 0 || body.progressPct > 100))
    return NextResponse.json({ error: 'invalid progressPct' }, { status: 422 });

  const outcome = await services.academy.ingest({ ...(body as LearningIntegrationEvent), signatureValid: true });
  // 200 for duplicates/stale so Academy does not retry; 202 when queued for reconciliation.
  return NextResponse.json({ outcome }, { status: outcome === 'unmapped' ? 202 : 200 });
}
