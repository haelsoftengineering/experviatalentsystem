/**
 * Badge service: issue, withdraw and verify shareable skill badges.
 *
 * Storage is a plain key–value store (Cloudflare KV in the Worker, a Map in tests). The member's skills record is
 * read through `MemberRecordSource`, which is the integration seam: the preview reads the sample member, and ETEN
 * reads its own database. The member's browser is never trusted to say a skill is verified.
 *
 * Keys:  badge:<id>        → SkillBadge (JSON)
 *        member:<memberId> → string[] of that member's badge ids
 */
import {
  badgeState, eligibilityFor, isBadgeId, newBadgeId, type BadgeState, type SkillBadge,
} from '@/domain/badges';
import type { AssessmentRecord, MemberSkill } from '@/domain/types';
import { domainById, skillById } from '@/data/taxonomy';

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export interface MemberRecord { name: string; skills: MemberSkill[]; assessments: AssessmentRecord[] }
export interface MemberRecordSource { getMember(memberId: string): Promise<MemberRecord | null> }

export interface BadgeWithState extends SkillBadge { state: BadgeState }

export type ShareResult =
  | { ok: true; badge: BadgeWithState; created: boolean }
  | { ok: false; status: 400 | 404 | 409; error: string };

export interface BadgeServiceDeps {
  kv: KeyValueStore;
  records: MemberRecordSource;
  now?: () => Date;
  random?: (n: number) => Uint8Array;
}

export function badgeService({ kv, records, now = () => new Date(), random = (n) => crypto.getRandomValues(new Uint8Array(n)) }: BadgeServiceDeps) {
  const readJson = async <T>(key: string): Promise<T | null> => {
    const raw = await kv.get(key);
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  };
  const getBadge = (id: string) => (isBadgeId(id) ? readJson<SkillBadge>(`badge:${id}`) : Promise.resolve(null));
  const memberIds = async (memberId: string) => (await readJson<string[]>(`member:${memberId}`)) ?? [];
  const save = (b: SkillBadge) => kv.put(`badge:${b.id}`, JSON.stringify(b));
  const withState = (b: SkillBadge, r: MemberRecord | null): BadgeWithState =>
    ({ ...b, state: r ? badgeState(b, r.skills, r.assessments) : b.status === 'withdrawn' ? 'withdrawn' : 'no_longer_verified' });

  return {
    /** Every badge the member has shared at some point, newest first, with its current state. */
    async listForMember(memberId: string): Promise<BadgeWithState[]> {
      const r = await records.getMember(memberId);
      const all = await Promise.all((await memberIds(memberId)).map(getBadge));
      return all.filter((b): b is SkillBadge => !!b).map((b) => withState(b, r)).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
    },

    /** Share the member's current verified result for a skill. Re-sharing a withdrawn badge keeps its ID and link. */
    async share(memberId: string, skillId: string): Promise<ShareResult> {
      const skill = skillById(skillId);
      if (!skill) return { ok: false, status: 400, error: 'Unknown skill.' };
      const r = await records.getMember(memberId);
      if (!r) return { ok: false, status: 404, error: 'Member record not found.' };
      const e = eligibilityFor(skillId, r.skills, r.assessments);
      if (!e.eligible) return { ok: false, status: 409, error: e.reason };

      const ids = await memberIds(memberId);
      const mine = (await Promise.all(ids.map(getBadge))).filter((b): b is SkillBadge => !!b);
      const at = now().toISOString();
      const existing = mine.find((b) => b.skillId === skillId && b.assessmentId === e.record.id);
      if (existing) {
        const b: SkillBadge = existing.status === 'shared' ? existing : { ...existing, status: 'shared', holderName: r.name, updatedAt: at };
        if (b !== existing) await save(b);
        return { ok: true, badge: withState(b, r), created: false };
      }
      const b: SkillBadge = {
        id: newBadgeId(random), memberId, holderName: r.name, skillId, skillName: skill.name, domainName: domainById(skill.domainId)?.name,
        level: e.record.level, provenance: e.record.type, assessmentId: e.record.id, rubricVersion: e.record.rubricVersion,
        frameworkVersion: e.record.frameworkVersion, verifiedAt: e.record.decidedAt!, issuedAt: at, status: 'shared', updatedAt: at,
      };
      await save(b);
      await kv.put(`member:${memberId}`, JSON.stringify([...ids, b.id]));
      return { ok: true, badge: withState(b, r), created: true };
    },

    /** Stop sharing. The public page then says the badge is no longer shared and shows none of its details. */
    async withdraw(memberId: string, badgeId: string): Promise<BadgeWithState | null> {
      const b = await getBadge(badgeId);
      if (!b || b.memberId !== memberId) return null; // never confirm that someone else's badge exists
      const next: SkillBadge = b.status === 'withdrawn' ? b : { ...b, status: 'withdrawn', updatedAt: now().toISOString() };
      if (next !== b) await save(next);
      return withState(next, await records.getMember(memberId));
    },

    /** Public verification. A withdrawn badge returns only its state, never the holder or skill. */
    async verify(badgeId: string): Promise<{ state: BadgeState; badge?: SkillBadge } | null> {
      const b = await getBadge(badgeId);
      if (!b) return null;
      if (b.status === 'withdrawn') return { state: 'withdrawn' };
      const r = await records.getMember(b.memberId);
      return { state: withState(b, r).state, badge: b };
    },
  };
}

export type BadgeService = ReturnType<typeof badgeService>;
