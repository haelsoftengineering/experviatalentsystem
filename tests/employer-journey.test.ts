import { describe, expect, it } from 'vitest';
import {
  canPublishOrInvite, competencyWarnings, furthestStep, journeyStatus, offerChecks, outcomesCsv, recruitmentOutcomes,
  registrationIssues, scorecardIssues, summariseScorecards, talentPool, type RegistrationDraft,
} from '@/domain/recruiter/journey';
import { CANDIDATES, CANDIDATE_SKILLS, CONSENTS, ORGANISATIONS, VACANCIES, APPLICATIONS, STAGE_EVENTS } from '@/data/recruiter/sample';
import * as J from '@/data/recruiter/journeySample';
import { scoped, type Principal } from '@/domain/recruiter/permissions';
import type { Scorecard, VacancyCompetency } from '@/domain/recruiter/types';

const draft = (p: Partial<RegistrationDraft> = {}): RegistrationDraft => ({
  name: 'Kora Health', industry: 'Healthcare', sizeBand: '51-200', location: 'Lagos', website: '', adminName: 'Ife Bello',
  adminEmail: 'ife@korahealth.ng', adminTitle: 'Head of People', agreements: { genuineRoles: true, jobRelated: true, consent: true }, ...p,
});
const evidence = (id: string) => CANDIDATE_SKILLS[id] ?? J.JOURNEY_SKILLS[id] ?? [];

describe('1. registering an organisation', () => {
  it('accepts a complete registration with a work email', () => {
    expect(registrationIssues(draft())).toEqual({});
  });
  it('requires a work email, all three commitments and a unique name', () => {
    expect(registrationIssues(draft({ adminEmail: 'ife@gmail.com' })).adminEmail).toMatch(/work email/);
    expect(registrationIssues(draft({ agreements: { genuineRoles: true, jobRelated: false, consent: true } })).agreements).toBeDefined();
    expect(registrationIssues(draft({ name: 'lumen ledger' }), ORGANISATIONS.map((o) => o.name)).name).toMatch(/already registered/);
  });
  it('only verified organisations can publish jobs or contact candidates', () => {
    expect(canPublishOrInvite({ verification: 'pending' })).toBe(false);
    expect(canPublishOrInvite({ verification: 'verified' })).toBe(true);
  });
});

describe('3–4. competencies and the consenting talent pool', () => {
  const cloud = VACANCIES.find((v) => v.id === 'v-cloud-eng')!;
  it('counts only people who opted in to discovery', () => {
    const pool = talentPool(cloud.competencies, CANDIDATES, CONSENTS, evidence);
    const optedIn = CONSENTS.filter((c) => c.status === 'opted_in' && c.availability !== 'not_looking').length;
    expect(pool.consenting).toBe(optedIn);
    // Nobody can be counted without consent, even with a perfect skills record.
    expect(talentPool(cloud.competencies, CANDIDATES, [], evidence)).toEqual({ consenting: 0, allRequiredVerified: 0, allRequiredAny: 0, closeFit: 0 });
  });
  it('keeps verified fits apart from self-reported ones', () => {
    const pool = talentPool(cloud.competencies, CANDIDATES, CONSENTS, evidence);
    expect(pool.allRequiredVerified).toBeLessThanOrEqual(pool.allRequiredAny);
    expect(pool.allRequiredAny).toBeLessThanOrEqual(pool.closeFit);
  });
  it('warns, but does not block, on unrealistic requirements', () => {
    const allExpert: VacancyCompetency[] = ['a', 'b', 'c'].map((skillId) => ({ skillId, targetLevel: 4, required: true }));
    expect(competencyWarnings(allExpert).some((w) => /Expert/.test(w))).toBe(true);
    expect(competencyWarnings([]).some((w) => /at least one/.test(w))).toBe(true);
  });
});

describe('7. interviews and scorecards', () => {
  const v = J.JOURNEY_VACANCIES[0];
  it('needs every required skill rated and a job-related note', () => {
    expect(scorecardIssues({ interviewer: 'Femi', ratings: [{ skillId: 'service-desk', rating: 3 }], notes: 'Good answers on SLAs' }, v.competencies)).toMatch(/every required/);
    const ratings = v.competencies.filter((c) => c.required).map((c) => ({ skillId: c.skillId, rating: 3 as const }));
    expect(scorecardIssues({ interviewer: 'Femi', ratings, notes: 'ok' }, v.competencies)).toMatch(/note/);
    expect(scorecardIssues({ interviewer: 'Femi', ratings, notes: 'Ran an access review end to end.' }, v.competencies)).toBeNull();
  });
  it('summarises ratings and flags a split panel', () => {
    const cards: Scorecard[] = [
      { interviewer: 'A', ratings: [{ skillId: 'x', rating: 4 }], recommendation: 'strong_yes', notes: '', submittedAt: '' },
      { interviewer: 'B', ratings: [{ skillId: 'x', rating: 2 }], recommendation: 'no', notes: '', submittedAt: '' },
    ];
    const s = summariseScorecards(cards);
    expect(s.bySkill.x).toBe(3);
    expect(s.split).toBe(true);
    expect(summariseScorecards([]).average).toBeNull();
  });
});

describe('8. hiring decisions', () => {
  it('needs a reason and no open offer; warns when there is no interview evidence', () => {
    expect(offerChecks({ stage: 'final_review' }, [], 'short').blocking.length).toBeGreaterThan(0);
    expect(offerChecks({ stage: 'offer' }, [], 'A clear, job-related reason').blocking[0]).toMatch(/open offer/);
    const ok = offerChecks({ stage: 'final_review' }, [], 'Met every required skill with verified evidence');
    expect(ok.blocking).toEqual([]);
    expect(ok.warnings[0]).toMatch(/No completed interview/);
  });
});

describe('9. recruitment outcomes', () => {
  const lumen: Principal = { userId: 'u', role: 'employer_admin', organisationIds: ['org-lumen'] };
  const vacancies = scoped(lumen, [...VACANCIES, ...J.JOURNEY_VACANCIES]);
  const applications = scoped(lumen, [...APPLICATIONS, ...J.JOURNEY_APPLICATIONS]);
  const o = recruitmentOutcomes({
    vacancies, applications, stageEvents: [...STAGE_EVENTS, ...J.JOURNEY_STAGE_EVENTS], interviews: J.JOURNEY_INTERVIEWS,
    offers: J.JOURNEY_OFFERS, invitations: J.JOURNEY_INVITATIONS, evidence, today: '2026-12-15',
  });
  it('counts the funnel from stage history, including people who were later rejected', () => {
    expect(o.funnel.applied).toBe(applications.length);
    expect(o.funnel.hired).toBe(1);
    expect(o.funnel.offered).toBe(2); // the hire and the declined offer
    expect(furthestStep(J.JOURNEY_APPLICATIONS[1], J.JOURNEY_STAGE_EVENTS, [], [])).toBe('interviewed'); // rejected after interview
    expect(o.funnel.applied).toBeGreaterThanOrEqual(o.funnel.reviewed);
  });
  it('reports time to hire, offer and invitation acceptance, sources and rejection reasons', () => {
    expect(o.medianDaysToHire).toBe(25); // 9 Oct → 3 Nov
    expect(o.offerAcceptance).toMatchObject({ accepted: 1, declined: 1, rate: 0.5 });
    expect(o.invitations.sent).toBe(J.JOURNEY_INVITATIONS.length);
    expect(o.bySource.find((s) => s.source === 'eten_invitation')?.hires).toBe(1);
    expect(o.rejectionReasons.map((r) => r.reason)).toContain('Another candidate was a closer fit');
    expect(o.verifiedHires).toBe(1);
  });
  it('stays inside one organisation and exports no candidate names', () => {
    expect(o.perVacancy.every((r) => r.vacancy.organisationId === 'org-lumen')).toBe(true);
    const csv = outcomesCsv(o);
    expect(csv.split('\n')[0]).toMatch(/^Vacancy,Status/);
    for (const c of [...CANDIDATES, ...J.JOURNEY_CANDIDATES]) expect(csv).not.toContain(c.name);
  });
});

describe('the journey checklist', () => {
  it('starts with only registration done for a new organisation', () => {
    const st = journeyStatus({ organisation: ORGANISATIONS[0], vacancies: [], applications: [], invitations: [], interviews: [], decisions: [], marks: [] });
    expect(Object.entries(st).filter(([, v]) => v).map(([k]) => k)).toEqual(['register']);
  });
  it('a draft with required skills completes the first three steps', () => {
    const v = { ...VACANCIES[0], status: 'draft' as const };
    const st = journeyStatus({ organisation: ORGANISATIONS[0], vacancies: [v], applications: [], invitations: [], interviews: [], decisions: [], marks: ['search'] });
    expect([st.register, st.vacancy, st.competencies, st.search, st.invite]).toEqual([true, true, true, true, false]);
  });
});
