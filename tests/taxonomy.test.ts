import { describe, expect, it } from 'vitest';
import { DOMAINS, ROLES, SKILLS } from '@/data/taxonomy';
import { PODS, POD_ACTIVITIES, PROGRAMMES } from '@/data/catalogue';

const skillIds = new Set(SKILLS.map((s) => s.id));
const roleIds = new Set(ROLES.map((r) => r.id));

describe('career taxonomy integrity', () => {
  it('has the eight PRD domains', () => {
    expect(DOMAINS.map((d) => d.id).sort()).toEqual(['ai', 'cloud', 'cyber', 'data', 'devops', 'itops', 'lead', 'swe']);
  });
  it('every domain has roles and a named content owner, version and review date', () => {
    for (const d of DOMAINS) {
      expect(ROLES.some((r) => r.domainId === d.id)).toBe(true);
      expect(d.meta.owner).toBeTruthy();
      expect(d.meta.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(d.meta.reviewedAt <= d.meta.nextReviewAt).toBe(true);
    }
  });
  it('role competencies reference real skills at levels 1-4', () => {
    for (const r of ROLES) for (const c of r.competencies) {
      expect(skillIds.has(c.skillId), `${r.id} → ${c.skillId}`).toBe(true);
      expect(c.requiredLevel).toBeGreaterThanOrEqual(1);
      expect(c.requiredLevel).toBeLessThanOrEqual(4);
    }
  });
  it('progression and alternative routes point at existing roles', () => {
    for (const r of ROLES) for (const id of [...r.nextRoleIds, ...r.alternativeRoleIds]) expect(roleIds.has(id), `${r.id} → ${id}`).toBe(true);
  });
  it('catalogue, pods and activities only reference real skills', () => {
    for (const x of [...PROGRAMMES, ...PODS, ...POD_ACTIVITIES]) for (const s of x.skillIds) expect(skillIds.has(s), s).toBe(true);
  });
  it('has unique ids', () => {
    expect(skillIds.size).toBe(SKILLS.length);
    expect(roleIds.size).toBe(ROLES.length);
  });
});
