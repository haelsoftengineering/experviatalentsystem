import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM build helper without type declarations
import { buildJobs, jobPostingLd, loadJobs, parseJob, renderJob, renderJobsIndex, salaryText } from '../scripts/content/jobs.mjs';

const ctx = { urls: { site: 'https://example.com/', recruiter: '' }, assets: '/assets/', year: 2026 };
const description = Array.from({ length: 90 }, (_, i) => `word${i}`).join(' ');
const fm = (extra: Record<string, string> = {}, body = description) => {
  const base: Record<string, string> = {
    title: 'Cloud Engineer', company: 'Acme Ltd', summary: 'Run our cloud.', posted: '2026-12-10', closes: '2027-01-31',
    employment_type: 'full_time', city: 'Lagos', country: 'NG', apply_url: 'https://acme.example/apply', ...extra,
  };
  const lines = Object.entries(base).filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n\n${body}\n`;
};
const ldOf = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]);

describe('Recruiter job pages (Google job search)', () => {
  it('builds a JobPosting with Google required and recommended fields', () => {
    const j = parseJob(fm({ salary_min: '900000', salary_max: '1400000', salary_currency: 'NGN', salary_period: 'month', region: 'Lagos State', experience_months: '24', education: 'bachelor_degree' }), 'recruiter/jobs/acme-cloud-engineer.md');
    const ld = jobPostingLd(j, 'https://example.com/recruiter/jobs/acme-cloud-engineer/');
    expect(ld).toMatchObject({
      '@type': 'JobPosting', title: 'Cloud Engineer', datePosted: '2026-12-10', validThrough: '2027-01-31T23:59:59Z', employmentType: 'FULL_TIME',
      hiringOrganization: { name: 'Acme Ltd' },
      jobLocation: { address: { addressLocality: 'Lagos', addressRegion: 'Lagos State', addressCountry: 'NG' } },
      baseSalary: { currency: 'NGN', value: { minValue: 900000, maxValue: 1400000, unitText: 'MONTH' } },
      experienceRequirements: { monthsOfExperience: 24 },
      educationRequirements: { credentialCategory: 'bachelor degree' },
      identifier: { value: 'acme-cloud-engineer' },
    });
    expect(ld.description).toContain('<p>word0');
    expect(salaryText(j.salary)).toBe('NGN 900,000 to NGN 1,400,000 per month');
  });

  it('marks fully remote jobs as TELECOMMUTE with applicant countries', () => {
    const j = parseJob(fm({ workplace: 'remote', city: '', country: '', remote_countries: 'NG, GH' }), 'recruiter/jobs/r.md');
    const ld = jobPostingLd(j, 'https://example.com/r/');
    expect(ld.jobLocationType).toBe('TELECOMMUTE');
    expect(ld.applicantLocationRequirements).toEqual([{ '@type': 'Country', name: 'Nigeria' }, { '@type': 'Country', name: 'Ghana' }]);
    expect(ld.jobLocation).toBeUndefined();
    expect(renderJob(j, ctx)).toContain('This job is 100% remote');
  });

  it('refuses postings Google would reject', () => {
    const w = 'recruiter/jobs/x.md';
    expect(() => parseJob(fm({}, 'Too short.'), w)).toThrow(/at least 80 words/);
    expect(() => parseJob(fm({ title: 'Cloud Engineer - NGN 900000' }), w)).toThrow(/job title only/);
    expect(() => parseJob(fm({ apply_url: '' }), w)).toThrow(/apply_url/);
    expect(() => parseJob(fm({ employment_type: 'gig' }), w)).toThrow(/employment_type/);
    expect(() => parseJob(fm({ country: 'Nigeria' }), w)).toThrow(/two-letter/);
    expect(() => parseJob(fm({ workplace: 'remote', city: '', country: '' }), w)).toThrow(/remote_countries/);
    expect(() => parseJob(fm({ closes: '2026-12-01' }), w)).toThrow(/before "posted"/);
    expect(() => parseJob(fm({ salary_min: '100' }), w)).toThrow(/salary_currency/);
  });

  it('leaves out drafts and closed vacancies, and lists only vacancies in the sitemap', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'jobs-'));
    await writeFile(path.join(dir, 'open-role.md'), fm());
    await writeFile(path.join(dir, 'closed-role.md'), fm({ posted: '2026-11-01', closes: '2026-12-01' }));
    await writeFile(path.join(dir, 'draft-role.md'), fm({ draft: 'true' }));
    await writeFile(path.join(dir, 'README.md'), '# not a job');
    const { open, closed } = await loadJobs(dir, { today: '2026-12-16' });
    expect(open.map((j: { slug: string }) => j.slug)).toEqual(['open-role']);
    expect(closed.map((j: { slug: string }) => j.slug)).toEqual(['closed-role']);
    const built = buildJobs(open, ctx);
    expect(built.files.map((f: { file: string }) => f.file)).toEqual(['recruiter/jobs/index.html', 'recruiter/jobs/open-role/index.html']);
    expect(built.sitemap).toEqual([{ loc: 'https://example.com/recruiter/jobs/open-role/', lastmod: '2026-12-10' }]);
  });

  it('shows everything in the markup on the page, and keeps JobPosting off the list page', () => {
    const j = parseJob(fm({ salary_min: '500000', salary_currency: 'NGN', salary_period: 'month' }), 'recruiter/jobs/acme-cloud-engineer.md');
    const html = renderJob(j, ctx);
    expect(html).toContain('<link rel="canonical" href="https://example.com/recruiter/jobs/acme-cloud-engineer/">');
    expect(html).toContain('From NGN 500,000 per month');
    expect(html).toContain('31 January 2027');
    expect(html).toContain('href="https://acme.example/apply"');
    expect(ldOf(html)['@graph'][0]['@type']).toBe('JobPosting');
    const list = renderJobsIndex([j], ctx);
    expect(list).not.toContain('JobPosting');
    expect(list).toContain('href="/recruiter/jobs/acme-cloud-engineer/"');
    expect(renderJobsIndex([], ctx)).toContain('<meta name="robots" content="noindex">');
  });
});
