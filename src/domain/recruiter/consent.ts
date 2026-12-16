/**
 * Consent-first discovery (Recruiter PRD 6.4 and §11).
 * ETEN membership never implies consent. Without an active opt-in, a member does not exist to employers.
 */
import type { CandidateRef, DisclosureScope, DiscoveryConsent, GithubSummary, SkillEvidence } from './types';
import { isVerified } from '../proficiency';

export const CONSENT_VERSION = 'RC-DISC-2026.1';

export const isDiscoverable = (c: DiscoveryConsent | undefined): boolean =>
  !!c && c.status === 'opted_in' && c.availability !== 'not_looking';

/** What each disclosure scope shares. Pod discussions, mentorship notes and private portfolio items are in no scope. */
export const SCOPE_FIELDS: Record<DisclosureScope, string[]> = {
  card: ['Name and headline', 'City and country', 'Years of experience', 'Skills with their provenance labels', 'Availability and roles open to'],
  profile: ['Everything on the card', 'Portfolio items you marked public', 'Assessment summaries (level, rubric, date)', 'Learning completed and confirmed by Expervia Academy'],
};
/** Shared only with the separate GitHub switch, whatever the scope. */
export const GITHUB_SHARED = ['GitHub username and profile link', 'Languages used across your public repositories', 'Your most recent public repositories (name, description, link)'];
export const NEVER_SHARED = ['Pod discussions', 'Mentorship notes and feedback', 'Private or mentor-only portfolio items', 'Contact details, until you accept an invitation or apply'];

export interface DiscoveryCard {
  candidateId: string;
  name: string;
  initials: string;
  headline: string;
  location: string;
  yearsExperience: number;
  availability: DiscoveryConsent['availability'];
  openTo: DiscoveryConsent['openTo'];
  skills: SkillEvidence[];
  verifiedSkillCount: number;
  scope: DisclosureScope;
  /** Present ONLY when the candidate switched on GitHub sharing. Not reviewed evidence. */
  github?: GithubSummary;
}

/**
 * Build the limited card an employer may see. Returns null when the candidate has not opted in,
 * has paused, has withdrawn, or is not looking. Skills keep their provenance so a self-declared
 * level can never be read as verified.
 */
export function toDiscoveryCard(c: CandidateRef, consent: DiscoveryConsent | undefined, skills: SkillEvidence[], github?: GithubSummary): DiscoveryCard | null {
  if (!consent || !isDiscoverable(consent)) return null;
  const held = skills.filter((s) => s.level > 0);
  return {
    ...(consent.shareGithub && github ? { github } : {}),
    candidateId: c.candidateId, name: c.name, initials: c.initials, headline: c.headline,
    location: c.location, yearsExperience: c.yearsExperience,
    availability: consent.availability, openTo: consent.openTo, scope: consent.scope,
    skills: held, verifiedSkillCount: held.filter((s) => isVerified(s.provenance)).length,
  };
}

export const AVAILABILITY_LABEL: Record<DiscoveryConsent['availability'], string> = {
  immediately: 'Available now', '1_month': 'Within 1 month', '3_months': 'Within 3 months', not_looking: 'Not looking',
};
