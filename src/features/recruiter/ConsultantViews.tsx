'use client';
/** Expervia Recruitment Services consultant workspace: assigned client engagements only. */
import { Icon } from '@/components/icons';
import { Card, PageHead, Stat, Progress, Empty } from '@/components/ui';
import { AppLink } from '@/lib/nav';
import { RR } from '@/lib/recruiterNav';
import { useRecruiter, useSkillEvidence } from '@/state/recruiterStore';
import { scoped, type Principal } from '@/domain/recruiter/permissions';
import { explainMatch } from '@/domain/recruiter/matching';
import { DEMO_CONSULTANT_ID } from '@/data/recruiter/sample';
import type { EngagementStatus } from '@/domain/recruiter/types';
import { OrgBadge, RequireWorkspace, SampleTag, StagePill, candidateById } from './common';

const ME: Principal = { userId: DEMO_CONSULTANT_ID, role: 'consultant', organisationIds: [], assignedOrganisationIds: ['org-savanna', 'org-orbit'] };
const STATUS_LABEL: Record<EngagementStatus, string> = { requested: 'Requested', scoping: 'Scoping', sourcing: 'Sourcing', screening: 'Screening', shortlist_shared: 'Shortlist shared', interviewing: 'Client interviews', offer: 'Offer', placed: 'Placed', closed: 'Closed' };
const MODEL_LABEL = { project_fee: 'Project fee', retainer: 'Retainer', placement_fee: 'Placement fee', to_be_quoted: 'To be quoted' } as const;

function useMine() {
  const { s } = useRecruiter();
  const engagements = s.engagements.filter((e) => e.consultantId === DEMO_CONSULTANT_ID);
  return { engagements, applications: scoped({ ...ME, assignedOrganisationIds: [...(ME.assignedOrganisationIds ?? []), ...engagements.map((e) => e.organisationId)] }, s.applications) };
}

export function ConsultantOverviewView() { return <RequireWorkspace ws="consultant"><Overview /></RequireWorkspace>; }
function Overview() {
  const { s } = useRecruiter();
  const { engagements, applications } = useMine();
  const open = engagements.filter((e) => !['placed', 'closed'].includes(e.status));
  const newReq = s.serviceRequests.filter((r) => r.status === 'new');
  return (
    <>
      <section className="rc-welcome">
        <div>
          <p style={{ color: 'var(--rc-mint)', fontWeight: 700 }}>Expervia Recruitment Services</p>
          <h1>Good afternoon, Tobi</h1>
          <p style={{ marginTop: 8 }}>You have {open.length} active client {open.length === 1 ? 'engagement' : 'engagements'} and {newReq.length} new service {newReq.length === 1 ? 'request' : 'requests'} to respond to.</p>
          <div className="rc-welcome-act">
            <AppLink href={RR.consultantEngagements} className="btn btn-mint">Open engagements</AppLink>
            <AppLink href={RR.employerTalent} className="btn btn-outline-light">Search consenting talent</AppLink>
          </div>
        </div>
        <div className="rc-welcome-side"><span className="muted small">Your scope</span><b>Assigned clients only</b><span className="muted small">You see applications and shortlists for the organisations you are assigned to, nothing else.</span></div>
      </section>
      <div className="stats">
        <Stat label="Active engagements" value={open.length} tone="brand" />
        <Stat label="Hires requested" value={open.reduce((n, e) => n + e.hires, 0)} />
        <Stat label="Candidates in client pipelines" value={applications.filter((a) => !['rejected', 'withdrawn'].includes(a.stage)).length} />
        <Stat label="Placements confirmed" value={engagements.reduce((n, e) => n + e.placementsConfirmed, 0)} note="Recorded only when the client confirms" />
      </div>
      <Card title="Engagements" action={<AppLink href={RR.consultantEngagements} className="link-rc small">Manage</AppLink>}>
        <ul className="list">{engagements.map((e) => { const done = e.milestones.filter((m) => m.done).length; return (
          <li key={e.id} className="list-row"><div className="list-col grow"><b className="small">{e.title}</b><span className="muted small">{e.hires} hires · target {e.targetDate} · {STATUS_LABEL[e.status]}</span></div><span className="prog-cell"><Progress value={done / e.milestones.length} label="Milestones" /><span className="small">{done}/{e.milestones.length}</span></span></li>); })}</ul>
      </Card>
    </>
  );
}

export function EngagementsView() { return <RequireWorkspace ws="consultant"><Engagements /></RequireWorkspace>; }
function Engagements() {
  const { s, toggleMilestone, shareShortlist, setEngagementStatus } = useRecruiter();
  const ev = useSkillEvidence();
  const { engagements } = useMine();
  return (
    <>
      <PageHead kicker="Recruitment engagements" title="Client engagements" lead="Track sourcing, screening, shortlists and placements for each client. Shortlists are shared for a limited time and show card fields only." actions={<AppLink href={RR.employerTalent} className="btn btn-primary"><Icon name="search" size={16} /> Search talent</AppLink>} />
      {engagements.map((e) => {
        const sl = s.shortlists.find((x) => x.engagementId === e.id);
        const vac = s.vacancies.find((v) => e.vacancyIds.includes(v.id));
        const apps = s.applications.filter((a) => e.vacancyIds.includes(a.vacancyId));
        return (
          <Card key={e.id} title={e.title} sub={<span>{MODEL_LABEL[e.commercialModel]} · {e.hires} hires · requested {e.requestedAt} · target {e.targetDate}</span>} action={
            <select className="sel" value={e.status} onChange={(x) => setEngagementStatus(e.id, x.target.value as EngagementStatus)} aria-label="Engagement status">{Object.entries(STATUS_LABEL).filter(([k]) => k !== 'placed').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}>
            <div className="row-between"><OrgBadge organisationId={e.organisationId} sub="Client" /><SampleTag>Sample client</SampleTag></div>
            <div className="grid g-3">
              <div className="stack" style={{ gap: 8 }}>
                <h3>Milestones</h3>
                <ul className="rc-ms">{e.milestones.map((m, i) => <li key={m.label}><button className="check" aria-pressed={m.done} aria-label={m.label} onClick={() => toggleMilestone(e.id, i)}>{m.done && <Icon name="check" size={16} />}</button>{m.label}</li>)}</ul>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <h3>Client pipeline</h3>
                <ul className="list compact">{apps.map((a) => { const c = candidateById(a.candidateId)!; return <li key={a.id} className="list-row"><span className="rc-av">{c.initials}</span><div className="list-col grow"><b className="small">{c.name}</b>{vac && <span className="muted small">{explainMatch(vac, ev(c.candidateId)).requiredMetVerified}/{vac.competencies.filter((x) => x.required).length} required verified</span>}</div><StagePill stage={a.stage} /></li>; })}
                  {!apps.length && <li className="muted small">No candidates yet.</li>}</ul>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <h3>Shortlist</h3>
                {sl?.candidateIds.length ? <ul className="list compact">{sl.candidateIds.map((id) => <li key={id} className="small">{candidateById(id)?.name}</li>)}</ul> : <p className="muted small">Empty. Add consenting candidates from talent search.</p>}
                {sl?.sharedAt ? <p className="small"><span className="pill pill-ok">Shared {sl.sharedAt}</span> <span className="muted">expires {sl.expiresAt}</span></p>
                  : <button className="btn btn-soft btn-sm" disabled={!sl?.candidateIds.length} onClick={() => shareShortlist(e.id)}>Share with client (30 days)</button>}
              </div>
            </div>
          </Card>
        );
      })}
      {!engagements.length && <Empty title="No engagements assigned to you" />}
    </>
  );
}

export function ServiceRequestsView() { return <RequireWorkspace ws="consultant"><Requests /></RequireWorkspace>; }
function Requests() {
  const { s, setRequestStatus } = useRecruiter();
  return (
    <>
      <PageHead kicker="Recruitment Services" title="Service requests" lead="Requests from the public Recruitment Services page. Confirm scope, fees and terms before converting a request into an engagement." />
      <Card>
        <div className="scroll"><table className="tbl stk">
          <thead><tr><th>Organisation</th><th>Roles</th><th>Hires</th><th>Timeline</th><th>Scope</th><th>Received</th><th>Status</th><th /></tr></thead>
          <tbody>{s.serviceRequests.map((r) => (
            <tr key={r.id}><td><b>{r.organisationName}</b><span className="block muted small">{r.contactName} · {r.location}</span></td><td>{r.roles}</td><td>{r.hires}</td><td>{r.timeline}</td>
              <td>{r.scope === 'full' ? 'Full recruitment' : r.scope === 'sourcing_only' ? 'Sourcing only' : 'Screening & assessment'}</td><td>{r.receivedAt}</td>
              <td><span className={`pill ${r.status === 'new' ? 'pill-info' : r.status === 'converted' ? 'pill-ok' : ''}`}>{r.status}</span></td>
              <td><div className="row-actions">{r.status === 'new' && <button className="btn btn-ghost btn-sm" onClick={() => setRequestStatus(r.id, 'contacted')}>Mark contacted</button>}{r.status !== 'converted' && <button className="btn btn-soft btn-sm" onClick={() => setRequestStatus(r.id, 'converted')}>Create engagement</button>}</div></td></tr>
          ))}</tbody>
        </table></div>
        <p className="sample-note"><Icon name="info" size={13} /> Sample requests. New requests from the public form appear here.</p>
      </Card>
    </>
  );
}
