import { describe, expect, it } from 'vitest';
import { can, suppress } from '@/domain/permissions';

describe('role-based access policy', () => {
  it('members cannot record assessment outcomes or see analytics', () => {
    expect(can('member', 'record_assessment_outcome', { assigned: true })).toBe(false);
    expect(can('member', 'view_aggregate_analytics')).toBe(false);
  });
  it('assessors can only record outcomes for assigned reviews', () => {
    expect(can('assessor', 'record_assessment_outcome', { assigned: true })).toBe(true);
    expect(can('assessor', 'record_assessment_outcome', { assigned: false })).toBe(false);
    expect(can('assessor', 'record_assessment_outcome')).toBe(false);
  });
  it('admins see the queue but cannot record outcomes', () => {
    expect(can('admin', 'view_review_queue')).toBe(true);
    expect(can('admin', 'record_assessment_outcome', { assigned: true })).toBe(false);
  });
  it('mentors see only what the mentee shared', () => {
    expect(can('mentor', 'view_shared_mentee_profile', { sharedWithMentor: false })).toBe(false);
    expect(can('mentor', 'view_shared_mentee_profile', { sharedWithMentor: true })).toBe(true);
  });
  it('pod leaders never get member assessment detail', () => {
    expect(can('pod_leader', 'view_member_assessment_detail', { assigned: true })).toBe(false);
    expect(can('pod_leader', 'view_pod_aggregates')).toBe(true);
  });
  it('suppresses small cohorts', () => {
    expect(suppress(9)).toBeNull();
    expect(suppress(10)).toBe(10);
  });
});
