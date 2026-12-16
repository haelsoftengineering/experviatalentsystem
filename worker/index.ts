/**
 * Cloudflare Worker for the public preview.
 *
 * Serves the static preview (preview-dist/) and the badge routes, which need a server:
 *   /verify/<id>     public verification page for a shared skill badge (what LinkedIn links to)
 *   /api/badges/...  share and stop sharing badges
 *
 * PREVIEW ONLY: there is no sign-in here. With BADGES_DEMO_MODE = "1" every visitor manages the fictional sample
 * member's badges, and badges can only be issued for that member's approved assessments. Without it the member API
 * fails closed (401) while verification pages keep working.
 * Storage: the BADGES KV namespace (created automatically by `wrangler deploy`, see docs/badges/SKILL_BADGES.md).
 */
import { badgeService, type KeyValueStore } from '@/server/badges/service';
import { DEMO_MEMBER_ID, sampleRecords } from '@/server/badges/sampleRecords';
import { handleBadgeRequest, isBadgePath } from '@/server/badges/http';

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  BADGES?: KeyValueStore;
  BADGES_DEMO_MODE?: string;
  LINKEDIN_ORGANIZATION_ID?: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (isBadgePath(url.pathname)) {
      return handleBadgeRequest(req, {
        service: env.BADGES ? badgeService({ kv: env.BADGES, records: sampleRecords }) : null,
        memberId: env.BADGES_DEMO_MODE === '1' ? DEMO_MEMBER_ID : null,
        linkedInOrganizationId: env.LINKEDIN_ORGANIZATION_ID || undefined,
      });
    }
    return env.ASSETS.fetch(req);
  },
};
