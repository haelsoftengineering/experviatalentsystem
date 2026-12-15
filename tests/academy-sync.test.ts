import { describe, expect, it } from 'vitest';
import { applyAcademyEvents } from '@/domain/academySync';
import type { LearningIntegrationEvent, LearningRecord } from '@/domain/types';

const ev = (o: Partial<LearningIntegrationEvent>): LearningIntegrationEvent => ({ sourceEventId: 'e1', memberMappingId: 'm1', eventType: 'progress.updated', programmeRef: 'P1', eventTime: '2026-12-10T00:00:00Z', progressPct: 30, signatureValid: true, ...o });
const maps = new Set(['m1']);

describe('Academy event processing', () => {
  it('applies a valid event', () => {
    const { records, log } = applyAcademyEvents([], [ev({})], new Set(), maps);
    expect(log[0].outcome).toBe('applied');
    expect(records[0]).toMatchObject({ programmeId: 'P1', status: 'in_progress', progressPct: 30 });
  });
  it('is idempotent on duplicate event ids', () => {
    const { records, log } = applyAcademyEvents([], [ev({}), ev({ progressPct: 99 })], new Set(), maps);
    expect(log.map((l) => l.outcome)).toEqual(['applied', 'duplicate_ignored']);
    expect(records[0].progressPct).toBe(30);
  });
  it('ignores out-of-order older events', () => {
    const { records, log } = applyAcademyEvents([], [ev({ eventTime: '2026-12-10T00:00:00Z', progressPct: 60 }), ev({ sourceEventId: 'e0', eventTime: '2026-12-01T00:00:00Z', progressPct: 10 })], new Set(), maps);
    expect(log[1].outcome).toBe('stale_ignored');
    expect(records[0].progressPct).toBe(60);
  });
  it('never regresses a confirmed completion', () => {
    const done: LearningRecord[] = [{ programmeId: 'P1', status: 'completed', progressPct: 100, lastEventId: 'c', lastEventAt: '2026-12-01T00:00:00Z', syncStatus: 'synced' }];
    const { records } = applyAcademyEvents(done, [ev({ eventTime: '2026-12-20T00:00:00Z' })], new Set(), maps);
    expect(records[0].status).toBe('completed');
  });
  it('rejects invalid signatures and unmapped learners without changing state', () => {
    const { records, log } = applyAcademyEvents([], [ev({ signatureValid: false, eventType: 'completion.confirmed' }), ev({ sourceEventId: 'e2', memberMappingId: 'unknown' })], new Set(), maps);
    expect(log.map((l) => l.outcome)).toEqual(['rejected_signature', 'unknown_member']);
    expect(records).toHaveLength(0);
  });
  it('only shows completion after a completion.confirmed event', () => {
    const { records } = applyAcademyEvents([], [ev({ progressPct: 100 })], new Set(), maps);
    expect(records[0].status).not.toBe('completed');
  });
});
