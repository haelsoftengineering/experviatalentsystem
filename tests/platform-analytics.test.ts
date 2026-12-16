import { describe, expect, it } from 'vitest';
import {
  analyticsCsv, apportion, change, forMarket, METRIC_KEYS, periods, platformOutcomes, rates, summarise, suppressCell, totals,
} from '@/domain/platformAnalytics';
import { recruitmentOutcomes } from '@/domain/recruiter/journey';
import { MARKET_SHARE, PLATFORM_MONTHS } from '@/data/platformAnalytics';
import * as seed from '@/data/recruiter/sample';
import * as J from '@/data/recruiter/journeySample';

const evidence = (id: string) => seed.CANDIDATE_SKILLS[id] ?? J.JOURNEY_SKILLS[id] ?? [];

describe('platform analytics: periods and change', () => {
  it('takes the last N complete months and the N before them', () => {
    const { current, previous } = periods(PLATFORM_MONTHS, 3);
    expect(current.map((r) => r.month)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(previous!.map((r) => r.month)).toEqual(['2026-06', '2026-07', '2026-08']);
  });
  it('has no comparison when history is too short', () => {
    expect(periods(PLATFORM_MONTHS.slice(-10), 6).previous).toBeNull();
  });
  it('reports no change against zero or a missing period instead of infinity', () => {
    expect(change(10, 0)).toBeNull();
    expect(change(10, null)).toBeNull();
    expect(change(15, 10)).toBeCloseTo(0.5);
  });
  it('sample data is internally consistent', () => {
    for (const r of PLATFORM_MONTHS) {
      expect(r.hiresVerified).toBeLessThanOrEqual(r.hires);
      expect(r.verificationsApproved + r.verificationsChangesRequested).toBeLessThanOrEqual(r.verificationsRequested);
      expect(r.hires).toBeLessThanOrEqual(r.applications);
    }
    expect(Object.values(MARKET_SHARE).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});

describe('platform analytics: countries and privacy', () => {
  it('splits a total across countries so the parts add up exactly', () => {
    for (const n of [0, 1, 7, 99, 1234]) expect(Object.values(apportion(n, MARKET_SHARE)).reduce((a, b) => a + b, 0)).toBe(n);
  });
  it('hides country cells under 10 but keeps zero', () => {
    expect(suppressCell(9)).toBeNull();
    expect(suppressCell(10)).toBe(10);
    expect(suppressCell(0)).toBe(0);
  });
  it('a single-country view never exceeds the all-country figure', () => {
    const all = totals(PLATFORM_MONTHS);
    const ng = totals(forMarket(PLATFORM_MONTHS, 'ng', MARKET_SHARE));
    for (const k of METRIC_KEYS) expect(ng[k]).toBeLessThanOrEqual(all[k]);
  });
  it('the CSV has no suppressed number leaking through', () => {
    const s = summarise(PLATFORM_MONTHS, { months: 3, market: 'all', shares: MARKET_SHARE });
    const csv = analyticsCsv(s);
    expect(csv).toContain('<10');
    const gb = s.byMarket.find((r) => r.market === 'gb')!;
    expect(gb.values.hires).toBeNull();
    expect(csv.split('\n')[0]).toMatch(/^Month,New ETEN members/);
  });
});

describe('platform analytics: summary and rates', () => {
  it('summarises a period with rates', () => {
    const s = summarise(PLATFORM_MONTHS, { months: 6, market: 'all', shares: MARKET_SHARE });
    expect(s.months).toHaveLength(6);
    expect(s.current.etenSignups).toBe(s.series.reduce((t, r) => t + r.etenSignups, 0));
    expect(s.change.etenSignups).not.toBeNull();
    // Recruiter opened in May 2026, so a 6-month window before June has no Recruiter comparison.
    expect(s.change.hires).toBeNull();
    expect(s.rates.verifiedHireShare).toBeGreaterThan(0);
    expect(s.rates.verifiedHireShare).toBeLessThanOrEqual(1);
  });
  it('does not compare a product with a period before it launched', () => {
    const launched = { recruiter: '2026-05' };
    const six = summarise(PLATFORM_MONTHS, { months: 6, market: 'all', shares: MARKET_SHARE, launched });
    expect(six.change.recruiterCandidates).toBeNull(); // previous period starts Dec 2025, before launch
    expect(six.change.etenSignups).not.toBeNull();
    const three = summarise(PLATFORM_MONTHS, { months: 3, market: 'all', shares: MARKET_SHARE, launched });
    expect(three.change.recruiterCandidates).not.toBeNull(); // Jun-Aug vs Sep-Nov, both after launch
  });
  it('rates are null rather than divide by zero', () => {
    const r = rates(totals([]));
    expect(r.verificationApproval).toBeNull();
    expect(r.applicationToHire).toBeNull();
    expect(r.verifiedPer100Members).toBeNull();
  });
});

describe('platform analytics: live Recruiter outcomes reuse the employer calculation', () => {
  const input = {
    organisations: seed.ORGANISATIONS,
    vacancies: [...seed.VACANCIES, ...J.JOURNEY_VACANCIES], applications: [...seed.APPLICATIONS, ...J.JOURNEY_APPLICATIONS],
    stageEvents: [...seed.STAGE_EVENTS, ...J.JOURNEY_STAGE_EVENTS], interviews: [...seed.INTERVIEWS, ...J.JOURNEY_INTERVIEWS],
    offers: J.JOURNEY_OFFERS, invitations: J.JOURNEY_INVITATIONS, evidence, today: '2026-12-15',
  };
  it('platform totals equal the sum of each employer', () => {
    const { all, perOrganisation } = platformOutcomes(input);
    expect(all).toEqual(recruitmentOutcomes(input));
    expect(perOrganisation.reduce((t, r) => t + r.hires, 0)).toBe(all.hires);
    expect(perOrganisation.reduce((t, r) => t + r.applications, 0)).toBe(all.funnel.applied);
    expect(all.hires).toBeGreaterThan(0);
  });
  it("one employer's row matches that employer's own Outcomes page", () => {
    const lumen = platformOutcomes(input).perOrganisation.find((r) => r.organisation.id === seed.DEMO_ORG_ID)!;
    const ids = new Set(input.vacancies.filter((v) => v.organisationId === seed.DEMO_ORG_ID).map((v) => v.id));
    const apps = input.applications.filter((a) => ids.has(a.vacancyId));
    const appIds = new Set(apps.map((a) => a.id));
    const own = recruitmentOutcomes({ ...input, vacancies: input.vacancies.filter((v) => ids.has(v.id)), applications: apps,
      interviews: input.interviews.filter((i) => appIds.has(i.applicationId)), offers: input.offers.filter((o) => appIds.has(o.applicationId)),
      invitations: input.invitations.filter((i) => ids.has(i.vacancyId)) });
    expect(lumen.hires).toBe(own.hires);
    expect(lumen.medianDaysToHire).toBe(own.medianDaysToHire);
  });
});
