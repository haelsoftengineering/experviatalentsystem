/**
 * Shareable verified-skill badges (pure logic, no storage or framework).
 *
 * Rules:
 *  - Only a VERIFIED skill can become a badge: an approved structured assessment (`formally_assessed`) or an
 *    approved evidence review (`evidence_validated`). Self-declared levels, self-assessments, pending reviews and
 *    unreviewed evidence (including GitHub evidence the member connects) never qualify.
 *  - A badge points at the one assessment record that verified the level. The public verification page re-checks
 *    that record every time it is opened, so a badge stops showing as current if the result is superseded or withdrawn.
 *  - Nothing is public until the member chooses to share it, and the member can stop sharing at any time.
 */
import { levelLabel, PROVENANCE, skillStanding, type SkillStanding } from './proficiency';
import type { AssessmentRecord, MemberSkill, ProficiencyLevel } from './types';

export type VerifiedProvenance = 'formally_assessed' | 'evidence_validated';

export const BADGE_ISSUER = 'Expervia Technologies';
export const BADGE_PROGRAMME = 'ETEN Verified Skill';

/** What the badge store keeps. Contains only what the member agreed to make public. */
export interface SkillBadge {
  id: string;
  memberId: string;
  /** Name shown on the public page, taken from the member's ETEN profile when they share. */
  holderName: string;
  skillId: string;
  skillName: string;
  domainName?: string;
  level: ProficiencyLevel;
  provenance: VerifiedProvenance;
  assessmentId: string;
  rubricVersion: string;
  frameworkVersion: string;
  /** When the assessor recorded the outcome (YYYY-MM-DD). */
  verifiedAt: string;
  /** First time the member shared it (ISO). */
  issuedAt: string;
  status: 'shared' | 'withdrawn';
  /** Last time the member changed the sharing state (ISO). */
  updatedAt: string;
}

export type Eligibility =
  | { eligible: true; record: AssessmentRecord & { type: VerifiedProvenance } }
  | { eligible: false; reason: string };

/** Can this skill standing be shared as a badge? */
export function badgeEligibility(st: SkillStanding): Eligibility {
  const v = st.verified;
  if (v && v.status === 'approved' && (v.type === 'formally_assessed' || v.type === 'evidence_validated') && v.level > 0 && v.decidedAt) {
    return { eligible: true, record: v as AssessmentRecord & { type: VerifiedProvenance } };
  }
  if (st.pending) return { eligible: false, reason: 'A review is in progress. You can share a badge once an assessor approves it.' };
  if (st.provenance === 'self_assessed') return { eligible: false, reason: 'Self-assessed levels can’t be shared as verified badges. Ask for a structured assessment or an evidence review.' };
  if (st.provenance === 'self_declared') return { eligible: false, reason: 'Self-declared levels can’t be shared as verified badges. Get this skill verified first.' };
  return { eligible: false, reason: 'This skill has no verified result yet.' };
}

/** Eligibility straight from a member record (what the server uses before issuing). */
export function eligibilityFor(skillId: string, skills: MemberSkill[], assessments: AssessmentRecord[]): Eligibility {
  return badgeEligibility(skillStanding(skillId, skills, assessments));
}

export type BadgeState = 'valid' | 'superseded' | 'no_longer_verified' | 'withdrawn';

/**
 * Current state of a badge, re-checked against the member's live record.
 * `superseded`: a newer verified result exists for this skill (the badge still proves the earlier result).
 * `no_longer_verified`: the assessment record was withdrawn or is no longer approved.
 */
export function badgeState(b: SkillBadge, skills: MemberSkill[], assessments: AssessmentRecord[]): BadgeState {
  if (b.status === 'withdrawn') return 'withdrawn';
  const rec = assessments.find((a) => a.id === b.assessmentId);
  if (!rec || rec.status !== 'approved' || rec.skillId !== b.skillId || rec.type !== b.provenance || rec.level !== b.level) return 'no_longer_verified';
  const e = eligibilityFor(b.skillId, skills, assessments);
  if (e.eligible && e.record.id !== b.assessmentId) return 'superseded';
  return 'valid';
}

export const BADGE_STATE_TEXT: Record<BadgeState, { title: string; tone: 'ok' | 'warn' | 'bad'; body: string }> = {
  valid: { title: 'Verified', tone: 'ok', body: 'This badge matches a current, approved result in the holder’s ETEN skills record.' },
  superseded: { title: 'Verified, since updated', tone: 'warn', body: 'This result was verified, but the holder has a newer verified result for this skill. The details below are for the earlier result.' },
  no_longer_verified: { title: 'No longer verified', tone: 'bad', body: 'The result behind this badge is no longer an approved result in the holder’s ETEN skills record.' },
  withdrawn: { title: 'No longer shared', tone: 'bad', body: 'The holder has stopped sharing this badge.' },
};

/** Badge title, e.g. "Cloud Fundamentals · ETEN Verified Level 3 (Advanced)". */
export const badgeTitle = (b: Pick<SkillBadge, 'skillName' | 'level'>) => `${b.skillName} · ${BADGE_PROGRAMME} Level ${b.level} (${levelLabel(b.level)})`;
export const provenanceText = (p: VerifiedProvenance) =>
  p === 'formally_assessed' ? 'Structured ETEN assessment, reviewed by an authorised assessor' : 'Practical evidence reviewed by an authorised assessor';
export const provenanceLabel = (p: VerifiedProvenance) => PROVENANCE[p].label;

/** Human credential ID, e.g. "ETEN-K7QP-2M4X-9DHT-WB3C". */
export const credentialId = (id: string) => 'ETEN-' + id.toUpperCase().match(/.{1,4}/g)!.join('-');

const BASE32 = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32 symbols, no 0/o/1/l
/** 16 symbols × 5 bits = 80 random bits: unguessable, and safe in URLs. */
export function newBadgeId(random: (n: number) => Uint8Array): string {
  return Array.from(random(16), (x) => BASE32[x & 31]).join('');
}
export const isBadgeId = (s: string) => /^[a-km-np-z2-9]{16}$/.test(s);

/** LinkedIn "Add to profile" link for the Licenses & certifications section. */
export function linkedInAddToProfileUrl(b: SkillBadge, verifyUrl: string, organizationId?: string): string {
  const [y, m] = b.verifiedAt.split('-');
  const p = new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: badgeTitle(b) });
  if (organizationId) p.set('organizationId', organizationId); else p.set('organizationName', BADGE_ISSUER);
  p.set('issueYear', y);
  p.set('issueMonth', String(Number(m)));
  p.set('certUrl', verifyUrl);
  p.set('certId', credentialId(b.id));
  return `https://www.linkedin.com/profile/add?${p}`;
}

/** LinkedIn share dialog for a post that links to the verification page (LinkedIn reads the page's preview tags). */
export const linkedInShareUrl = (verifyUrl: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`;

/** Suggested post text the member can copy. LinkedIn no longer accepts pre-filled text from share links. */
export const suggestedPost = (b: SkillBadge, verifyUrl: string) =>
  `I’ve earned a verified ${b.skillName} badge at Level ${b.level} (${levelLabel(b.level)}) on ETEN Talent from Expervia Technologies. ` +
  `${b.provenance === 'formally_assessed' ? 'It was awarded after a structured assessment' : 'It was awarded after an assessor reviewed my practical work'}, not self-rated. ` +
  `Anyone can check it here: ${verifyUrl}`;

/** Path of the pre-rendered social preview image for a level and route (served from /badges/). */
export const ogImagePath = (level: ProficiencyLevel, p: VerifiedProvenance) => `/badges/og-l${level}-${p === 'formally_assessed' ? 'assessed' : 'validated'}.jpg`;
