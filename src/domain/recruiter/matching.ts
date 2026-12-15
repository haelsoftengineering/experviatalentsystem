/**
 * Explainable match (Master prompt §15, Recruiter PRD 6.7).
 *
 * Compares a vacancy's competencies with a candidate's Talent Intelligence skill standing.
 * It explains, per requirement, what is met and on what evidence. It does NOT rank people
 * conclusively, reject anyone, use personal characteristics, or change a pipeline stage.
 */
import type { SkillEvidence, Vacancy, VacancyCompetency } from './types';
import { isVerified } from '../proficiency';

export type RequirementStatus = 'met_verified' | 'met_self_reported' | 'below_level' | 'not_recorded';

export interface RequirementResult {
  competency: VacancyCompetency;
  status: RequirementStatus;
  evidence?: SkillEvidence;
  shortBy: number;
}

export interface MatchExplanation {
  rows: RequirementResult[];
  required: number;
  requiredMetVerified: number;
  requiredMetAny: number;
  preferredMetAny: number;
  /** Share of REQUIRED competencies met with verified evidence. Never blended with self-reported. */
  verifiedCoverage: number;
  /** Share of REQUIRED competencies met on any basis, including self-reported. */
  claimedCoverage: number;
  /** Plain-language summary for a human reviewer. */
  summary: string;
}

export function explainMatch(vacancy: Pick<Vacancy, 'competencies'>, skills: SkillEvidence[]): MatchExplanation {
  const rows: RequirementResult[] = vacancy.competencies.map((c) => {
    const ev = skills.find((s) => s.skillId === c.skillId && s.level > 0);
    if (!ev) return { competency: c, status: 'not_recorded', shortBy: c.targetLevel };
    if (ev.level < c.targetLevel) return { competency: c, status: 'below_level', evidence: ev, shortBy: c.targetLevel - ev.level };
    return { competency: c, status: isVerified(ev.provenance) ? 'met_verified' : 'met_self_reported', evidence: ev, shortBy: 0 };
  });
  const req = rows.filter((r) => r.competency.required);
  const pref = rows.filter((r) => !r.competency.required);
  const requiredMetVerified = req.filter((r) => r.status === 'met_verified').length;
  const requiredMetAny = req.filter((r) => r.status === 'met_verified' || r.status === 'met_self_reported').length;
  const preferredMetAny = pref.filter((r) => r.status === 'met_verified' || r.status === 'met_self_reported').length;
  const gaps = req.length - requiredMetAny;
  const summary = req.length === 0
    ? 'This vacancy has no required competencies recorded yet.'
    : `${requiredMetVerified} of ${req.length} required competencies met with verified evidence`
      + (requiredMetAny > requiredMetVerified ? `, ${requiredMetAny - requiredMetVerified} more met on the candidate's own report` : '')
      + (gaps ? `, ${gaps} not yet met` : '') + '. A recruiter should review the evidence before deciding.';
  return {
    rows, required: req.length, requiredMetVerified, requiredMetAny, preferredMetAny,
    verifiedCoverage: req.length ? requiredMetVerified / req.length : 0,
    claimedCoverage: req.length ? requiredMetAny / req.length : 0,
    summary,
  };
}

export const REQ_STATUS_LABEL: Record<RequirementStatus, string> = {
  met_verified: 'Met, verified', met_self_reported: 'Met, self-reported', below_level: 'Below target level', not_recorded: 'Not recorded',
};
