'use client';
/**
 * Candidate dashboard. The candidate is the SAME person and record as in ETEN Talent Intelligence:
 * profile and skills are read from the shared TI store; Recruiter adds applications, invitations and consent.
 */
import { useState } from 'react';
import { Icon } from '@/components/icons';
import { Card, PageHead, Stat, ProvenanceBadge, LevelMeter, ProvenanceLegend, Empty } from '@/components/ui';
import { AppLink } from '@/lib/nav';
import { RR, useEcosystem } from '@/lib/recruiterNav';
import { useStore } from '@/state/store';
import { useRecruiter, useSkillEvidence, RC_TODAY } from '@/state/recruiterStore';
import { isDiscoverable, SCOPE_FIELDS, NEVER_SHARED, GITHUB_SHARED, AVAILABILITY_LABEL, CONSENT_VERSION, toDiscoveryCard } from '@/domain/recruiter/consent';
import { explainMatch } from '@/domain/recruiter/matching';
import { isPublic } from '@/domain/recruiter/vacancy';
import { isVerified } from '@/domain/proficiency';
import { roleById } from '@/data/taxonomy';
import { PROGRAMMES } from '@/data/catalogue';
import { ETEN_MEMBER_ID, CANDIDATES } from '@/data/recruiter/sample';
import type { DiscoveryConsent } from '@/domain/recruiter/types';
import { MatchPanel, OrgBadge, RequireWorkspace, SampleTag, StagePill, VacancyMeta, orgById, skillName } from './common';
import { JobCard } from './PublicViews';

const ME = ETEN_MEMBER_ID;

export function CandidateOverviewView() { return <RequireWorkspace ws="candidate"><Overview /></RequireWorkspace>; }
function Overview() {
  const { s } = useRecruiter();
  const { s: ti } = useStore();
  const ev = useSkillEvidence()(ME);
  const consent = s.consents.find((c) => c.candidateId === ME);
  const apps = s.applications.filter((a) => a.candidateId === ME);
  const invites = s.invitations.filter((i) => i.candidateId === ME && i.status === 'sent');
  const verified = ev.filter((k) => isVerified(k.provenance)).length;
  const target = roleById(ti.profile.targetRoleId);
  const jobs = s.vacancies.filter((v) => isPublic(v, RC_TODAY)).map((v) => ({ v, m: explainMatch(v, ev) })).sort((a, b) => b.m.verifiedCoverage - a.m.verifiedCoverage || b.m.claimedCoverage - a.m.claimedCoverage).slice(0, 2);
  return (
    <>
      <section className="rc-welcome">
        <div>
          <p style={{ color: 'var(--rc-mint)', fontWeight: 700 }}>Candidate dashboard · ETEN member {ti.profile.memberId}</p>
          <h1>Welcome, {ti.profile.name.split(' ')[0]}</h1>
          <p style={{ marginTop: 8 }}>You signed in with your existing Expervia account. Your profile and skills come from your ETEN record, so there is nothing to re-enter.</p>
          <div className="rc-welcome-act">
            <AppLink href={RR.candidateJobs} className="btn btn-mint">Explore opportunities</AppLink>
            <AppLink href={RR.candidatePrivacy} className="btn btn-outline-light">{isDiscoverable(consent) ? 'Manage discovery' : 'Turn on recruiter discovery'}</AppLink>
          </div>
        </div>
        <div className="rc-welcome-side">
          <span className="muted small">Recruiter discovery</span>
          <b>{isDiscoverable(consent) ? `On · ${consent!.scope === 'card' ? 'discovery card' : 'card and profile'}` : consent?.status === 'paused' ? 'Paused' : 'Off'}</b>
          <span className="muted small">{isDiscoverable(consent) ? 'Employers can find you in talent search.' : 'Employers cannot find you. You can still apply for jobs.'}</span>
        </div>
      </section>
      <div className="stats">
        <Stat label="Skills on your record" value={ev.length} note={`${verified} verified`} tone="brand" />
        <Stat label="Applications" value={apps.filter((a) => a.stage !== 'withdrawn').length} />
        <Stat label="Invitations waiting" value={invites.length} />
        <Stat label="Target role" value={<span className="small-val">{target?.title ?? 'Not set'}</span>} note="From your ETEN development plan" />
      </div>
      {invites.length > 0 && <p className="notice notice-ok"><Icon name="inbox" size={18} /><span>You have {invites.length} new employer {invites.length === 1 ? 'invitation' : 'invitations'}. <AppLink href={RR.candidateApps} className="link-rc">Review now</AppLink></span></p>}
      <div className="grid g-2">
        <Card title="Your applications" action={<AppLink href={RR.candidateApps} className="link-rc small">All</AppLink>}>
          <ul className="list compact">
            {apps.map((a) => { const v = s.vacancies.find((x) => x.id === a.vacancyId)!; return <li key={a.id} className="list-row"><div className="list-col grow"><b className="small">{v.title}</b><span className="muted small">{orgById(a.organisationId)?.name} · applied {a.submittedAt}</span></div><StagePill stage={a.stage} /></li>; })}
            {!apps.length && <li className="muted small">No applications yet.</li>}
          </ul>
        </Card>
        <Card title="Opportunities that fit your record" action={<AppLink href={RR.candidateJobs} className="link-rc small">All</AppLink>}>
          <ul className="list compact">
            {jobs.map(({ v, m }) => <li key={v.id} className="list-row"><div className="list-col grow"><AppLink href={RR.job(v.id)} className="small"><b>{v.title}</b></AppLink><span className="muted small">{orgById(v.organisationId)?.name} · {m.requiredMetVerified} of {m.required} required skills verified, {m.requiredMetAny - m.requiredMetVerified} self-reported</span></div></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}

export function CandidateProfileView() { return <RequireWorkspace ws="candidate"><Profile /></RequireWorkspace>; }
function Profile() {
  const { s: ti } = useStore();
  const { s } = useRecruiter();
  const eco = useEcosystem();
  const ev = useSkillEvidence()(ME);
  const consent = s.consents.find((c) => c.candidateId === ME);
  const me = CANDIDATES.find((c) => c.candidateId === ME)!;
  const card = toDiscoveryCard(me, consent, ev);
  const publicPortfolio = ti.portfolio.filter((p) => p.visibility === 'public');
  return (
    <>
      <PageHead kicker="Read from your ETEN record" title="Professional profile" lead="This is what Recruiter knows about you. It is your ETEN Talent Intelligence record, not a copy. Change skills and evidence in ETEN and they update here." actions={<a href={eco.eten('/career/skills')} className="btn btn-ghost"><Icon name="external" size={15} /> Edit skills in ETEN</a>} />
      <div className="grid g-3-2">
        <div className="stack">
          <Card title={<span className="rc-cand-who"><span className="rc-av rc-av-lg">{ti.profile.initials}</span><span><b style={{ fontSize: 18 }}>{ti.profile.name}</b><small>{ti.profile.headline} · {ti.profile.location}</small></span></span>} action={ti.profile.identityVerified ? <span className="pill pill-ok"><Icon name="check" size={13} />Identity verified by ETEN</span> : undefined}>
            <dl className="rc-kv"><dt>Member ID</dt><dd className="mono">{ti.profile.memberId}</dd><dt>Target role</dt><dd>{roleById(ti.profile.targetRoleId)?.title}</dd><dt>Career interests</dt><dd>{ti.profile.careerInterests.join(', ')}</dd><dt>Member since</dt><dd>{ti.profile.memberSince}</dd></dl>
          </Card>
          <Card title="Skills and competencies" sub="Levels and labels come from ETEN. Recruiter cannot change them.">
            <ProvenanceLegend />
            <ul className="rc-req">{ev.sort((a, b) => Number(isVerified(b.provenance)) - Number(isVerified(a.provenance)) || b.level - a.level).map((k) => (
              <li key={k.skillId}><span><b>{skillName(k.skillId)}</b>{k.source && <span className="block muted small">{k.source}</span>}</span><span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}><LevelMeter level={k.level} provenance={k.provenance} /><ProvenanceBadge p={k.provenance} compact /></span></li>
            ))}</ul>
          </Card>
        </div>
        <aside className="stack">
          <Card title="What employers see in search">
            {card ? (
              <div className="stack" style={{ gap: 8 }}>
                <span className="rc-cand-who"><span className="rc-av">{card.initials}</span><span><b>{card.name}</b><small>{card.headline} · {card.location}</small></span></span>
                <span className="muted small">{AVAILABILITY_LABEL[card.availability]} · open to {card.openTo.roles.join(', ')}</span>
                <div className="chips">{card.skills.slice(0, 6).map((k) => <span key={k.skillId} className="chip">{skillName(k.skillId)} · L{k.level} <ProvenanceBadge p={k.provenance} compact /></span>)}</div>
              </div>
            ) : <Empty icon="lock" title="Nothing. You are not discoverable.">Employers see your profile only when you apply. <AppLink href={RR.candidatePrivacy} className="link-rc">Change this</AppLink></Empty>}
          </Card>
          <Card title="Portfolio shared with employers" sub="Only items you marked public in ETEN, and only after you apply or accept an invitation">
            <ul className="list compact">{publicPortfolio.map((p) => <li key={p.id} className="small"><b>{p.title}</b><span className="block muted">{p.reviewStatus === 'reviewed' ? `Reviewed by ${p.reviewer}` : 'Member-submitted, not reviewed'}</span></li>)}</ul>
          </Card>
        </aside>
      </div>
    </>
  );
}

export function CandidateJobsView() { return <RequireWorkspace ws="candidate"><Jobs /></RequireWorkspace>; }
function Jobs() {
  const { s, toggleSaved } = useRecruiter();
  const ev = useSkillEvidence()(ME);
  const eco = useEcosystem();
  const jobs = s.vacancies.filter((v) => isPublic(v, RC_TODAY));
  const [sel, setSel] = useState(jobs[0]?.id);
  const v = jobs.find((x) => x.id === sel);
  const gaps = v ? explainMatch(v, ev).rows.filter((r) => r.status === 'below_level' || r.status === 'not_recorded') : [];
  const progs = PROGRAMMES.filter((p) => p.status === 'published' && p.skillIds.some((k) => gaps.some((g) => g.competency.skillId === k))).slice(0, 3);
  return (
    <>
      <PageHead kicker="Job opportunities" title="Opportunities for you" lead="Published vacancies, with how your ETEN record compares. This is guidance for you, not a prediction of the employer's decision." />
      <div className="grid g-3-2">
        <div className="rc-jobs" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
          {jobs.map((j) => <JobCard key={j.id} v={j} footer={<span className="row-actions"><button className="btn btn-ghost btn-sm" onClick={() => toggleSaved(j.id)} aria-pressed={s.savedJobs.includes(j.id)}><Icon name="bookmark" size={14} /> {s.savedJobs.includes(j.id) ? 'Saved' : 'Save'}</button><button className={`btn btn-sm ${sel === j.id ? 'btn-primary' : 'btn-soft'}`} onClick={() => setSel(j.id)}>Compare my skills</button></span>} />)}
        </div>
        {v && (
          <aside className="stack">
            <Card title={`My record vs ${v.title}`} action={<AppLink href={RR.job(v.id)} className="btn btn-primary btn-sm">View and apply</AppLink>}>
              <MatchPanel vacancy={v} skills={ev} />
            </Card>
            {gaps.length > 0 && (
              <Card title="Close the gap" sub="Suggested from Expervia Academy. Completing a course does not by itself prove competence; get assessed in ETEN to show a verified level.">
                <ul className="list compact">{progs.map((p) => <li key={p.id} className="list-row"><span className="ico-tile"><Icon name="book" size={18} /></span><div className="list-col grow"><b className="small">{p.title}</b><span className="muted small">{p.level} · {p.duration} · {p.skillIds.map(skillName).join(', ')}</span></div><a className="link-rc small" href={eco.eten('/career/learning')}>In ETEN</a></li>)}
                  {!progs.length && <li className="muted small">No published Academy programme matches these skills yet.</li>}</ul>
              </Card>
            )}
          </aside>
        )}
      </div>
    </>
  );
}

export function CandidateApplicationsView() { return <RequireWorkspace ws="candidate"><Applications /></RequireWorkspace>; }
function Applications() {
  const { s, withdraw, respondInvitation } = useRecruiter();
  const apps = s.applications.filter((a) => a.candidateId === ME);
  const invites = s.invitations.filter((i) => i.candidateId === ME);
  return (
    <>
      <PageHead kicker="Applications & invitations" title="Your applications" lead="Track every application. Internal employer notes are never shown to candidates." />
      <Card title="Invitations from employers" sub="Accepting shares your profile with that employer and adds you to their pipeline. Declining tells them only that you declined.">
        {invites.length ? (
          <ul className="list">{invites.map((i) => { const v = s.vacancies.find((x) => x.id === i.vacancyId)!; return (
            <li key={i.id} className="rc-tcard">
              <div className="row-between"><OrgBadge organisationId={i.organisationId} sub={v.title} /><span className={`pill ${i.status === 'sent' ? 'pill-info' : i.status === 'accepted' ? 'pill-ok' : ''}`}>{i.status}</span></div>
              <p className="small">“{i.message}”</p>
              <VacancyMeta v={v} />
              {i.status === 'sent' && <div className="row-actions" style={{ justifyContent: 'flex-start' }}><button className="btn btn-primary btn-sm" onClick={() => respondInvitation(i.id, true)}>Accept and share my profile</button><button className="btn btn-ghost btn-sm" onClick={() => respondInvitation(i.id, false)}>Decline</button><span className="muted small">Expires {i.expiresAt}</span></div>}
            </li>); })}</ul>
        ) : <Empty icon="inbox" title="No invitations">Employers can invite you only while recruiter discovery is on.</Empty>}
      </Card>
      <Card title="Applications">
        <div className="scroll"><table className="tbl stk">
          <thead><tr><th>Vacancy</th><th>Employer</th><th>Applied</th><th>Stage</th><th /></tr></thead>
          <tbody>{apps.map((a) => { const v = s.vacancies.find((x) => x.id === a.vacancyId)!; return (
            <tr key={a.id}><td><b>{v.title}</b></td><td>{orgById(a.organisationId)?.name} <SampleTag>Sample</SampleTag></td><td>{a.submittedAt}</td><td><StagePill stage={a.stage} /></td>
              <td><div className="row-actions">{!['hired', 'rejected', 'withdrawn'].includes(a.stage) && <button className="btn btn-ghost btn-sm" onClick={() => withdraw(a.id)}>Withdraw</button>}</div></td></tr>); })}</tbody>
        </table></div>
        {!apps.length && <Empty title="No applications yet" />}
      </Card>
    </>
  );
}

export function CandidatePrivacyView() { return <RequireWorkspace ws="candidate"><Privacy /></RequireWorkspace>; }
function Privacy() {
  const { s, setConsent } = useRecruiter();
  const consent = s.consents.find((c) => c.candidateId === ME);
  const on = isDiscoverable(consent);
  const disclosures = s.disclosures.filter((d) => d.candidateId === ME);
  const scope = consent?.scope ?? 'card';
  const avail = consent?.availability ?? '3_months';
  return (
    <>
      <PageHead kicker="Privacy and consent" title="Recruiter discovery" lead="Being an ETEN member does not make you visible to employers. You decide whether they can find you, what they see, and you can change your mind at any time." />
      <div className="grid g-3-2">
        <div className="stack">
          <Card>
            <div className={`rc-consent-state ${on ? 'on' : ''}`}>
              <button className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label="Recruiter discovery" onClick={() => setConsent({ status: on ? 'paused' : 'opted_in' })}><span /></button>
              <div className="grow"><b>{on ? 'Employers can find you' : consent?.status === 'paused' ? 'Discovery is paused' : consent?.status === 'withdrawn' ? 'Consent withdrawn' : 'Discovery is off'}</b>
                <span className="block muted small">{on ? `Showing your ${scope === 'card' ? 'discovery card' : 'card and profile'} in talent search.` : 'You are hidden from talent search. You can still apply for jobs.'}</span></div>
            </div>
            <h3>What employers can see</h3>
            <div className="rc-scope">
              {(['card', 'profile'] as const).map((sc) => (
                <button key={sc} className={scope === sc ? 'on' : ''} aria-pressed={scope === sc} onClick={() => setConsent({ scope: sc, ...(consent ? {} : { status: 'paused' as const }) })}>
                  <b>{sc === 'card' ? 'Discovery card only' : 'Card and profile'}</b>
                  <ul>{SCOPE_FIELDS[sc].map((f) => <li key={f}>{f}</li>)}</ul>
                </button>
              ))}
            </div>
            <div className="rc-never"><b>Never shared, in any setting</b><ul>{NEVER_SHARED.map((n) => <li key={n}>{n}</li>)}</ul></div>
          </Card>
          <Card title="Employment preferences">
            <div className="form-grid">
              <label className="field"><span className="field-label">Availability</span>
                <select className="inp" value={avail} onChange={(e) => setConsent({ availability: e.target.value as DiscoveryConsent['availability'], ...(consent ? {} : { status: 'paused' as const }) })}>
                  {Object.entries(AVAILABILITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select></label>
              <label className="field"><span className="field-label">Roles I am open to</span><input className="inp" readOnly value={(consent?.openTo.roles ?? ['Cloud Engineer']).join(', ')} /></label>
            </div>
            <p className="muted small">Choosing “Not looking” hides you from search even if discovery is on.</p>
          </Card>
          <Card title="GitHub summary" sub="A separate choice. Off unless you switch it on.">
            <div className="rc-consent-state">
              <button className={`switch ${consent?.shareGithub ? 'on' : ''}`} role="switch" aria-checked={!!consent?.shareGithub} aria-label="Share my GitHub summary with employers"
                onClick={() => setConsent({ shareGithub: !consent?.shareGithub, ...(consent ? {} : { status: 'paused' as const }) })}><span /></button>
              <div className="grow"><b>{consent?.shareGithub ? 'Employers who find you can see your GitHub summary' : 'Your GitHub summary is private'}</b>
                <span className="block muted small">Connect GitHub from My Skills in ETEN first. It is shown to employers as “not reviewed”.</span></div>
            </div>
            <ul className="list compact">{GITHUB_SHARED.map((f) => <li key={f} className="small">{f}</li>)}</ul>
          </Card>
          {consent && consent.status !== 'withdrawn' && (
            <div><button className="btn btn-ghost" style={{ color: 'var(--bad)' }} onClick={() => setConsent({ status: 'withdrawn' })}>Withdraw consent for future discovery</button>
              <p className="muted small" style={{ marginTop: 6 }}>Applications you already made stay with those employers under their retention policy.</p></div>
          )}
        </div>
        <aside className="stack">
          <Card title="Consent record">
            <dl className="rc-kv"><dt>Status</dt><dd>{consent?.status ?? 'No consent given'}</dd><dt>Version</dt><dd className="mono">{consent?.consentVersion ?? CONSENT_VERSION}</dd><dt>Granted</dt><dd>{consent?.grantedAt ?? '—'}</dd><dt>Updated</dt><dd>{consent?.updatedAt ?? '—'}</dd></dl>
          </Card>
          <Card title="Who has received your information" sub="Every disclosure is logged">
            <ul className="list compact">{disclosures.map((d) => <li key={d.id} className="small"><b>{orgById(d.organisationId)?.name}</b><span className="block muted">{d.scope === 'profile' ? 'Profile' : 'Card'} · {d.basis === 'application' ? 'you applied' : d.basis === 'invitation_accepted' ? 'you accepted an invitation' : 'discovery search'} · {d.at.slice(0, 10)}</span></li>)}
              {!disclosures.length && <li className="muted small">No disclosures in this session. The application already in your list was made before this preview.</li>}</ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
