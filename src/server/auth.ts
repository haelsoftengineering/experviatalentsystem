/**
 * Session stub. INTEGRATION: replace with ETEN's existing authentication
 * (do not introduce a second auth system — PRD §21). Must return the existing
 * ETEN member ID and role, resolved server-side from the session cookie/token.
 */
import 'server-only';
import type { Role } from '@/domain/types';

export interface SessionUser { memberId: string; role: Role }

export async function getSessionUser(_req: Request): Promise<SessionUser | null> {
  if (process.env.NODE_ENV === 'production' && !process.env.ETEN_DEMO_MODE) return null; // fail closed until wired to ETEN auth
  return { memberId: 'ETEN-004817', role: 'member' };
}
