import { describe, expect, it } from 'vitest';
import { checkTransition, nextStage } from '@/domain/recruiter/pipeline';
import { toDiscoveryCard, isDiscoverable, CONSENT_VERSION } from '@/domain/recruiter/consent';
import { explainMatch } from '@/domain/recruiter/matching';
import { canRecruit, inOrgScope, scoped, type Principal } from '@/domain/recruiter/permissions';
import { isPublic, toPublicVacancy, competenciesFromRole } from '@/domain/recruiter/vacancy';
import { roleById } from '@/data/taxonomy';
import { CANDIDATES, CONSENTS, VACANCIES, APPLICATIONS, ETEN_MEMBER_ID } from '@/data/recruiter/sample';
import type { DiscoveryConsent, SkillEvidence } from '@/domain/recruiter/types';

const cand = CANDIDATES[0];
const consent = (p: Partial<DiscoveryConsent> = {}): DiscoveryConsent => ({ candidateId: cand.candidateId, status: 'opted_in', scope: 'card', availability: '1_month', openTo: { roles: [], arrangements: ['remote'], locations: [] }, consentVersion: CONSENT_VERSION, grantedAt: '2026-12-01', updatedAt: '2026-12-01', ...p });
const skills: SkillEvidence[] = [{ skillId: 'iac', level: 3, provenance: 'self_declared' }];

describe('consent-first discovery', () => {
  it('ETEN members without a consent record are never discoverable', () => {
    expect(toDiscoveryCard(cand, undefined, skills)).toBeNull();
    expect(CONSENTS.some((c) => c.candidateId === ETEN_MEMBER_ID)).toBe(false);
  });
  it('paused, withdrawn and not-looking candidates are hidden', () => {
    expect(toDiscoveryCard(cand, consent({ status: 'paused' }), skills)).toBeNull();
    expect(toDiscoveryCard(cand, consent({ status: 'withdrawn' }), skills)).toBeNull();
    expect(isDiscoverable(consent({ availability: 'not_looking' }))).toBe(false);
  });
  it('an opted-in card keeps provenance and does not count self-declared skills as verified', () => {
    const card = toDiscoveryCard(cand, consent(), skills)!;
    expect(card.skills[0].provenance).toBe('self_declared');
    expect(card.verifiedSkillCount).toBe(0);
  });
});

describe('explainable matching', () => {
  const v = { competencies: [{ skillId: 'iac', targetLevel: 3 as const, required: true }, { skillId: 'cicd', targetLevel: 2 as const, required: true }, { skillId: 'finops', targetLevel: 2 as const, required: false }] };
  it('never blends self-reported with verified coverage', () => {
    const m = explainMatch(v, [{ skillId: 'iac', level: 4, provenance: 'self_assessed' }, { skillId: 'cicd', level: 2, provenance: 'formally_assessed' }]);
    expect(m.requiredMetVerified).toBe(1);
    expect(m.requiredMetAny).toBe(2);
    expect(m.verifiedCoverage).toBe(0.5);
    expect(m.rows[0].status).toBe('met_self_reported');
  });
  it('explains gaps and missing skills, and always defers to a human', () => {
    const m = explainMatch(v, [{ skillId: 'iac', level: 1, provenance: 'evidence_validated' }]);
    expect(m.rows.map((r) => r.status)).toEqual(['below_level', 'not_recorded', 'not_recorded']);
    expect(m.summary).toMatch(/recruiter should review/i);
  });
});

describe('ATS pipeline rules', () => {
  it('rejection needs a reason and final outcomes cannot change', () => {
    expect(checkTransition('screening', 'rejected').ok).toBe(false);
    expect(checkTransition('screening', 'rejected', { reason: 'Required skills not met' }).ok).toBe(true);
    expect(checkTransition('hired', 'offer').ok).toBe(false);
  });
  it('hired only from offer; only candidates withdraw', () => {
    expect(checkTransition('interview', 'hired').ok).toBe(false);
    expect(checkTransition('offer', 'hired').ok).toBe(true);
    expect(checkTransition('screening', 'withdrawn').ok).toBe(false);
    expect(checkTransition('screening', 'withdrawn', { byCandidate: true }).ok).toBe(true);
    expect(nextStage('offer')).toBe('hired');
  });
  it('backward moves only one stage at a time', () => {
    expect(checkTransition('interview', 'assessment').ok).toBe(true);
    expect(checkTransition('interview', 'new').ok).toBe(false);
  });
});

describe('tenant isolation and permissions', () => {
  const employer: Principal = { userId: 'u1', role: 'employer_admin', organisationIds: ['org-lumen'] };
  const consultant: Principal = { userId: 'c1', role: 'consultant', organisationIds: [], assignedOrganisationIds: ['org-orbit'] };
  it('employers only see their own organisation', () => {
    expect(scoped(employer, APPLICATIONS).every((a) => a.organisationId === 'org-lumen')).toBe(true);
    expect(inOrgScope(employer, 'org-savanna')).toBe(false);
  });
  it('consultants only see assigned clients; candidates never use employer resources', () => {
    expect(inOrgScope(consultant, 'org-orbit')).toBe(true);
    expect(inOrgScope(consultant, 'org-lumen')).toBe(false);
    expect(inOrgScope({ userId: 'm', role: 'candidate', organisationIds: ['org-lumen'] }, 'org-lumen')).toBe(false);
  });
  it('interviewers and hiring managers cannot publish vacancies or search talent', () => {
    expect(canRecruit('interviewer', 'publish_vacancy')).toBe(false);
    expect(canRecruit('hiring_manager', 'publish_vacancy')).toBe(false);
    expect(canRecruit('interviewer', 'search_talent')).toBe(false);
    expect(canRecruit('recruiter', 'publish_vacancy')).toBe(true);
  });
});

describe('vacancies', () => {
  it('only published, unexpired vacancies are public, without internal fields', () => {
    const draft = VACANCIES.find((v) => v.status === 'draft')!;
    expect(isPublic(draft, '2026-12-15')).toBe(false);
    const pub = VACANCIES.find((v) => v.status === 'published')!;
    expect(isPublic(pub, '2026-12-15')).toBe(true);
    expect(isPublic(pub, '2099-01-01')).toBe(false);
    expect(toPublicVacancy(pub)).not.toHaveProperty('managed');
  });
  it('role templates reuse Talent Intelligence competencies', () => {
    const c = competenciesFromRole(roleById('cloud-engineer')!);
    expect(c.find((x) => x.skillId === 'iac')).toEqual({ skillId: 'iac', targetLevel: 3, required: true });
    expect(c.find((x) => x.skillId === 'finops')?.required).toBe(false);
  });
});
