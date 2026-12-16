'use client';
/**
 * Browser side of the GitHub connection (preview). The callback stores a SIGNED summary in
 * localStorage; the server verifies the signature before the Career Coach uses it. The decoded
 * copy here is for display only.
 * INTEGRATION: in production, read the member's GitHub summary from the server instead.
 */
import { useEffect, useState } from 'react';
import type { GithubEvidence } from '@/agent/github';

export const GITHUB_STORAGE_KEY = 'eten-github-evidence';

export const readSignedGithub = (): string | null => {
  try { return localStorage.getItem(GITHUB_STORAGE_KEY); } catch { return null; }
};

export function decodeGithub(signed: string | null): GithubEvidence | null {
  if (!signed) return null;
  try {
    const b = signed.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))) as GithubEvidence;
  } catch { return null; }
}

export function useGithubEvidence() {
  const [signed, setSigned] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setSigned(readSignedGithub());
    try {
      const e = sessionStorage.getItem('eten-github-error');
      if (e) { setError(e); sessionStorage.removeItem('eten-github-error'); }
    } catch { /* storage unavailable */ }
  }, []);
  return {
    evidence: decodeGithub(signed),
    error,
    disconnect: () => { try { localStorage.removeItem(GITHUB_STORAGE_KEY); } catch { /* ignore */ } setSigned(null); },
  };
}
