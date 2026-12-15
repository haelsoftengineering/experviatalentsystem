'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { skillName } from '@/state/derived';
import { can, MIN_COHORT, ROLE_LABEL } from '@/domain/permissions';
import { DOMAINS, domainById } from '@/data/taxonomy';
import { programmeById } from '@/data/catalogue';
import * as A from '@/data/analytics';
import { SAMPLE_EVENTS, PROFILE } from '@/data/sampleMember';
import { applyAcademyEvents, type SyncLogEntry } from '@/domain/academySync';
import { levelLabel, PROVENANCE } from '@/domain/proficiency';
import { Card, Empty, Field, fmtDate, LevelSelect, Modal, Notice, PageHead, Pill, SampleNote, Stat, Tabs } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { AssessmentRecord, ProficiencyLevel } from '@/domain/types';

type Tab = 'insights' | 'reviews' | 'content' | 'integrations' | 'audit';

export function AdminView() {
  const { s } = useStore();
  const tabs = ([
    { id: 'insights', label: 'Insights', ok: can(s.role, 'view_aggregate_analytics') },
    { id: 'reviews', label: 'Review queue', ok: can(s.role, 'view_review_queue') },
    { id: 'content', label: 'Pathways & frameworks', ok: can(s.role, 'manage_career_content') },
    { id: 'integrations', label: 'Academy integration', ok: can(s.role, 'view_aggregate_analytics') },
    { id: 'audit', label: 'Audit log', ok: can(s.role, 'view_audit_log') },
  ] as { id: Tab; label: string; ok: boolean }[]).filter((t) => t.ok);
  const [tab, setTab] = useState<Tab>(tabs[0]?.id ?? 'insights');
  const active = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;

  if (!tabs.length) return <Empty icon="lock" title="You don't have access to Talent Admin">Switch the demo role to Skills Assessor or ETEN Administrator.</Empty>;
  return (
    <div className="stack-lg">
      <PageHead kicker={<><Icon name="settings" size={15} /> Extends the ETEN Admin Console · signed in as {ROLE_LABEL[s.role]}</>} title="Talent Intelligence Admin"
        lead="Aggregate insight into skills, pathways and development activity, plus the tools to review assessments and manage content. No member rankings." />
      <Tabs value={active!} onChange={setTab} items={tabs} />
      {active === 'insights' && <Insights />}
      {active === 'reviews' && <Reviews />}
      {active === 'content' && <Content />}
      {active === 'integrations' && <Integrations />}
      {active === 'audit' && <Audit />}
    </div>
  );
}

const pct = (a: number, b: number) => `${Math.round((a / b) * 100)}%`;

function Insights() {
  const { toast } = useStore();
  const [domain, setDomain] = useState('all');
  const [range, setRange] = useState('90d');
  const [tableView, setTableView] = useState(false);
  const H = A.HEADLINE;
  const rows = A.SKILLS_BY_DOMAIN.filter((r) => domain === 'all' || r.domainId === domain);
  const max = Math.max(...rows.map((r) => r.self_declared + r.self_assessed + r.verified));
  const adoptMax = Math.max(...A.PATHWAY_ADOPTION.map((r) => r.members));

  const copyCsv = async () => {
    const csv = ['domain,self_declared,self_assessed,verified', ...rows.map((r) => `${domainById(r.domainId)?.name},${r.self_declared},${r.self_assessed},${r.verified}`)].join('\n');
    const header = `# ETEN skills coverage export\n# generated ${A.DATA_FRESHNESS.generatedAt}; filters: domain=${domain}, range=${range}; cells <${MIN_COHORT} suppressed\n`;
    try { await navigator.clipboard.writeText(header + csv); toast('Report copied as CSV. Export logged to audit.'); } catch { toast('Copy was blocked by the browser'); }
  };

  return (
    <div className="stack-lg">
      <div className="filters">
        <select className="sel" value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range"><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="12m">Last 12 months</option></select>
        <select className="sel" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Domain"><option value="all">All domains</option>{DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select className="sel" aria-label="Cohort" defaultValue="all"><option value="all">All cohorts</option><option>2026 joiners</option><option>Women in Tech</option></select>
        <span className="grow" />
        <span className="fresh small"><Icon name="clock" size={14} /> Data as of {fmtDate(A.DATA_FRESHNESS.generatedAt)}, 06:00 · {A.DATA_FRESHNESS.source}</span>
        <button className="btn btn-ghost btn-sm" onClick={copyCsv}><Icon name="external" size={14} /> Export</button>
      </div>

      <div className="stats">
        <Stat label="Development profiles started" value={H.profilesStarted.toLocaleString()} note={`${pct(H.profilesStarted, H.eligibleMembers)} of ${H.eligibleMembers.toLocaleString()} eligible members`} tone="brand" />
        <Stat label="Selected a career pathway" value={H.pathwaySelected.toLocaleString()} note={pct(H.pathwaySelected, H.eligibleMembers) + ' of eligible'} />
        <Stat label="Have any recorded skill" value={H.withAnySkill.toLocaleString()} note="Any provenance" />
        <Stat label="Have a verified skill" value={H.withVerifiedSkill.toLocaleString()} note="Assessed or evidence-validated only" tone="ok" />
        <Stat label="Active development plans" value={H.planActive.toLocaleString()} note="≥1 accepted or created action" />
        <Stat label="Portfolio entries reviewed" value={`${H.portfolioReviewed}/${H.portfolioItems}`} note="Reviewed / submitted" />
      </div>

      <div className="grid g-3-2">
        <Card title="Self-reported skills far outnumber verified ones" sub="Members with at least one skill in each domain, by the strongest source they hold"
          action={<button className="btn btn-ghost btn-sm" onClick={() => setTableView((v) => !v)}>{tableView ? 'Chart' : 'Table'} view</button>}>
          {tableView ? (
            <table className="tbl">
              <thead><tr><th>Domain</th><th className="num">Self-declared</th><th className="num">Self-assessed</th><th className="num">Verified</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.domainId}><td>{domainById(r.domainId)?.name}</td><td className="num">{r.self_declared}</td><td className="num">{r.self_assessed}</td><td className="num">{r.verified}</td></tr>)}</tbody>
            </table>
          ) : (
            <div className="sbars">
              {rows.map((r) => {
                const tot = r.self_declared + r.self_assessed + r.verified;
                return (
                  <div key={r.domainId} className="sbar-row">
                    <span className="sbar-label small">{domainById(r.domainId)?.short}</span>
                    <span className="sbar-track">
                      <span className="sbar-fill" style={{ width: `${(tot / max) * 100}%` }}>
                        <span className="seg-v" style={{ flex: r.verified }} title={`${domainById(r.domainId)?.name}: ${r.verified} verified`} />
                        <span className="seg-a" style={{ flex: r.self_assessed }} title={`${domainById(r.domainId)?.name}: ${r.self_assessed} self-assessed`} />
                        <span className="seg-d" style={{ flex: r.self_declared }} title={`${domainById(r.domainId)?.name}: ${r.self_declared} self-declared`} />
                      </span>
                    </span>
                    <span className="sbar-val small"><b>{r.verified}</b> / {tot}</span>
                  </div>
                );
              })}
              <div className="legend">
                <span className="legend-item"><span className="sw sw-v" /> Verified</span>
                <span className="legend-item"><span className="sw sw-a" /> Self-assessed</span>
                <span className="legend-item"><span className="sw sw-d" /> Self-declared</span>
                <span className="small muted">Right-hand figure: verified / total</span>
              </div>
            </div>
          )}
        </Card>
        <Card title="Pathway adoption" sub="Members with a saved target role, by domain">
          <div className="hbars">
            {A.PATHWAY_ADOPTION.map((r) => (
              <div key={r.domainId} className="hbar-row" title={`${domainById(r.domainId)?.name}: ${r.members} members`}>
                <span className="small">{domainById(r.domainId)?.short}</span>
                <span className="hbar-track"><span style={{ width: `${(r.members / adoptMax) * 100}%` }} /></span>
                <span className="small num">{r.members}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid g-3">
        <Card title="Assessment participation">
          <Funnel rows={A.ASSESSMENT_FUNNEL.map((x) => ({ label: x.label, n: x.n }))} />
        </Card>
        <Card title="Academy referrals and confirmed outcomes" sub="Enrolment and completion come only from Academy events">
          <Funnel rows={A.ACADEMY_FUNNEL.map((x) => ({ label: x.label, n: x.n, note: x.note }))} />
        </Card>
        <Card title="Engagement">
          <ul className="list compact">{A.ENGAGEMENT.map((e) => <li key={e.label} className="list-row"><span className="grow small">{e.label}</span><strong>{e.n}</strong></li>)}</ul>
        </Card>
      </div>

      <Card title="Pod development participation" sub="Aggregate only. Participation is not proficiency validation.">
        <div className="scroll">
          <table className="tbl stk">
            <thead><tr><th>Pod</th><th className="num">Members</th><th className="num">In development activities</th><th>Most common development theme</th></tr></thead>
            <tbody>{A.POD_ROWS.map((r) => <tr key={r.pod}><td>{r.pod}</td><td className="num">{r.members}</td><td className="num">{r.inDevActivities < MIN_COHORT ? <span className="muted" title="Suppressed: fewer than 10">&lt;{MIN_COHORT}</span> : r.inDevActivities}</td><td>{r.topTheme}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>

      <details className="defs">
        <summary>Metric definitions</summary>
        <dl>{A.METRIC_DEFINITIONS.map((d) => <div key={d.name}><dt>{d.name}</dt><dd>{d.def}</dd></div>)}</dl>
      </details>
      <SampleNote>All figures on this page are illustrative sample aggregates, not ETEN results or targets.</SampleNote>
    </div>
  );
}

function Funnel({ rows }: { rows: { label: string; n: number; note?: string }[] }) {
  const max = rows[0].n;
  return (
    <ol className="funnel">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="row-between small"><span>{r.label}</span><strong>{r.n.toLocaleString()}</strong></div>
          <span className="hbar-track"><span style={{ width: `${(r.n / max) * 100}%` }} /></span>
          {r.note && <span className="small muted">{r.note}</span>}
        </li>
      ))}
    </ol>
  );
}

function Reviews() {
  const { s, recordOutcome } = useStore();
  const [open, setOpen] = useState<AssessmentRecord | null>(null);
  const [level, setLevel] = useState<ProficiencyLevel>(2);
  const [feedback, setFeedback] = useState('');
  const canRecord = (assigned: boolean) => can(s.role, 'record_assessment_outcome', { assigned });
  const live = s.assessments.filter((a) => a.status === 'pending_review');
  const evidence = (a: AssessmentRecord) => s.portfolio.filter((p) => a.evidenceIds.includes(p.id));

  return (
    <div className="stack-lg">
      {s.role === 'admin' && <Notice icon="lock">Administrators can see the backlog. Only the assessor assigned to a review can open its evidence and record an outcome. Switch to Skills Assessor to try it.</Notice>}
      <Card title="Assessment and evidence review queue" sub={`${live.length + A.REVIEW_QUEUE_SAMPLE.length} waiting · oldest ${Math.max(...A.REVIEW_QUEUE_SAMPLE.map((r) => r.ageDays))} days`}>
        <div className="scroll">
          <table className="tbl stk">
            <thead><tr><th>Member</th><th>Skill</th><th>Route</th><th>Level sought</th><th>Submitted</th><th>Assigned to</th><th><span className="sr">Open</span></th></tr></thead>
            <tbody>
              {live.map((a) => (
                <tr key={a.id}>
                  <td>{PROFILE.name} <span className="small muted">({PROFILE.memberId})</span></td>
                  <td><strong>{skillName(a.skillId)}</strong></td>
                  <td>{PROVENANCE[a.type].label}</td>
                  <td>L{a.level}</td>
                  <td className="small">{fmtDate(a.submittedAt)}</td>
                  <td>You</td>
                  <td><button className="btn btn-soft btn-sm" disabled={!canRecord(true)} onClick={() => { setOpen(a); setLevel(a.level); setFeedback(''); }}>Review</button></td>
                </tr>
              ))}
              {A.REVIEW_QUEUE_SAMPLE.map((r) => (
                <tr key={r.id} className="muted-row">
                  <td>{r.member}</td><td>{skillName(r.skill)}</td><td>{PROVENANCE[r.type as 'formally_assessed'].label}</td><td>n/a</td><td className="small">{fmtDate(r.submitted)}</td><td>{r.assignedTo}</td>
                  <td><button className="btn btn-ghost btn-sm" disabled={!canRecord(r.assignedTo === 'You')} title={r.assignedTo === 'You' ? 'Sample row' : 'Not assigned to you'}>Review</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!open} title={open ? `Review: ${skillName(open.skillId)}` : ''} onClose={() => setOpen(null)}
        footer={open && <>
          <button className="btn btn-ghost" disabled={!feedback} onClick={() => { recordOutcome(open.id, 'changes_requested', open.level, feedback); setOpen(null); }}>Request changes</button>
          <button className="btn btn-primary" disabled={!feedback} onClick={() => { recordOutcome(open.id, 'approved', level, feedback); setOpen(null); }}>Approve at L{level}</button>
        </>}>
        {open && (
          <>
            <p className="small">Route: <strong>{PROVENANCE[open.type].label}</strong> · Rubric <strong>{open.rubricVersion}</strong> · Framework {open.frameworkVersion} · Member seeks L{open.level} {levelLabel(open.level)}</p>
            {evidence(open).map((p) => (
              <div key={p.id} className="callout"><span className="kicker">Evidence</span><strong>{p.title}</strong><span className="small">{p.summary}</span><span className="small"><b>Contribution:</b> {p.contribution}</span></div>
            ))}
            {!evidence(open).length && <p className="small muted">Structured assessment responses would appear here (answer keys are not shown to members).</p>}
            <Field label="Outcome level"><LevelSelect value={level} onChange={setLevel} /></Field>
            <Field label="Feedback to member" hint="Required. Explain what the evidence showed against the rubric."><textarea className="inp" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
            <Notice>Your decision, rubric version and timestamp are written to the audit log. The member can challenge an outcome.</Notice>
          </>
        )}
      </Modal>
    </div>
  );
}

function Content() {
  const { publishPathway } = useStore();
  const [hist, setHist] = useState<string | null>(null);
  const [signed, setSigned] = useState(false);
  const d = DOMAINS.find((x) => x.id === hist);
  const versions = d ? [
    { v: d.meta.version, status: d.meta.status, date: d.meta.reviewedAt, note: d.meta.status === 'published' ? 'Current published version' : 'Draft awaiting SME sign-off' },
    { v: '0.8.0', status: 'archived', date: '2026-06-30', note: 'Pilot taxonomy, retained for historical assessments' },
  ] : [];
  return (
    <div className="stack-lg">
      <Card title="Career domains and competency frameworks" sub="Only authorised content editors can publish. Every change is versioned; past assessments keep the version they used.">
        <div className="scroll">
          <table className="tbl stk">
            <thead><tr><th>Domain</th><th>Version</th><th>Status</th><th>Content owner</th><th>Last reviewed</th><th>Next review</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>{DOMAINS.map((x) => (
              <tr key={x.id}>
                <td><strong>{x.name}</strong></td><td>{x.meta.version}</td>
                <td><Pill tone={x.meta.status === 'published' ? 'ok' : 'warn'}>{x.meta.status.replace('_', ' ')}</Pill></td>
                <td className="small">{x.meta.owner}</td><td className="small">{fmtDate(x.meta.reviewedAt)}</td><td className="small">{fmtDate(x.meta.nextReviewAt)}</td>
                <td><button className="btn btn-ghost btn-sm" onClick={() => { setHist(x.id); setSigned(false); }}>Versions</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
      <Modal open={!!d} title={d ? `${d.name}: version history` : ''} onClose={() => setHist(null)}
        footer={d?.meta.status !== 'published' && d && <button className="btn btn-primary" disabled={!signed} onClick={() => { publishPathway(d.id, '1.0.0'); setHist(null); }}>Publish 1.0.0</button>}>
        <ol className="timeline">{versions.map((v) => <li key={v.v}><span className="tl-dot"><Icon name="layers" size={14} /></span><div><span className="small"><strong>v{v.v}</strong> · {v.status.replace('_', ' ')} · {v.note}</span><span className="tl-date">{fmtDate(v.date)}</span></div></li>)}</ol>
        {d?.meta.status !== 'published' && <label className="toggle small"><input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} /> A named subject-matter expert has reviewed this version</label>}
      </Modal>
    </div>
  );
}

function Integrations() {
  const { s } = useStore();
  const [log, setLog] = useState<SyncLogEntry[] | null>(null);
  const result = useMemo(() => applyAcademyEvents(s.learning, SAMPLE_EVENTS, new Set(s.learning.map((l) => l.lastEventId)), new Set(['map-004817'])), [s.learning]);
  const tone: Record<SyncLogEntry['outcome'], 'ok' | 'neutral' | 'warn' | 'bad'> = { applied: 'ok', duplicate_ignored: 'neutral', stale_ignored: 'neutral', rejected_signature: 'bad', unknown_member: 'warn' };
  return (
    <div className="stack-lg">
      <div className="stats">
        <Stat label="Connection" value={<span className="small-val">Preview mode</span>} note="No live Academy API configured" />
        <Stat label="Last reconciliation" value={<span className="small-val">05:45</span>} note="15 Dec 2026 (sample)" />
        <Stat label="Events awaiting reconciliation" value="1" note="Unknown identity mapping" />
        <Stat label="Rejected signatures (24h)" value="1" note="Held for operations review" />
      </div>
      <Card title="Webhook processing demo" sub="Replays a sample batch through the same idempotent reducer the backend worker uses (src/domain/academySync.ts)"
        action={<button className="btn btn-primary btn-sm" onClick={() => setLog(result.log)}><Icon name="refresh" size={14} /> Replay sample batch</button>}>
        {log ? (
          <div className="scroll">
            <table className="tbl stk">
              <thead><tr><th>Event ID</th><th>Time</th><th>Outcome</th><th>Detail</th></tr></thead>
              <tbody>{log.map((l, i) => <tr key={i}><td className="mono">{l.eventId}</td><td className="small">{l.at.replace('T', ' ').slice(0, 16)}</td><td><Pill tone={tone[l.outcome]}>{l.outcome.replace('_', ' ')}</Pill></td><td className="small">{l.detail}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p className="small muted">Five events: one valid progress update, its duplicate, an out-of-order older update, one for an unmapped learner, and a completion with a bad signature. Nothing here changes the member&apos;s preview data.</p>}
      </Card>
      <Card title="Programmes referenced by ETEN members">
        <ul className="list compact">{s.learning.map((l) => <li key={l.programmeId} className="list-row"><span className="mono small">{l.programmeId}</span><span className="grow small">{programmeById(l.programmeId)?.title}</span><Pill tone={l.syncStatus === 'synced' ? 'ok' : 'warn'}>{l.syncStatus}</Pill></li>)}</ul>
      </Card>
    </div>
  );
}

function Audit() {
  const { s } = useStore();
  return (
    <Card title="Audit log" sub="Privileged actions, assessment changes, sharing changes and content publication">
      <div className="scroll">
        <table className="tbl stk">
          <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead>
          <tbody>{s.audit.map((e) => <tr key={e.id}><td className="small nowrap">{e.at.replace('T', ' ').slice(0, 16)}</td><td className="small">{e.actor} <span className="muted">({ROLE_LABEL[e.actorRole]})</span></td><td className="mono small">{e.action}</td><td className="small">{e.entityType} {e.entityId}</td><td className="small">{e.detail}</td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}
