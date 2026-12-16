/**
 * Cloudflare Worker for the public preview.
 *
 * Serves the static preview (preview-dist/), the skill badge routes, and the two agent endpoints:
 *   /verify/<id>, /api/badges/...  shareable skill badges (see docs/badges/SKILL_BADGES.md)
 *   POST /api/agent/career     ETEN Career Coach (sample member ETEN-004817)
 *   POST /api/agent/recruiter  Recruiter Talent Assistant (sample employer admin at Lumen)
 *   GET  /api/github/connect | /api/github/callback   GitHub connection (public data only)
 *
 * PREVIEW ONLY: there is no sign-in here, so every visitor acts as the sample member or employer
 * on sample data. The agents only read sample data. Requests are rate limited per IP.
 * Secrets: ANTHROPIC_API_KEY (required for the agents), GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET (optional).
 */
import Anthropic from '@anthropic-ai/sdk';
import { handleAgentRequest, parseCvAttachment } from '@/agent/core';
import { careerCoachAgent } from '@/agent/careerCoach';
import { talentAssistantAgent } from '@/agent/talentAssistant';
import { handleGithubRoute, readCookie, verifyEvidence, type GithubConfig } from '@/agent/github';
import { DEMO_EMPLOYER, DEMO_MEMBER_ID, DEMO_TODAY, sampleRecruiterData, skillName } from '@/agent/sampleData';
import { demoServices } from '@/server/demoServices';
import { badgeService, type KeyValueStore } from '@/server/badges/service';
import { DEMO_MEMBER_ID as BADGE_DEMO_MEMBER_ID, sampleRecords } from '@/server/badges/sampleRecords';
import { handleBadgeRequest, isBadgePath } from '@/server/badges/http';

interface RateLimiter { limit(o: { key: string }): Promise<{ success: boolean }> }
interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  ANTHROPIC_API_KEY?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  AGENT_LIMITER?: RateLimiter;
  BADGES?: KeyValueStore;
  BADGES_DEMO_MODE?: string;
  LINKEDIN_ORGANIZATION_ID?: string;
}

const MAX_BODY = 8 * 1024 * 1024; // a 5 MB CV is about 6.7 MB as base64
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const gh = (env: Env): GithubConfig | null => (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET ? { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } : null);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (isBadgePath(url.pathname)) {
      return handleBadgeRequest(req, {
        service: env.BADGES ? badgeService({ kv: env.BADGES, records: sampleRecords }) : null,
        memberId: env.BADGES_DEMO_MODE === '1' ? BADGE_DEMO_MEMBER_ID : null,
        linkedInOrganizationId: env.LINKEDIN_ORGANIZATION_ID || undefined,
      });
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);

    const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (env.AGENT_LIMITER && !(await env.AGENT_LIMITER.limit({ key: `${ip}:${url.pathname}` })).success) {
      return json({ error: 'busy' }, 429);
    }

    if (url.pathname.startsWith('/api/github/') && req.method === 'GET') {
      return handleGithubRoute(url, gh(env), readCookie(req.headers.get('Cookie'), 'gh_oauth_state'));
    }

    if (url.pathname === '/api/agent/career' || url.pathname === '/api/agent/recruiter') {
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      // Same-origin only: the preview pages call these endpoints; other sites may not.
      const origin = req.headers.get('Origin');
      if (origin && origin !== url.origin) return json({ error: 'forbidden' }, 403);
      if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BODY) return json({ error: 'request too large' }, 413);
      const body = await req.json().catch(() => null);
      const client = () => (env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }) : null);
      const { status, json: out } = url.pathname === '/api/agent/career'
        ? await handleAgentRequest(body, async (b) => careerCoachAgent(
            { services: demoServices, memberId: DEMO_MEMBER_ID, github: await verifyEvidence(gh(env), (b as { github?: unknown })?.github), today: DEMO_TODAY },
            parseCvAttachment(b),
          ), client)
        : await handleAgentRequest(body, () => talentAssistantAgent(DEMO_EMPLOYER, sampleRecruiterData, skillName), client);
      return json(out, status);
    }
    return json({ error: 'not found' }, 404);
  },
};
