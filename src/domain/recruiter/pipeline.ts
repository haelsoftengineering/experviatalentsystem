/**
 * Applicant tracking pipeline (Master prompt §11, Recruiter PRD 6.3).
 * Pure rules: which stage moves are allowed and what must be recorded.
 * A human always makes the move; nothing here advances or rejects a candidate on its own.
 */
import type { Stage } from './types';

export const STAGES: { id: Stage; label: string; terminal?: boolean }[] = [
  { id: 'new', label: 'New application' },
  { id: 'initial_review', label: 'Initial review' },
  { id: 'screening', label: 'Screening' },
  { id: 'shortlisted', label: 'Shortlisted' },
  { id: 'assessment', label: 'Assessment' },
  { id: 'interview', label: 'Interview' },
  { id: 'final_review', label: 'Final review' },
  { id: 'offer', label: 'Offer' },
  { id: 'hired', label: 'Hired', terminal: true },
  { id: 'rejected', label: 'Rejected', terminal: true },
  { id: 'withdrawn', label: 'Withdrawn', terminal: true },
];

/** Stages shown as pipeline columns (terminal outcomes are shown as counts). */
export const ACTIVE_STAGES = STAGES.filter((s) => !s.terminal).map((s) => s.id);
export const stageLabel = (s: Stage) => STAGES.find((x) => x.id === s)?.label ?? s;
const order = (s: Stage) => ACTIVE_STAGES.indexOf(s);

export type TransitionCheck = { ok: true } | { ok: false; reason: string };

/**
 * Validate a stage change.
 * - Terminal stages (hired, rejected, withdrawn) cannot be changed.
 * - Forward moves may skip stages (small teams skip assessment); backward moves are allowed one step to correct mistakes.
 * - Rejection needs a recorded reason. Only the candidate can withdraw.
 * - Hired only from Offer: a placement is never recorded without an offer stage (PRD 6.11).
 */
export function checkTransition(from: Stage, to: Stage, opts: { reason?: string; byCandidate?: boolean } = {}): TransitionCheck {
  if (from === to) return { ok: false, reason: 'Already at this stage.' };
  if (from === 'hired' || from === 'rejected' || from === 'withdrawn') return { ok: false, reason: `${stageLabel(from)} is a final outcome and cannot be changed.` };
  if (to === 'withdrawn') return opts.byCandidate ? { ok: true } : { ok: false, reason: 'Only the candidate can withdraw an application.' };
  if (opts.byCandidate) return { ok: false, reason: 'Candidates can only withdraw.' };
  if (to === 'rejected') return opts.reason?.trim() ? { ok: true } : { ok: false, reason: 'Record a reason before rejecting.' };
  if (to === 'hired') return from === 'offer' ? { ok: true } : { ok: false, reason: 'A candidate can only be marked hired from the Offer stage.' };
  const d = order(to) - order(from);
  if (d < -1) return { ok: false, reason: 'Move back one stage at a time.' };
  return { ok: true };
}

export function nextStage(s: Stage): Stage | null {
  if (s === 'offer') return 'hired';
  const i = order(s);
  return i >= 0 && i < ACTIVE_STAGES.length - 1 ? ACTIVE_STAGES[i + 1] : null;
}
