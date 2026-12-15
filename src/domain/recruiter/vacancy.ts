/** Vacancy rules shared by the public site, the employer workspace and the API. */
import type { CareerRole } from '../types';
import type { Vacancy, VacancyCompetency } from './types';

/** Only published, unexpired vacancies are ever public (Master prompt §6, §10). */
export const isPublic = (v: Vacancy, today: string) => v.status === 'published' && (!v.closesAt || v.closesAt >= today);

/** Public projection: no internal fields (managed flag, template IDs, notes). */
export const toPublicVacancy = (v: Vacancy) => {
  const { managed: _m, roleTemplateId: _r, createdAt: _c, ...rest } = v;
  return rest;
};

/**
 * Start a vacancy from a Talent Intelligence role template: the same competency framework
 * members plan against. Core competencies become required; supporting ones become preferred.
 */
export const competenciesFromRole = (role: CareerRole): VacancyCompetency[] =>
  role.competencies.map((c) => ({ skillId: c.skillId, targetLevel: c.requiredLevel, required: c.importance === 'core' }));

export const ARRANGEMENT_LABEL = { onsite: 'On-site', hybrid: 'Hybrid', remote: 'Remote' } as const;
export const EMPLOYMENT_LABEL = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship' } as const;

export const fmtSalary = (s: Vacancy['salary']) => {
  if (!s) return 'Not disclosed';
  const f = (n: number) => (s.currency === 'NGN' ? `₦${(n / 1000).toLocaleString('en-GB')}k` : `$${n.toLocaleString('en-GB')}`);
  return `${f(s.min)} – ${f(s.max)} / ${s.period}`;
};
