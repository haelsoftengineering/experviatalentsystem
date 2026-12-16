import { handleGithubRoute, readCookie } from '@/agent/github';
import { githubConfig } from '@/server/agentConfig';
import { getSessionUser } from '@/server/auth';

/** GET /api/github/connect and /api/github/callback — member-consented, public-only GitHub connection. */
export async function GET(req: Request) {
  if (!(await getSessionUser(req))) return new Response('Sign in to ETEN first.', { status: 401 });
  return handleGithubRoute(new URL(req.url), githubConfig(), readCookie(req.headers.get('cookie'), 'gh_oauth_state'));
}
