import type { AssessmentRecord, MemberSkill, ProficiencyLevel, Provenance } from './types';

export const LEVELS: { level: ProficiencyLevel; label: string; meaning: string }[] = [
  { level: 1, label: 'Beginner', meaning: 'Understands foundational concepts; needs guidance for practical tasks.' },
  { level: 2, label: 'Intermediate', meaning: 'Can complete common tasks with limited guidance and explain core decisions.' },
  { level: 3, label: 'Advanced', meaning: 'Can independently deliver complex tasks and troubleshoot common problems.' },
  { level: 4, label: 'Expert', meaning: 'Can design or lead complex solutions, evaluate trade-offs and mentor others.' },
];

export const levelLabel = (l: ProficiencyLevel) => (l === 0 ? 'Not yet' : LEVELS[l - 1].label);

export const PROVENANCE: Record<Provenance, { label: string; short: string; verified: boolean; help: string }> = {
  self_declared: { label: 'Self-declared', short: 'Declared', verified: false, help: 'Added by the member. Not reviewed by anyone.' },
  self_assessed: { label: 'Self-assessed', short: 'Self-assessed', verified: false, help: 'Member completed a guided self-assessment against the rubric. Not independently reviewed.' },
  formally_assessed: { label: 'Assessed', short: 'Assessed', verified: true, help: 'Result of a structured ETEN assessment, scored against a versioned rubric and reviewed by an authorised assessor.' },
  evidence_validated: { label: 'Evidence-validated', short: 'Validated', verified: true, help: 'An authorised reviewer examined practical evidence (e.g. a project) and confirmed the level.' },
};

/** Strength order used to decide which record "leads" the display. */
const STRENGTH: Record<Provenance, number> = { self_declared: 0, self_assessed: 1, formally_assessed: 2, evidence_validated: 3 };

export interface SkillStanding {
  skillId: string;
  declared?: MemberSkill;
  selfAssessed?: AssessmentRecord;
  verified?: AssessmentRecord; // approved formal or evidence record
  pending?: AssessmentRecord;
  /** Level shown to the member, always paired with `provenance`. */
  level: ProficiencyLevel;
  provenance: Provenance | null;
}

const isDecided = (a: AssessmentRecord) => a.status === 'approved' || a.status === 'completed';

/**
 * Resolve how a member's skill should be presented.
 * Rule (PRD SKILL-006 / QA "Skills provenance"): an unverified level is NEVER
 * reported with a verified provenance. The strongest *decided* record wins;
 * pending reviews are surfaced separately and do not change the level.
 */
export function skillStanding(skillId: string, skills: MemberSkill[], assessments: AssessmentRecord[]): SkillStanding {
  const declared = skills.find((s) => s.skillId === skillId);
  const recs = assessments.filter((a) => a.skillId === skillId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const selfAssessed = recs.find((a) => a.type === 'self_assessed' && isDecided(a));
  const verifiedRecs = recs.filter((a) => (a.type === 'formally_assessed' || a.type === 'evidence_validated') && a.status === 'approved');
  const verified = verifiedRecs.sort((a, b) => STRENGTH[b.type] - STRENGTH[a.type] || b.level - a.level)[0];
  const pending = recs.find((a) => a.status === 'pending_review');

  if (verified) return { skillId, declared, selfAssessed, verified, pending, level: verified.level, provenance: verified.type };
  if (selfAssessed) return { skillId, declared, selfAssessed, pending, level: selfAssessed.level, provenance: 'self_assessed' };
  if (declared) return { skillId, declared, pending, level: declared.declaredLevel, provenance: 'self_declared' };
  return { skillId, pending, level: 0, provenance: null };
}

export const isVerified = (p: Provenance | null) => !!p && PROVENANCE[p].verified;
