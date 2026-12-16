/**
 * GitHub connection for the Career Coach (member-consented, read-only, public data only).
 *
 * Flow: /api/github/connect -> GitHub sign-in (no scopes = public profile and public repos only)
 *       -> /api/github/callback -> we read public repos ONCE, build a short evidence summary,
 *       sign it, and discard the access token. Nothing private is requested or stored.
 *
 * The summary is "GitHub evidence, not reviewed". It never changes a skill level and never counts
 * as verified (PRD SKILL-006). An assessor can use it in an evidence review. Recruiter sees it only
 * when the member switches on `shareGithub` in their discovery consent.
 *
 * Runtime-agnostic: uses fetch and Web Crypto, available in Node 20+ and Cloudflare Workers.
 * INTEGRATION: in production, store the summary on the member record (server-side, keyed by the
 * ETEN member ID from the session) instead of handing a signed blob to the browser.
 */

export interface GithubRepoSummary {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  pushedAt: string;
  url: string;
  topics: string[];
}

export interface GithubEvidence {
  login: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  accountCreated: string;
  /** Share of bytes per language across the member's own, non-fork public repos. */
  languages: { name: string; share: number }[];
  topRepos: GithubRepoSummary[];
  fetchedAt: string;
  status: 'not_reviewed';
}

export interface GithubConfig { clientId: string; clientSecret: string }

const UA = 'expervia-eten-career-coach';
const enc = new TextEncoder();

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmacKey(cfg: GithubConfig) {
  return crypto.subtle.importKey('raw', enc.encode(`eten-github-evidence:${cfg.clientSecret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signEvidence(cfg: GithubConfig, ev: GithubEvidence): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify(ev)));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(cfg), enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

/** Returns the evidence only if the signature is ours; anything else is treated as "not connected". */
export async function verifyEvidence(cfg: GithubConfig | null, token: unknown): Promise<GithubEvidence | null> {
  if (!cfg || typeof token !== 'string' || token.length > 20_000) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(cfg), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    return JSON.parse(new TextDecoder().decode(fromB64url(payload))) as GithubEvidence;
  } catch { return null; }
}

export function randomState(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(24)));
}

/** No `scope` parameter: GitHub then grants read access to public information only. */
export function authorizeUrl(cfg: GithubConfig, redirectUri: string, state: string): string {
  const u = new URL('https://github.com/login/oauth/authorize');
  u.searchParams.set('client_id', cfg.clientId);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('state', state);
  u.searchParams.set('allow_signup', 'false');
  return u.toString();
}

async function gh<T>(path: string, token: string): Promise<T> {
  const r = await fetch(`https://api.github.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': UA, 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!r.ok) throw new Error(`GitHub ${path} returned ${r.status}`);
  return r.json() as Promise<T>;
}

export async function exchangeCode(cfg: GithubConfig, code: string, redirectUri: string): Promise<string> {
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: redirectUri }),
  });
  const j = (await r.json()) as { access_token?: string; error?: string };
  if (!j.access_token) throw new Error(`GitHub sign-in failed${j.error ? `: ${j.error}` : ''}`);
  return j.access_token;
}

interface ApiRepo { name: string; description: string | null; language: string | null; stargazers_count: number; pushed_at: string; html_url: string; topics?: string[]; fork: boolean; private: boolean; languages_url: string }

/** Read the member's public, non-fork repos and summarise them. The token is used here and then dropped. */
export async function collectEvidence(token: string, now = new Date()): Promise<GithubEvidence> {
  const user = await gh<{ login: string; html_url: string; public_repos: number; followers: number; created_at: string }>('/user', token);
  const repos = (await gh<ApiRepo[]>('/user/repos?visibility=public&affiliation=owner&sort=pushed&per_page=100', token))
    .filter((r) => !r.fork && !r.private);
  const top = repos.slice(0, 8);
  const bytes: Record<string, number> = {};
  for (const r of top) {
    const langs = await gh<Record<string, number>>(`/repos/${user.login}/${r.name}/languages`, token).catch(() => ({} as Record<string, number>));
    for (const [k, v] of Object.entries(langs)) bytes[k] = (bytes[k] ?? 0) + v;
  }
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  return {
    login: user.login, profileUrl: user.html_url, publicRepos: user.public_repos, followers: user.followers, accountCreated: user.created_at.slice(0, 10),
    languages: Object.entries(bytes).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, share: Math.round((n / total) * 100) })),
    topRepos: top.map((r) => ({
      name: r.name, description: r.description ? r.description.slice(0, 200) : null, language: r.language, stars: r.stargazers_count,
      pushedAt: r.pushed_at.slice(0, 10), url: r.html_url, topics: (r.topics ?? []).slice(0, 6),
    })),
    fetchedAt: now.toISOString().slice(0, 10),
    status: 'not_reviewed',
  };
}

export const GITHUB_STORAGE_KEY = 'eten-github-evidence';

/** Small page returned by the callback: keeps the signed summary in this browser and goes back to the skills page. */
export function callbackPage(signed: string | null, error?: string): string {
  const data = JSON.stringify({ signed, error: error ?? null }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Connecting GitHub…</title></head>
<body style="font-family:system-ui;padding:40px"><p>Connecting GitHub…</p>
<script>(function(){var d=${data};try{if(d.signed){localStorage.setItem(${JSON.stringify(GITHUB_STORAGE_KEY)},d.signed);}else{sessionStorage.setItem('eten-github-error',d.error||'GitHub connection failed');}}catch(e){}location.replace('/app/#career--skills');})();</script>
</body></html>`;
}

/**
 * Shared GitHub route handling for both runtimes. `cookieState` is the value of the
 * `gh_oauth_state` cookie; the caller sets/clears cookies from the returned headers.
 */
export async function handleGithubRoute(
  url: URL,
  cfg: GithubConfig | null,
  cookieState: string | null,
): Promise<Response> {
  const redirectUri = `${url.origin}/api/github/callback`;
  if (!cfg) return new Response(callbackPage(null, 'GitHub connection is not set up on this site yet.'), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  if (url.pathname === '/api/github/connect') {
    const state = randomState();
    return new Response(null, {
      status: 302,
      headers: {
        Location: authorizeUrl(cfg, redirectUri, state),
        'Set-Cookie': `gh_oauth_state=${state}; Path=/api/github; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      },
    });
  }
  if (url.pathname === '/api/github/callback') {
    const clear = 'gh_oauth_state=; Path=/api/github; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
    const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': clear, 'Cache-Control': 'no-store' } });
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state || !cookieState || state !== cookieState) return html(callbackPage(null, 'GitHub sign-in expired or was not started here. Please try again.'), 400);
    try {
      const token = await exchangeCode(cfg, code, redirectUri);
      const ev = await collectEvidence(token);
      return html(callbackPage(await signEvidence(cfg, ev)));
    } catch (e) {
      console.error('github callback', e);
      return html(callbackPage(null, 'We could not read your public GitHub profile. Please try again.'), 502);
    }
  }
  return new Response('Not found', { status: 404 });
}

export const readCookie = (header: string | null, name: string) =>
  header?.split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === name)?.[1] ?? null;
