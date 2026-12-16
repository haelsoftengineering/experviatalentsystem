import 'server-only';
import type { GithubConfig } from '@/agent/github';

/** GitHub OAuth app credentials (see docs/agents/AGENTS.md). Null when not configured. */
export const githubConfig = (): GithubConfig | null =>
  process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET }
    : null;
