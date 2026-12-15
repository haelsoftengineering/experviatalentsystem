import { NextResponse } from 'next/server';
import { VACANCIES } from '@/data/recruiter/sample';
import { isPublic, toPublicVacancy } from '@/domain/recruiter/vacancy';

/**
 * GET /api/recruiter/vacancies — public. Published, unexpired vacancies only, without internal fields.
 * INTEGRATION: read from rc_vacancy via VacancyService.listPublic().
 */
export async function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const items = VACANCIES.filter((v) => isPublic(v, today)).map(toPublicVacancy);
  return NextResponse.json({ items, sample: true }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
