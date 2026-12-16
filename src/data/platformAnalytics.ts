/**
 * SAMPLE monthly figures for the Expervia platform analytics dashboard (ETEN Talent + Expervia Recruiter).
 * Illustrative numbers only: not ETEN or Recruiter performance data, and not targets.
 * In production a nightly job computes these from source records (ETEN members, SkillAssessment,
 * rc_organisation, rc_vacancy, rc_application, rc_stage_event) and the dashboard reads the result
 * through GET /api/admin/analytics. Months are complete calendar months; the current month is left out
 * so that periods compare fairly.
 */
import type { MarketCode, MetricKey, MonthRow } from '@/domain/platformAnalytics';

export const PLATFORM_FRESHNESS = { generatedAt: '2026-12-15T06:00:00Z', lastMonth: '2026-11', source: 'Nightly aggregate job (sample)' };

/** Expervia Recruiter opened to pilot employers in May 2026, so its figures start then. */
export const RECRUITER_PILOT_START = '2026-05';
export const PRODUCT_LAUNCH = { recruiter: RECRUITER_PILOT_START };

const MONTHS = ['2024-12', '2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11',
  '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

const _ = 0;
const SERIES: Record<MetricKey, number[]> = {
  etenSignups:                   [67, 72, 81, 79, 84, 90, 89, 99, 107, 115, 109, 119, 121, 143, 148, 141, 173, 182, 183, 192, 188, 193, 222, 217],
  verificationsRequested:        [12, 13, 14, 15, 16, 19, 17, 20, 21, 23, 21, 22, 27, 31, 31, 29, 32, 33, 34, 33, 39, 37, 47, 41],
  verificationsApproved:         [9, 10, 10, 10, 12, 14, 13, 14, 14, 17, 16, 15, 19, 22, 23, 21, 22, 23, 23, 23, 29, 26, 34, 29],
  verificationsChangesRequested: [2, 2, 2, 3, 2, 3, 3, 3, 4, 4, 3, 4, 4, 5, 6, 5, 5, 7, 5, 5, 7, 6, 7, 6],
  discoveryOptIns:               [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 57, 50, 57, 59, 60, 62, 66],
  recruiterCandidates:           [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 37, 46, 48, 59, 64, 73, 91],
  employers:                     [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 6, 7, 9, 7, 8, 12, 13],
  vacanciesPublished:            [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 8, 9, 13, 15, 14, 20, 22],
  applications:                  [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 87, 89, 153, 144, 127, 196, 227],
  hires:                         [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 3, 6, 6, 6, 7, 9],
  hiresVerified:                 [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 2, 4, 4, 4, 5, 6],
};

export const PLATFORM_MONTHS: MonthRow[] = MONTHS.map((month, i) => ({
  month,
  ...(Object.fromEntries(Object.entries(SERIES).map(([k, v]) => [k, v[i]])) as Record<MetricKey, number>),
}));

/** Share of each metric by member or employer country (sample). Rows sum to 1. */
export const MARKET_SHARE: Record<MarketCode, number> = { ng: 0.52, gh: 0.14, ke: 0.13, za: 0.09, gb: 0.07, other: 0.05 };
