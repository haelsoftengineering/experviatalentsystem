/**
 * Sample-data wiring for the agents (preview and local demo). Not for production.
 * INTEGRATION: replace with the real Services implementation and rc_* / Talent Intelligence gateway reads.
 */
import { CANDIDATE_GITHUB, CANDIDATE_SKILLS, CANDIDATES, CONSENTS, APPLICATIONS, ETEN_MEMBER_ID, VACANCIES } from '@/data/recruiter/sample';
import * as M from '@/data/sampleMember';
import { skillStanding } from '@/domain/proficiency';
import { skillById } from '@/data/taxonomy';
import type { RecruiterData } from './talentAssistant';
import type { SkillEvidence } from '@/domain/recruiter/types';
import type { Principal } from '@/domain/recruiter/permissions';

/** The shared ETEN member's skills are read from Talent Intelligence, as in the Recruiter UI. */
const memberSkills = (): SkillEvidence[] => {
  const ids = [...new Set([...M.SKILLS_DECLARED.map((s) => s.skillId), ...M.ASSESSMENTS.map((a) => a.skillId)])];
  return ids.map((id) => skillStanding(id, M.SKILLS_DECLARED, M.ASSESSMENTS)).filter((s) => s.level > 0)
    .map((s) => ({ skillId: s.skillId, level: s.level, provenance: s.provenance }));
};

export const sampleRecruiterData: RecruiterData = {
  vacancies: VACANCIES,
  applications: APPLICATIONS,
  candidates: CANDIDATES,
  consents: CONSENTS,
  skillsOf: (id) => (id === ETEN_MEMBER_ID ? memberSkills() : CANDIDATE_SKILLS[id] ?? []),
  githubOf: (id) => CANDIDATE_GITHUB[id],
};

export const skillName = (id: string) => skillById(id)?.name ?? id;

/** Demo principal used by the public preview: the sample employer admin at Lumen (org-lumen). */
export const DEMO_EMPLOYER: Principal = { userId: 'u-chioma', role: 'employer_admin', organisationIds: ['org-lumen'] };
export const DEMO_MEMBER_ID = ETEN_MEMBER_ID;
export const DEMO_TODAY = '2026-12-15';
