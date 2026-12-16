/**
 * Platform analytics across ETEN Talent and Expervia Recruiter: sign-ups, skill verifications and hires.
 *
 * Pure, framework-free. The dashboard (features/admin/PlatformAnalyticsView) and the API route
 * (app/api/admin/analytics) both use these functions, so the numbers on screen and in the API agree.
 * Aggregates only: nothing here holds a member or candidate identity. Country cells below MIN_COHORT
 * are suppressed, as in the Talent Intelligence admin (PRD §12).
 */
import { MIN_COHORT } from './permissions';
import { recruitmentOutcomes, type OutcomeInput, type Outcomes } from './recruiter/journey';
import type { Organisation } from './recruiter/types';

export type MetricKey =
  | 'etenSignups' | 'verificationsRequested' | 'verificationsApproved' | 'verificationsChangesRequested' | 'discoveryOptIns'
  | 'recruiterCandidates' | 'employers' | 'vacanciesPublished' | 'applications' | 'hires' | 'hiresVerified';

export type MonthRow = { month: string } & Record<MetricKey, number>;
export type MarketCode = 'ng' | 'gh' | 'ke' | 'za' | 'gb' | 'other';
export type Product = 'eten' | 'recruiter';

export const MARKET_LABEL: Record<MarketCode, string> = { ng: 'Nigeria', gh: 'Ghana', ke: 'Kenya', za: 'South Africa', gb: 'United Kingdom', other: 'Other countries' };
export const MARKETS = Object.keys(MARKET_LABEL) as MarketCode[];

export const METRICS: Record<MetricKey, { label: string; product: Product; def: string }> = {
  etenSignups: { label: 'New ETEN members', product: 'eten', def: 'Accounts created on ETEN Talent in the month.' },
  verificationsRequested: { label: 'Verifications requested', product: 'eten', def: 'Formal assessments and evidence reviews members asked for.' },
  verificationsApproved: { label: 'Skills verified', product: 'eten', def: 'Assessments or evidence reviews an authorised assessor approved. Self-declared and self-assessed levels never count.' },
  verificationsChangesRequested: { label: 'Changes requested', product: 'eten', def: 'Assessor outcomes that asked the member for more evidence.' },
  discoveryOptIns: { label: 'Discovery opt-ins', product: 'eten', def: 'ETEN members who chose to let verified employers find them in Recruiter.' },
  recruiterCandidates: { label: 'New Recruiter candidates', product: 'recruiter', def: 'Candidate accounts created on Expervia Recruiter, including ETEN members joining it.' },
  employers: { label: 'Employers registered', product: 'recruiter', def: 'Organisations that completed Recruiter registration.' },
  vacanciesPublished: { label: 'Vacancies published', product: 'recruiter', def: 'Vacancies made public by verified employers.' },
  applications: { label: 'Applications', product: 'recruiter', def: 'Applications submitted to any vacancy, from any source.' },
  hires: { label: 'Hires', product: 'recruiter', def: 'Applications that reached Hired, which needs an accepted offer.' },
  hiresVerified: { label: 'Hires with verified skills', product: 'recruiter', def: 'Hires who met every required skill of the vacancy with verified evidence.' },
};
export const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

const zero = (): Record<MetricKey, number> => Object.fromEntries(METRIC_KEYS.map((k) => [k, 0])) as Record<MetricKey, number>;

/** Sum of every metric over the rows. */
export function totals(rows: MonthRow[]): Record<MetricKey, number> {
  const t = zero();
  for (const r of rows) for (const k of METRIC_KEYS) t[k] += r[k];
  return t;
}

/** The last `months` rows and the same number of rows before them (null when the history is too short). */
export function periods(rows: MonthRow[], months: number): { current: MonthRow[]; previous: MonthRow[] | null } {
  const sorted = [...rows].sort((a, b) => a.month.localeCompare(b.month));
  const current = sorted.slice(-months);
  const before = sorted.slice(0, Math.max(0, sorted.length - months));
  return { current, previous: before.length >= months ? before.slice(-months) : null };
}

/** Relative change. null when there is nothing to compare with (no earlier period, or it was zero). */
export const change = (current: number, previous: number | null | undefined): number | null =>
  previous === null || previous === undefined || previous === 0 ? null : (current - previous) / previous;

/** Splits a whole number across markets by share, using largest remainders so the parts add up to the total. */
export function apportion(total: number, shares: Record<MarketCode, number>): Record<MarketCode, number> {
  const raw = MARKETS.map((m) => ({ m, v: total * shares[m] }));
  const out = Object.fromEntries(raw.map(({ m, v }) => [m, Math.floor(v)])) as Record<MarketCode, number>;
  let left = total - MARKETS.reduce((s, m) => s + out[m], 0);
  for (const { m } of [...raw].sort((a, b) => (b.v % 1) - (a.v % 1))) { if (left <= 0) break; out[m] += 1; left -= 1; }
  return out;
}

/** Rows for one market (or all). Each month is apportioned separately so trends keep their shape. */
export function forMarket(rows: MonthRow[], market: MarketCode | 'all', shares: Record<MarketCode, number>): MonthRow[] {
  if (market === 'all') return rows;
  return rows.map((r) => ({ month: r.month, ...(Object.fromEntries(METRIC_KEYS.map((k) => [k, apportion(r[k], shares)[market]])) as Record<MetricKey, number>) }));
}

/** Small counts are hidden so that individuals in small markets cannot be singled out. */
export const suppressCell = (n: number): number | null => (n > 0 && n < MIN_COHORT ? null : n);

export interface Rates {
  /** Approved / (approved + changes requested). */
  verificationApproval: number | null;
  /** Hires / applications. */
  applicationToHire: number | null;
  /** Hires who met every required skill with verified evidence / hires. */
  verifiedHireShare: number | null;
  /** Skills verified per 100 new ETEN members. */
  verifiedPer100Members: number | null;
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : null);
export function rates(t: Record<MetricKey, number>): Rates {
  return {
    verificationApproval: ratio(t.verificationsApproved, t.verificationsApproved + t.verificationsChangesRequested),
    applicationToHire: ratio(t.hires, t.applications),
    verifiedHireShare: ratio(t.hiresVerified, t.hires),
    verifiedPer100Members: t.etenSignups ? (t.verificationsApproved / t.etenSignups) * 100 : null,
  };
}

export interface PlatformSummary {
  months: string[];
  market: MarketCode | 'all';
  current: Record<MetricKey, number>;
  previous: Record<MetricKey, number> | null;
  change: Record<MetricKey, number | null>;
  rates: Rates;
  series: MonthRow[];
  /** Totals by country for the period, with small cells suppressed (null). */
  byMarket: { market: MarketCode; values: Record<MetricKey, number | null> }[];
}

/**
 * `launched` gives each product's first month. A metric is only compared with the previous period when
 * that whole period comes after its product launched; otherwise a partial first period would show huge rises.
 */
export function summarise(rows: MonthRow[], o: { months: number; market: MarketCode | 'all'; shares: Record<MarketCode, number>; launched?: Partial<Record<Product, string>> }): PlatformSummary {
  const { current, previous } = periods(rows, o.months);
  const comparable = (k: MetricKey) => !!previous && previous[0].month >= (o.launched?.[METRICS[k].product] ?? '');
  const cur = totals(forMarket(current, o.market, o.shares));
  const prev = previous ? totals(forMarket(previous, o.market, o.shares)) : null;
  const allCur = totals(current);
  return {
    months: current.map((r) => r.month),
    market: o.market,
    current: cur,
    previous: prev,
    change: Object.fromEntries(METRIC_KEYS.map((k) => [k, comparable(k) ? change(cur[k], prev?.[k] ?? null) : null])) as Record<MetricKey, number | null>,
    rates: rates(cur),
    series: forMarket(current, o.market, o.shares),
    byMarket: MARKETS.map((m) => ({
      market: m,
      values: Object.fromEntries(METRIC_KEYS.map((k) => [k, suppressCell(apportion(allCur[k], o.shares)[m])])) as Record<MetricKey, number | null>,
    })),
  };
}

const csvCell = (c: string) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);

/** Monthly figures plus the by-country table as CSV. Aggregates only; suppressed cells are written as "<10". */
export function analyticsCsv(s: PlatformSummary, keys: MetricKey[] = METRIC_KEYS): string {
  const lines = [['Month', ...keys.map((k) => METRICS[k].label)]];
  for (const r of s.series) lines.push([r.month, ...keys.map((k) => String(r[k]))]);
  lines.push(['Total', ...keys.map((k) => String(s.current[k]))]);
  lines.push([]);
  lines.push(['Country (period total)', ...keys.map((k) => METRICS[k].label)]);
  for (const r of s.byMarket) lines.push([MARKET_LABEL[r.market], ...keys.map((k) => (r.values[k] === null ? `<${MIN_COHORT}` : String(r.values[k])))]);
  return lines.map((l) => l.map(csvCell).join(',')).join('\n');
}

/* ── Live Recruiter outcomes across every employer ──────────────────
 * Reuses the employer Outcomes page calculation (recruitmentOutcomes) on the whole pipeline, and
 * per organisation, so the admin view and each employer's own page always agree. */

export interface OrganisationOutcome { organisation: Organisation; vacancies: number; applications: number; hires: number; verifiedHires: number; medianDaysToHire: number | null }

export function platformOutcomes(x: OutcomeInput & { organisations: Organisation[] }): { all: Outcomes; perOrganisation: OrganisationOutcome[] } {
  const all = recruitmentOutcomes(x);
  const perOrganisation = x.organisations.map((organisation) => {
    const vacancies = x.vacancies.filter((v) => v.organisationId === organisation.id);
    const ids = new Set(vacancies.map((v) => v.id));
    const applications = x.applications.filter((a) => ids.has(a.vacancyId));
    const appIds = new Set(applications.map((a) => a.id));
    const o = recruitmentOutcomes({
      ...x, vacancies, applications,
      interviews: x.interviews.filter((i) => appIds.has(i.applicationId)),
      offers: x.offers.filter((f) => appIds.has(f.applicationId)),
      invitations: x.invitations.filter((i) => ids.has(i.vacancyId)),
    });
    return { organisation, vacancies: vacancies.length, applications: applications.length, hires: o.hires, verifiedHires: o.verifiedHires, medianDaysToHire: o.medianDaysToHire };
  });
  return { all, perOrganisation: perOrganisation.sort((a, b) => b.hires - a.hires || b.applications - a.applications) };
}
