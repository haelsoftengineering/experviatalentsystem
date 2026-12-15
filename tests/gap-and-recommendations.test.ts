import { describe, expect, it } from 'vitest';
import { computeGap } from '@/domain/gap';
import { recommend, ENGINE_VERSION } from '@/domain/recommendations';
import { roleById, skillById } from '@/data/taxonomy';
import { MENTORS, POD_ACTIVITIES, PODS, PROGRAMMES } from '@/data/catalogue';
import * as M from '@/data/sampleMember';

const role = roleById('cloud-engineer')!;

describe('gap view', () => {
  it('never blends self-reported coverage into verified coverage', () => {
    const g = computeGap(role, [{ skillId: 'cloud-networking', declaredLevel: 4, declaredAt: 'x' }], []);
    const row = g.rows.find((r) => r.skillId === 'cloud-networking')!;
    expect(row.status).toBe('met_unverified');
    expect(g.metVerified).toBe(0);
    expect(g.claimedCoverage).toBeGreaterThan(g.verifiedCoverage);
  });
  it('counts sum to total', () => {
    const g = computeGap(role, M.SKILLS_DECLARED, M.ASSESSMENTS);
    expect(g.metVerified + g.metUnverified + g.gaps).toBe(g.total);
  });
});

const ctx = (over = {}) => {
  const gap = computeGap(role, M.SKILLS_DECLARED, M.ASSESSMENTS);
  return { role, gap, skillName: (id: string) => skillById(id)!.name, programmes: PROGRAMMES, learning: M.LEARNING, pods: PODS, memberPodIds: M.MEMBER_POD_IDS, podActivities: POD_ACTIVITIES, mentors: MENTORS, mentorship: M.MENTORSHIP, portfolio: M.PORTFOLIO, today: '2026-12-15', ...over };
};

describe('rules-based recommendations', () => {
  const recs = recommend(ctx());
  it('every recommendation is explained and traceable', () => {
    expect(recs.length).toBeGreaterThan(0);
    for (const r of recs) {
      expect(r.rationale.length).toBeGreaterThan(20);
      expect(r.ruleId).toMatch(/^R\d/);
      expect(r.engineVersion).toBe(ENGINE_VERSION);
      expect(r.origin).toBe('rules');
    }
  });
  it('never recommends unpublished programmes', () => {
    const unpublished = new Set(PROGRAMMES.filter((p) => p.status !== 'published').map((p) => p.id));
    expect(recs.some((r) => unpublished.has(r.resourceRef))).toBe(false);
  });
  it('does not recommend courses already completed', () => {
    expect(recs.some((r) => r.resourceRef === 'ACA-CLD-101')).toBe(false);
  });
  it('suggests validation for skills met only on the member’s own record', () => {
    const r = recommend(ctx({ gap: computeGap(role, [{ skillId: 'iac', declaredLevel: 3, declaredAt: 'x' }], []) }));
    expect(r.some((x) => x.ruleId === 'R2-validate-claim' && x.skillIds.includes('iac'))).toBe(true);
  });
  it('suggests a mentor only when there is no active mentorship', () => {
    expect(recs.some((r) => r.type === 'mentorship')).toBe(false);
    expect(recommend(ctx({ mentorship: undefined })).some((r) => r.type === 'mentorship')).toBe(true);
  });
  it('ignores past Pod activities', () => {
    expect(recommend(ctx({ today: '2030-01-01' })).some((r) => r.ruleId === 'R5-pod-activity')).toBe(false);
  });
});
