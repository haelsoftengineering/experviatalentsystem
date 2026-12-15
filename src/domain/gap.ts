import type { AssessmentRecord, CareerRole, MemberSkill, ProficiencyLevel, Provenance } from './types';
import { isVerified, skillStanding } from './proficiency';

export type GapStatus = 'met_verified' | 'met_unverified' | 'gap' | 'missing';

export interface CompetencyGap {
  skillId: string;
  required: ProficiencyLevel;
  current: ProficiencyLevel;
  provenance: Provenance | null;
  importance: 'core' | 'supporting';
  status: GapStatus;
  shortBy: number;
}

export interface GapSummary {
  rows: CompetencyGap[];
  total: number;
  metVerified: number;
  metUnverified: number;
  gaps: number;
  /** Share of competencies met AND verified. Never blended with self-declared. */
  verifiedCoverage: number;
  /** Share met on any basis, including the member's own declaration. */
  claimedCoverage: number;
}

/**
 * Compare the member's recorded skills with a role's competency framework (CAREER-007).
 * This is a guidance view, not a readiness or employability judgement.
 */
export function computeGap(role: CareerRole, skills: MemberSkill[], assessments: AssessmentRecord[]): GapSummary {
  const rows: CompetencyGap[] = role.competencies.map((c) => {
    const st = skillStanding(c.skillId, skills, assessments);
    const met = st.level >= c.requiredLevel;
    const status: GapStatus = st.level === 0 ? 'missing' : met ? (isVerified(st.provenance) ? 'met_verified' : 'met_unverified') : 'gap';
    return { skillId: c.skillId, required: c.requiredLevel, current: st.level, provenance: st.provenance, importance: c.importance, status, shortBy: Math.max(0, c.requiredLevel - st.level) };
  });
  const order: Record<GapStatus, number> = { missing: 0, gap: 1, met_unverified: 2, met_verified: 3 };
  rows.sort((a, b) => order[a.status] - order[b.status] || (a.importance === 'core' ? -1 : 1) - (b.importance === 'core' ? -1 : 1) || b.shortBy - a.shortBy);
  const total = rows.length;
  const metVerified = rows.filter((r) => r.status === 'met_verified').length;
  const metUnverified = rows.filter((r) => r.status === 'met_unverified').length;
  return {
    rows, total, metVerified, metUnverified, gaps: total - metVerified - metUnverified,
    verifiedCoverage: total ? metVerified / total : 0,
    claimedCoverage: total ? (metVerified + metUnverified) / total : 0,
  };
}
