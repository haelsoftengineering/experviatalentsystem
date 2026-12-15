/**
 * Expervia Academy event processing (PRD §6.6, ACADEMY-004..007).
 *
 * Academy is the system of record. This reducer applies signed webhook events to
 * ETEN's read-model of learning status. It is:
 *  - idempotent: a repeated `sourceEventId` is ignored
 *  - order-safe: an older event never overwrites a newer state
 *  - honest: completion is only shown after a `completion.confirmed` event
 * Run this in a backend worker; the frontend only reads the result.
 */
import type { LearningIntegrationEvent, LearningRecord } from './types';

export interface SyncLogEntry { eventId: string; outcome: 'applied' | 'duplicate_ignored' | 'stale_ignored' | 'rejected_signature' | 'unknown_member'; at: string; detail: string }

const RANK: Record<LearningRecord['status'], number> = { link_opened: 0, enrolled: 1, in_progress: 2, completed: 3 };

export function applyAcademyEvents(
  records: LearningRecord[],
  events: LearningIntegrationEvent[],
  seen: Set<string>,
  knownMappings: Set<string>,
): { records: LearningRecord[]; log: SyncLogEntry[] } {
  const next = records.map((r) => ({ ...r }));
  const log: SyncLogEntry[] = [];
  for (const e of events) {
    const base = { eventId: e.sourceEventId, at: e.eventTime };
    if (!e.signatureValid) { log.push({ ...base, outcome: 'rejected_signature', detail: 'Signature check failed; event not applied.' }); continue; }
    if (seen.has(e.sourceEventId)) { log.push({ ...base, outcome: 'duplicate_ignored', detail: 'Already processed (idempotency key).' }); continue; }
    if (!knownMappings.has(e.memberMappingId)) { log.push({ ...base, outcome: 'unknown_member', detail: 'No approved ETEN↔Academy identity mapping; queued for reconciliation.' }); continue; }
    seen.add(e.sourceEventId);
    const status: LearningRecord['status'] = e.eventType === 'completion.confirmed' ? 'completed' : e.eventType === 'progress.updated' ? 'in_progress' : 'enrolled';
    const cur = next.find((r) => r.programmeId === e.programmeRef);
    if (cur && cur.lastEventAt > e.eventTime) { log.push({ ...base, outcome: 'stale_ignored', detail: 'Older than current state (out-of-order delivery).' }); continue; }
    if (cur && RANK[cur.status] > RANK[status]) { log.push({ ...base, outcome: 'stale_ignored', detail: 'Would regress status; ignored.' }); continue; }
    const rec: LearningRecord = { programmeId: e.programmeRef, status, progressPct: status === 'completed' ? 100 : e.progressPct ?? cur?.progressPct, lastEventId: e.sourceEventId, lastEventAt: e.eventTime, syncStatus: 'synced' };
    if (cur) Object.assign(cur, rec); else next.push(rec);
    log.push({ ...base, outcome: 'applied', detail: `${e.eventType} → ${status}` });
  }
  return { records: next, log };
}
