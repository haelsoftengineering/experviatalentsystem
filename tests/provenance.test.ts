import { describe, expect, it } from 'vitest';
import { isVerified, skillStanding } from '@/domain/proficiency';
import type { AssessmentRecord, MemberSkill } from '@/domain/types';

const declared: MemberSkill[] = [{ skillId: 'iac', declaredLevel: 4, declaredAt: '2026-01-01' }];
const rec = (o: Partial<AssessmentRecord>): AssessmentRecord => ({ id: 'x', skillId: 'iac', type: 'formally_assessed', level: 2, status: 'approved', source: 's', rubricVersion: 'r1', frameworkVersion: 'f1', submittedAt: '2026-02-01', evidenceIds: [], ...o });

describe('skill provenance (QA: self-declared is never shown as validated)', () => {
  it('self-declared only → self_declared, not verified', () => {
    const s = skillStanding('iac', declared, []);
    expect(s.provenance).toBe('self_declared');
    expect(s.level).toBe(4);
    expect(isVerified(s.provenance)).toBe(false);
  });
  it('approved assessment wins over a higher self-declared level', () => {
    const s = skillStanding('iac', declared, [rec({})]);
    expect(s.provenance).toBe('formally_assessed');
    expect(s.level).toBe(2);
  });
  it('pending review does not change the level or provenance', () => {
    const s = skillStanding('iac', declared, [rec({ status: 'pending_review', type: 'evidence_validated', level: 4 })]);
    expect(s.provenance).toBe('self_declared');
    expect(s.pending?.status).toBe('pending_review');
  });
  it('changes_requested is not treated as verified', () => {
    const s = skillStanding('iac', declared, [rec({ status: 'changes_requested' })]);
    expect(s.provenance).toBe('self_declared');
  });
  it('self-assessment is labelled self_assessed and stays unverified', () => {
    const s = skillStanding('iac', [], [rec({ type: 'self_assessed', status: 'completed', level: 3 })]);
    expect(s.provenance).toBe('self_assessed');
    expect(isVerified(s.provenance)).toBe(false);
  });
  it('evidence validation outranks formal assessment', () => {
    const s = skillStanding('iac', [], [rec({ id: 'a', level: 3 }), rec({ id: 'b', type: 'evidence_validated', level: 2 })]);
    expect(s.provenance).toBe('evidence_validated');
  });
  it('keeps the rubric version of the historical record', () => {
    const s = skillStanding('iac', [], [rec({ rubricVersion: 'ETEN-RB-2025.2' })]);
    expect(s.verified?.rubricVersion).toBe('ETEN-RB-2025.2');
  });
});
