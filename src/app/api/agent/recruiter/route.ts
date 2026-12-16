import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRecruiterPrincipal } from '@/server/recruiterSession';
import { handleAgentRequest } from '@/agent/core';
import { talentAssistantAgent } from '@/agent/talentAssistant';
import { sampleRecruiterData, skillName } from '@/agent/sampleData';

/**
 * POST /api/agent/recruiter — Recruiter Talent Assistant for employer users.
 * 401 without the shared session, 403 for candidates. Tools are scoped to the principal's organisations.
 * INTEGRATION: replace sampleRecruiterData with rc_* reads and the Talent Intelligence gateway.
 */
export async function POST(req: Request) {
  const p = await getRecruiterPrincipal(req);
  if (!p) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  if (p.role === 'candidate') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const { status, json } = await handleAgentRequest(
    body,
    () => talentAssistantAgent(p, sampleRecruiterData, skillName),
    () => (process.env.ANTHROPIC_API_KEY ? new Anthropic() : null),
  );
  return NextResponse.json(json, { status });
}
