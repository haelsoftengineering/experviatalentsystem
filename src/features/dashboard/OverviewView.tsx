'use client';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { AppLink, R } from '@/lib/nav';
import { Card, fmtDate, LevelMeter, Notice, Pill, Progress, ProvenanceBadge, SampleNote } from '@/components/ui';
import { Icon } from '@/components/icons';
import { domainById } from '@/data/taxonomy';
import { mentorById, podById, POD_ACTIVITIES, programmeById } from '@/data/catalogue';
import { isVerified, PROVENANCE } from '@/domain/proficiency';
import type { Provenance } from '@/domain/types';

const REC_ICON: Record<string, string> = { course: 'book', assessment: 'badge', project: 'folder', pod: 'hex', mentorship: 'users', event: 'calendar', portfolio: 'folder' };

export function OverviewView() {
  const { s } = useStore();
  const { target, current, standings, gap, openRecs, pendingReviews } = useDerived();
  const req = s.profile.profileFields.filter((f) => f.required);
  const done = s.profile.profileFields.filter((f) => f.done).length;
  const counts = (['evidence_validated', 'formally_assessed', 'self_assessed', 'self_declared'] as Provenance[]).map((p) => ({ p, n: standings.filter((x) => x.provenance === p).length }));
  const mentor = mentorById(s.mentorship.mentorId);
  const nextMilestone = s.mentorship.milestones.find((m) => m.status === 'agreed');
  const upcoming = POD_ACTIVITIES.filter((a) => s.podIds.includes(a.podId) && a.date >= '2026-12-15').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const dueActions = s.actions.filter((a) => a.status !== 'done').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 3);

  const timeline = [
    ...s.assessments.filter((a) => a.decidedAt || a.status === 'pending_review').map((a) => ({ at: a.decidedAt ?? a.submittedAt, icon: a.status === 'pending_review' ? 'clock' : 'badge', text: a.status === 'pending_review' ? `Requested ${PROVENANCE[a.type].label.toLowerCase()} review of ${skillName(a.skillId)}` : `${skillName(a.skillId)} recorded at L${a.level} (${PROVENANCE[a.type].label.toLowerCase()})` })),
    ...s.learning.filter((l) => l.status === 'completed' || l.status === 'enrolled').map((l) => ({ at: l.lastEventAt, icon: 'book', text: `${programmeById(l.programmeId)?.title}: ${l.status === 'completed' ? 'completion confirmed by Academy' : 'enrolment confirmed by Academy'}` })),
    ...s.portfolio.filter((p) => p.reviewedAt).map((p) => ({ at: p.reviewedAt!, icon: 'folder', text: `Portfolio entry reviewed: ${p.title}` })),
    ...s.mentorship.feedback.map((f) => ({ at: f.date, icon: 'users', text: 'New feedback from your mentor' })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);

  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="hero-main">
          <div className="hero-id">
            <span className="avatar avatar-lg">{s.profile.initials}</span>
            <div>
              <p className="hero-hi">Welcome back, {s.profile.name.split(' ')[0]}</p>
              <h1>{current ? current.title : s.profile.headline} <span className="hero-arrow"><Icon name="arrow" size={26} /></span> {target ? target.title : 'Choose a target role'}</h1>
              <p className="hero-meta">
                {s.profile.identityVerified && <Pill tone="ok" icon="check">ETEN identity verified</Pill>}
                <span>Development profile {done}/{s.profile.profileFields.length} complete</span>
                <span>{s.profile.location}</span>
              </p>
            </div>
          </div>
          <div className="hero-profile">
            <Progress value={done / s.profile.profileFields.length} label="Development profile completeness" />
            <p className="small">{req.every((f) => f.done) ? 'All required fields done.' : 'Some required fields are missing.'} Next optional step: <strong>{s.profile.profileFields.find((f) => !f.done)?.label ?? 'none'}</strong>. Profile completeness is separate from identity verification.</p>
          </div>
        </div>
        {target && gap && (
          <AppLink href={R.role(target.id)} className="hero-target">
            <span className="kicker">Target role · {domainById(target.domainId)?.name}</span>
            <strong className="hero-target-title">{target.title}</strong>
            <div className="cov">
              <div><span className="cov-n">{gap.metVerified}<small>/{gap.total}</small></span><span className="cov-l">competencies met and verified</span></div>
              <div><span className="cov-n cov-soft">{gap.metUnverified}</span><span className="cov-l">met on your own record only</span></div>
              <div><span className="cov-n cov-gap">{gap.gaps}</span><span className="cov-l">still to develop</span></div>
            </div>
            <span className="hero-target-link">See my gap view <Icon name="arrow" size={16} /></span>
          </AppLink>
        )}
      </section>

      <div className="grid g-3-2">
        <Card title="Recommended next actions" sub="From your target role, skills record and goals. Each one says why." action={<AppLink href={R.plan} className="btn btn-ghost btn-sm">Open plan</AppLink>}>
          <ul className="list">
            {openRecs.slice(0, 4).map((r) => (
              <li key={r.id} className="list-row">
                <span className={`ico-tile t-${r.type}`}><Icon name={REC_ICON[r.type]} size={18} /></span>
                <div className="grow"><strong>{r.title}</strong><p className="muted small">{r.rationale}</p></div>
              </li>
            ))}
            {!openRecs.length && <li className="muted">No open recommendations. You&apos;ve reviewed them all.</li>}
          </ul>
          {!!dueActions.length && (
            <>
              <h3 className="sub-h">Due soon in your plan</h3>
              <ul className="list compact">
                {dueActions.map((a) => <li key={a.id} className="list-row"><Icon name="clock" size={16} /><span className="grow">{a.title}</span><span className="muted small">{fmtDate(a.dueDate)}</span></li>)}
              </ul>
            </>
          )}
        </Card>

        <Card title="Skills record" sub="How each level was established" action={<AppLink href={R.skills} className="btn btn-ghost btn-sm">My skills</AppLink>}>
          <div className="prov-counts">
            {counts.map(({ p, n }) => (
              <div key={p} className="prov-count"><span className="prov-count-n">{n}</span><ProvenanceBadge p={p} /></div>
            ))}
          </div>
          {pendingReviews.length > 0 && <Notice icon="clock">{pendingReviews.length} review{pendingReviews.length > 1 ? 's' : ''} waiting for an assessor. Levels stay as they are until an outcome is recorded.</Notice>}
          {gap && (
            <>
              <h3 className="sub-h">Biggest gaps for {target?.title}</h3>
              <ul className="list compact">
                {gap.rows.filter((r) => r.status === 'gap' || r.status === 'missing').slice(0, 4).map((r) => (
                  <li key={r.skillId} className="list-row">
                    <span className="grow">{skillName(r.skillId)}</span>
                    <LevelMeter level={r.current} provenance={r.provenance} required={r.required} showLabel={false} />
                    <span className="small muted nowrap">needs L{r.required}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="grid g-3">
        <Card title="Learning" sub="Expervia Academy status, as reported by Academy" action={<AppLink href={R.learning} className="btn btn-ghost btn-sm">Learning</AppLink>}>
          <ul className="list compact">
            {s.learning.map((l) => {
              const p = programmeById(l.programmeId);
              return (
                <li key={l.programmeId} className="list-col">
                  <div className="row-between"><strong className="small">{p?.title}</strong><LearningStatus status={l.status} sync={l.syncStatus} /></div>
                  {l.status === 'in_progress' && l.progressPct !== undefined && <Progress value={l.progressPct / 100} label="Academy-reported progress" />}
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Mentorship" sub={mentor ? `With ${mentor.name}, ${mentor.title}` : 'No active mentorship'} action={<AppLink href={R.mentorship} className="btn btn-ghost btn-sm">Mentorship</AppLink>}>
          {nextMilestone && <div className="callout"><span className="kicker">Next agreed milestone</span><strong>{nextMilestone.text}</strong><span className="small muted">Due {fmtDate(nextMilestone.due)}</span></div>}
          <p className="small muted">Sharing with your mentor: {Object.entries(s.mentorship.sharing).filter(([, v]) => v).map(([k]) => k).join(', ') || 'nothing'}.</p>
        </Card>
        <Card title="Pods" sub={`${s.podIds.length} memberships`} action={<AppLink href={R.pods} className="btn btn-ghost btn-sm">Pods</AppLink>}>
          <ul className="list compact">
            {upcoming.map((a) => <li key={a.id} className="list-col"><strong className="small">{a.title}</strong><span className="small muted">{podById(a.podId)?.name} · {fmtDate(a.date)}{s.linkedActivities[a.id] ? ' · linked to a goal' : ''}</span></li>)}
          </ul>
        </Card>
      </div>

      <div className="grid g-2">
        <Card title="Portfolio" sub="Member-submitted entries stay labelled until reviewed" action={<AppLink href={R.portfolio} className="btn btn-ghost btn-sm">Portfolio</AppLink>}>
          <ul className="list compact">
            {s.portfolio.slice(0, 4).map((p) => <li key={p.id} className="list-row"><span className="grow small"><strong>{p.title}</strong></span><ReviewTag status={p.reviewStatus} /></li>)}
          </ul>
        </Card>
        <Card title="Development timeline">
          <ol className="timeline">
            {timeline.map((t, i) => <li key={i}><span className="tl-dot"><Icon name={t.icon} size={14} /></span><div><span className="small">{t.text}</span><span className="tl-date">{fmtDate(t.at)}</span></div></li>)}
          </ol>
        </Card>
      </div>
      <SampleNote>Sample member and sample records. Academy statuses are demo fixtures, not real learning progress.</SampleNote>
    </div>
  );
}

export function LearningStatus({ status, sync }: { status: string; sync: string }) {
  if (sync === 'stale') return <Pill tone="warn" icon="alert">Status may be out of date</Pill>;
  if (sync === 'unavailable') return <Pill tone="warn">Academy unavailable</Pill>;
  const m: Record<string, [string, 'ok' | 'brand' | 'neutral' | 'info']> = {
    completed: ['Completion confirmed', 'ok'], in_progress: ['In progress', 'brand'], enrolled: ['Enrolled', 'info'], link_opened: ['Opened, awaiting enrolment', 'neutral'],
  };
  const [label, tone] = m[status];
  return <Pill tone={tone}>{label}</Pill>;
}

export function ReviewTag({ status }: { status: string }) {
  const m: Record<string, [string, 'ok' | 'warn' | 'neutral' | 'info', string]> = {
    reviewed: ['Independently reviewed', 'ok', 'check'], review_requested: ['Review requested', 'info', 'clock'],
    member_submitted: ['Member-submitted', 'neutral', 'dash'], changes_requested: ['Changes requested', 'warn', 'alert'],
  };
  const [l, t, i] = m[status];
  return <Pill tone={t} icon={i}>{l}</Pill>;
}

export { isVerified };
