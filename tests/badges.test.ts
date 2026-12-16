import { describe, expect, it } from 'vitest';
import {
  badgeEligibility, badgeState, credentialId, eligibilityFor, isBadgeId, linkedInAddToProfileUrl, linkedInShareUrl, newBadgeId, type SkillBadge,
} from '@/domain/badges';
import { skillStanding } from '@/domain/proficiency';
import { ASSESSMENTS, PROFILE, SKILLS_DECLARED } from '@/data/sampleMember';
import { badgeService, type KeyValueStore, type MemberRecord } from '@/server/badges/service';
import { handleBadgeRequest } from '@/server/badges/http';
import { badgeSvg } from '@/lib/badgeArt';
import type { AssessmentRecord } from '@/domain/types';

const memStore = (): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, get: async (k) => data.get(k) ?? null, put: async (k, v) => { data.set(k, v); } };
};
let seq = 0;
const rnd = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 7 + seq++) % 256);

function setup(assessments: AssessmentRecord[] = ASSESSMENTS) {
  const record: MemberRecord = { name: PROFILE.name, skills: SKILLS_DECLARED, assessments };
  const kv = memStore();
  const svc = badgeService({ kv, records: { getMember: async (id) => (id === PROFILE.memberId ? record : null) }, random: rnd, now: () => new Date('2026-12-16T10:00:00Z') });
  return { kv, svc, record };
}

describe('badge eligibility', () => {
  it('allows approved structured assessments and approved evidence reviews', () => {
    expect(eligibilityFor('cloud-fundamentals', SKILLS_DECLARED, ASSESSMENTS).eligible).toBe(true); // as-101 formally assessed
    expect(eligibilityFor('identity-dir', SKILLS_DECLARED, ASSESSMENTS).eligible).toBe(true); // as-102 evidence validated
  });
  it('refuses self-assessed, self-declared and pending results', () => {
    expect(eligibilityFor('cloud-networking', SKILLS_DECLARED, ASSESSMENTS)).toMatchObject({ eligible: false, reason: expect.stringMatching(/Self-assessed/) });
    expect(eligibilityFor('linux', SKILLS_DECLARED, ASSESSMENTS)).toMatchObject({ eligible: false, reason: expect.stringMatching(/Self-declared/) });
    // cloud-compute has an evidence review (e.g. a GitHub project) that no assessor has approved yet.
    expect(eligibilityFor('cloud-compute', SKILLS_DECLARED, ASSESSMENTS)).toMatchObject({ eligible: false, reason: expect.stringMatching(/review is in progress/) });
  });
  it('refuses evidence that came back with changes requested', () => {
    const recs: AssessmentRecord[] = [{ ...ASSESSMENTS[1], id: 'x', skillId: 'git', status: 'changes_requested' }];
    expect(badgeEligibility(skillStanding('git', SKILLS_DECLARED, recs)).eligible).toBe(false);
  });
});

describe('badge ids and LinkedIn links', () => {
  it('makes 16-symbol URL-safe ids and readable credential ids', () => {
    const id = newBadgeId((n) => crypto.getRandomValues(new Uint8Array(n)));
    expect(isBadgeId(id)).toBe(true);
    expect(isBadgeId('../../etc/passwd')).toBe(false);
    expect(credentialId('abcdefghijkmnpqr')).toBe('ETEN-ABCD-EFGH-IJKM-NPQR');
  });
  it('builds an Add-to-profile link with the verification URL and credential ID', () => {
    const b = { id: 'abcdefghijkmnpqr', skillName: 'Cloud Fundamentals', level: 3, verifiedAt: '2026-09-21' } as SkillBadge;
    const u = new URL(linkedInAddToProfileUrl(b, 'https://x.test/verify/abcdefghijkmnpqr'));
    expect(u.origin + u.pathname).toBe('https://www.linkedin.com/profile/add');
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      startTask: 'CERTIFICATION_NAME', organizationName: 'Expervia Technologies', issueYear: '2026', issueMonth: '9',
      certUrl: 'https://x.test/verify/abcdefghijkmnpqr', certId: 'ETEN-ABCD-EFGH-IJKM-NPQR',
    });
    expect(u.searchParams.get('name')).toContain('Cloud Fundamentals');
    expect(new URL(linkedInAddToProfileUrl(b, 'https://x.test/v', '12345')).searchParams.get('organizationId')).toBe('12345');
    expect(linkedInShareUrl('https://x.test/verify/a b')).toBe('https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fx.test%2Fverify%2Fa%20b');
  });
});

describe('badge service', () => {
  it('issues only from the server-side record and reuses the badge when shared again', async () => {
    const { svc } = setup();
    const r1 = await svc.share(PROFILE.memberId, 'cloud-fundamentals');
    expect(r1).toMatchObject({ ok: true, created: true, badge: { level: 3, provenance: 'formally_assessed', assessmentId: 'as-101', holderName: PROFILE.name, state: 'valid' } });
    const r2 = await svc.share(PROFILE.memberId, 'cloud-fundamentals');
    expect(r2.ok && r2.badge.id).toBe(r1.ok && r1.badge.id);
    expect(r2).toMatchObject({ created: false });
    expect(await svc.share(PROFILE.memberId, 'cloud-networking')).toMatchObject({ ok: false, status: 409 });
    expect(await svc.share(PROFILE.memberId, 'not-a-skill')).toMatchObject({ ok: false, status: 400 });
    expect(await svc.share('ETEN-999999', 'cloud-fundamentals')).toMatchObject({ ok: false, status: 404 });
    expect(await svc.listForMember(PROFILE.memberId)).toHaveLength(1);
  });

  it('withdraws, hides details while withdrawn, and keeps the same link when re-shared', async () => {
    const { svc } = setup();
    const r = await svc.share(PROFILE.memberId, 'identity-dir');
    if (!r.ok) throw new Error('share failed');
    expect(await svc.withdraw('ETEN-999999', r.badge.id)).toBeNull(); // another member can't touch it
    expect((await svc.withdraw(PROFILE.memberId, r.badge.id))?.state).toBe('withdrawn');
    expect(await svc.verify(r.badge.id)).toEqual({ state: 'withdrawn' });
    const again = await svc.share(PROFILE.memberId, 'identity-dir');
    expect(again.ok && again.badge.id).toBe(r.badge.id);
    expect((await svc.verify(r.badge.id))?.state).toBe('valid');
  });

  it('reports a badge as superseded or no longer verified when the record changes', async () => {
    const { svc, record } = setup([...ASSESSMENTS]);
    const r = await svc.share(PROFILE.memberId, 'cloud-iam');
    if (!r.ok) throw new Error('share failed');
    record.assessments = [{ ...ASSESSMENTS[3], id: 'as-200', level: 3, submittedAt: '2026-12-01', decidedAt: '2026-12-10' }, ...record.assessments];
    expect((await svc.verify(r.badge.id))?.state).toBe('superseded');
    record.assessments = record.assessments.filter((a) => a.id !== 'as-104');
    expect((await svc.verify(r.badge.id))?.state).toBe('no_longer_verified');
    expect(badgeState({ ...r.badge, status: 'withdrawn' }, record.skills, record.assessments)).toBe('withdrawn');
  });
});

describe('badge HTTP routes', () => {
  const origin = 'https://talent.example';
  const req = (path: string, init?: RequestInit) => new Request(origin + path, init);

  it('shares through the API and serves a public page with LinkedIn preview tags and no private details', async () => {
    const { svc } = setup();
    const opts = { service: svc, memberId: PROFILE.memberId };
    const res = await handleBadgeRequest(req('/api/badges', { method: 'POST', body: JSON.stringify({ skillId: 'identity-dir' }), headers: { Origin: origin } }), opts);
    expect(res.status).toBe(201);
    const { badge } = await res.json() as { badge: { id: string; links: Record<string, string> } };
    expect(badge.links.verify).toBe(`${origin}/verify/${badge.id}`);
    expect(badge.links.linkedInAddToProfile).toContain('linkedin.com/profile/add');

    const page = await handleBadgeRequest(req(`/verify/${badge.id}`), { service: svc, memberId: null });
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain('<meta property="og:image" content="https://talent.example/badges/og-l3-validated.jpg">');
    expect(html).toContain('Adaeze Okafor');
    expect(html).toContain('Evidence-validated');
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).not.toContain('F. Mohammed'); // assessor name stays private
    expect(html).not.toContain('Onboarding automation project'); // assessor feedback stays private
    expect(html).not.toContain(PROFILE.memberId);

    const svg = await handleBadgeRequest(req(`/verify/${badge.id}/badge.svg`), { service: svc, memberId: null });
    expect(svg.headers.get('Content-Type')).toBe('image/svg+xml');

    // Withdraw: the page stays up but shows nothing about the holder.
    expect((await handleBadgeRequest(req(`/api/badges/${badge.id}`, { method: 'DELETE' }), opts)).status).toBe(200);
    const gone = await (await handleBadgeRequest(req(`/verify/${badge.id}`), { service: svc, memberId: null })).text();
    expect(gone).toContain('No longer shared');
    expect(gone).not.toContain('Adaeze');
    expect((await handleBadgeRequest(req(`/verify/${badge.id}/badge.svg`), { service: svc, memberId: null })).status).toBe(404);
  });

  it('fails closed without a session, refuses cross-site changes and 404s unknown badges', async () => {
    const { svc } = setup();
    expect((await handleBadgeRequest(req('/api/badges'), { service: svc, memberId: null })).status).toBe(401);
    expect((await handleBadgeRequest(req('/api/badges', { method: 'POST', body: '{"skillId":"identity-dir"}', headers: { Origin: 'https://evil.example' } }), { service: svc, memberId: PROFILE.memberId })).status).toBe(403);
    expect((await handleBadgeRequest(req('/verify/abcdefghijkmnpqr'), { service: svc, memberId: null })).status).toBe(404);
    expect((await handleBadgeRequest(req('/verify/<script>'), { service: svc, memberId: null })).status).toBe(404);
    expect((await handleBadgeRequest(req('/api/badges'), { service: null, memberId: PROFILE.memberId })).status).toBe(503);
  });
});

describe('badge artwork', () => {
  it('escapes member-supplied text', () => {
    const svg = badgeSvg({ id: 'abcdefghijkmnpqr', skillName: 'A <b> & "c"', level: 2, provenance: 'formally_assessed', holderName: '<script>x</script>', verifiedAt: '2026-01-02' });
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;');
  });
});
