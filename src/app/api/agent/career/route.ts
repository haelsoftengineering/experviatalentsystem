import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getSessionUser } from '@/server/auth';
import { services } from '@/server/services';
import { handleAgentRequest, parseCvAttachment } from '@/agent/core';
import { careerCoachAgent } from '@/agent/careerCoach';
import { verifyEvidence } from '@/agent/github';
import { githubConfig } from '@/server/agentConfig';

/**
 * POST /api/agent/career — ETEN Career Coach. Body: { messages: [{role, content}], cv?, github? }.
 * The member ID comes from the session, never from the body. 401 without a session.
 */
export async function POST(req: Request) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const { status, json } = await handleAgentRequest(
    body,
    async (b) => careerCoachAgent(
      { services, memberId: user.memberId, github: await verifyEvidence(githubConfig(), (b as { github?: unknown })?.github), today: new Date().toISOString().slice(0, 10) },
      parseCvAttachment(b),
    ),
    () => (process.env.ANTHROPIC_API_KEY ? new Anthropic() : null),
  );
  return NextResponse.json(json, { status });
}
