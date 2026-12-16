'use client';
/** Employer workspace (Layer B). Every list is scoped to the signed-in organisation (tenant isolation). */
import { useMemo, useState } from 'react';
import { Icon } from '@/components/icons';
import { Card, Field, Modal, PageHead, Stat, Tabs, ProvenanceBadge, Empty } from '@/components/ui';
import { AppLink, useNav } from '@/lib/nav';
import { RR } from '@/lib/recruiterNav';
import { useEmployer, useRecruiter, useSkillEvidence, RC_TODAY } from '@/state/recruiterStore';
import { CompetencyEditor, EvidenceGuide, HiringJourney, InviteTeamMember, JourneyMark, RequirementsModal, TalentPoolPreview, VerificationNotice } from './EmployerJourneyViews';
import { summariseScorecards, RECOMMENDATION_LABEL } from '@/domain/recruiter/journey';
import { isVerified } from '@/domain/proficiency';
import { ACTIVE_STAGES, STAGES, checkTransition, nextStage, stageLabel } from '@/domain/recruiter/pipeline';
import { scoped, type Principal } from '@/domain/recruiter/permissions';
import { toDiscoveryCard, AVAILABILITY_LABEL } from '@/domain/recruiter/consent';
import { explainMatch } from '@/domain/recruiter/matching';
import { competenciesFromRole, ARRANGEMENT_LABEL } from '@/domain/recruiter/vacancy';
import { ROLES, SKILLS, roleById } from '@/data/taxonomy';
import { CANDIDATES, CANDIDATE_GITHUB, DEMO_ORG_ID, ETEN_MEMBER_ID, ORG_MEMBERS, PLANS, ORGANISATIONS, DEMO_CONSULTANT_ID } from '@/data/recruiter/sample';
import { decodeGithub, readSignedGithub } from '@/lib/githubEvidence';
import { RECRUITER_ROLE_LABEL } from '@/domain/recruiter/permissions';
import type { GithubSummary, SkillEvidence, Application, EmploymentType, Stage, Vacancy, VacancyCompetency, VacancyStatus, WorkArrangement } from '@/domain/recruiter/types';
import type { ProficiencyLevel } from '@/domain/types';
import { MatchPanel, RequireWorkspace, SampleTag, StagePill, VacancyMeta, candidateById, skillName, OrgBadge } from './common';

/** The employer principal comes from useEmployer() (active organisation). In production: the shared session + rc_organisation_member. */
const CONSULTANT: Principal = { userId: DEMO_CONSULTANT_ID, role: 'consultant', organisationIds: [], assignedOrganisationIds: ['org-savanna', 'org-orbit'] };

function useEmployerData() {
  const { s } = useRecruiter();
  const { principal } = useEmployer();
  const vacancies = useMemo(() => scoped(principal, s.vacancies), [s.vacancies, principal]);
  const applications = useMemo(() => scoped(principal, s.applications), [s.applications, principal]);
  return { vacancies, applications };
}

/* ── Overview ─────────────────────────────────────────────────────── */
export function EmployerOverviewView() {
  return <RequireWorkspace ws="employer"><EmployerOverview /></RequireWorkspace>;
}
function EmployerOverview() {
  const { s } = useRecruiter();
  const { vacancies, applications } = useEmployerData();
  const live = vacancies.filter((v) => v.status === 'published');
  const active = applications.filter((a) => !['hired', 'rejected', 'withdrawn'].includes(a.stage));
  const interviews = s.interviews.filter((i) => applications.some((a) => a.id === i.applicationId) && i.status === 'scheduled');
  const newApps = applications.filter((a) => a.stage === 'new');
  const { org, plan, actor } = useEmployer();
  return (
    <>
      <VerificationNotice />
      <section className="rc-welcome">
        <div>
          <p style={{ color: 'var(--rc-mint)', fontWeight: 700 }}>{org.name} · employer workspace</p>
          <h1>Good afternoon, {actor.split(' ')[0]}</h1>
          <p style={{ marginTop: 8 }}>{newApps.length} new {newApps.length === 1 ? 'application needs' : 'applications need'} a first review, and {interviews.length} {interviews.length === 1 ? 'interview is' : 'interviews are'} coming up.</p>
          <div className="rc-welcome-act">
            <AppLink href={RR.employerPostJob} className="btn btn-mint"><Icon name="plus" size={16} /> Post a job</AppLink>
            <AppLink href={RR.employerPipeline} className="btn btn-outline-light">Open pipeline</AppLink>
            <AppLink href={RR.employerTalent} className="btn btn-outline-light">Find talent</AppLink>
          </div>
        </div>
        <div className="rc-welcome-side">
          <span className="muted small">Plan</span><b>{plan.name} <span className="muted small">(pilot)</span></b>
          <span className="muted small">{live.length} of {plan.activeVacancies ?? 'unlimited'} active vacancies used · talent discovery {plan.discovery}</span>
        </div>
      </section>
      <HiringJourney />
      <div className="stats">
        <Stat label="Published vacancies" value={live.length} note={`${vacancies.filter((v) => v.status === 'draft').length} draft`} tone="brand" />
        <Stat label="Active applications" value={active.length} note={`${newApps.length} new`} />
        <Stat label="Interviews scheduled" value={interviews.length} />
        <Stat label="Hires recorded" value={applications.filter((a) => a.stage === 'hired').length} note="Confirmed by your team only" />
      </div>
      <div className="grid g-3-2">
        <Card title="Pipeline by stage" sub="Calculated from your applications">
          <div className="hbars">
            {ACTIVE_STAGES.map((st) => {
              const c = applications.filter((a) => a.stage === st).length;
              return <div key={st} className="hbar-row" style={{ gridTemplateColumns: '120px 1fr 30px' }}><span className="small">{stageLabel(st)}</span><span className="hbar-track"><span style={{ width: `${Math.min(100, c * 25)}%`, background: 'var(--rc-teal)' }} /></span><span className="num small">{c}</span></div>;
            })}
          </div>
        </Card>
        <Card title="Needs your attention">
          <ul className="list compact">
            {newApps.map((a) => {
              const c = candidateById(a.candidateId); const v = vacancies.find((x) => x.id === a.vacancyId);
              return <li key={a.id} className="list-row"><span className="rc-av">{c?.initials}</span><div className="list-col grow"><b className="small">{c?.name}</b><span className="muted small">New application · {v?.title}</span></div><AppLink href={RR.employerPipeline} className="link-rc small">Review</AppLink></li>;
            })}
            {interviews.map((i) => {
              const a = applications.find((x) => x.id === i.applicationId)!; const c = candidateById(a.candidateId);
              return <li key={i.id} className="list-row"><span className="ico-tile t-mentorship"><Icon name="calendar" size={18} /></span><div className="list-col grow"><b className="small">Interview with {c?.name}</b><span className="muted small">{new Date(i.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {i.format}</span></div></li>;
            })}
            {!newApps.length && !interviews.length && <li className="muted small">Nothing waiting. Good work.</li>}
          </ul>
        </Card>
      </div>
      <Card title="Recent activity" sub="Every recruitment action is recorded">
        <ul className="timeline">
          {s.audit.filter((e) => e.organisationId === org.id).slice(0, 6).map((e) => (
            <li key={e.id}><span className="tl-dot"><Icon name="check" size={14} /></span><div><b className="small">{e.action.replace(/[._]/g, ' ')}</b><span className="muted small">{e.actor}{e.detail ? ` · ${e.detail}` : ''}</span><span className="tl-date">{new Date(e.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div></li>
          ))}
        </ul>
      </Card>
    </>
  );
}

/* ── Vacancies ────────────────────────────────────────────────────── */
export function EmployerVacanciesView() { return <RequireWorkspace ws="employer"><Vacancies /></RequireWorkspace>; }
function Vacancies() {
  const { setVacancyStatus } = useRecruiter();
  const { vacancies, applications } = useEmployerData();
  const { org } = useEmployer();
  const [tab, setTab] = useState<'all' | VacancyStatus>('all');
  const [editing, setEditing] = useState<Vacancy | null>(null);
  const rows = vacancies.filter((v) => tab === 'all' || v.status === tab);
  const count = (st: VacancyStatus) => vacancies.filter((v) => v.status === st).length;
  return (
    <>
      <VerificationNotice />
      <PageHead kicker={org.name} title="Job vacancies" lead="Only published vacancies appear on the public jobs page. Use Skills to change what each role requires." actions={<AppLink href={RR.employerPostJob} className="btn btn-primary"><Icon name="plus" size={16} /> Post a job</AppLink>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'All', count: vacancies.length }, { id: 'published', label: 'Published', count: count('published') }, { id: 'draft', label: 'Drafts', count: count('draft') }, { id: 'paused', label: 'Paused', count: count('paused') }, { id: 'closed', label: 'Closed', count: count('closed') }]} />
      <Card>
        <div className="scroll"><table className="tbl stk">
          <thead><tr><th>Vacancy</th><th>Status</th><th>Arrangement</th><th>Applications</th><th>Closes</th><th /></tr></thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id}>
                <td><b>{v.title}</b><span className="block muted small">{v.location}{v.roleTemplateId ? ` · from ETEN role "${roleById(v.roleTemplateId)?.title}"` : ''}</span></td>
                <td><span className={`pill ${v.status === 'published' ? 'pill-ok' : v.status === 'draft' ? 'pill-warn' : ''}`}>{v.status}</span></td>
                <td>{ARRANGEMENT_LABEL[v.arrangement]}</td>
                <td>{applications.filter((a) => a.vacancyId === v.id).length}</td>
                <td>{v.closesAt ?? '—'}</td>
                <td><div className="row-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(v)}>Skills ({v.competencies.filter((c) => c.required).length} required)</button>
                  {v.status !== 'published' && v.status !== 'closed' && <button className="btn btn-soft btn-sm" onClick={() => setVacancyStatus(v.id, 'published')}>Publish</button>}
                  {v.status === 'published' && <><AppLink href={RR.job(v.id)} className="btn btn-ghost btn-sm">Public page</AppLink><button className="btn btn-ghost btn-sm" onClick={() => setVacancyStatus(v.id, 'paused')}>Pause</button></>}
                  {(v.status === 'published' || v.status === 'paused') && <button className="btn btn-ghost btn-sm" onClick={() => setVacancyStatus(v.id, 'closed')}>Close</button>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!rows.length && <Empty title="No vacancies here" />}
      </Card>
      <RequirementsModal vacancy={editing} onClose={() => setEditing(null)} />
    </>
  );
}

/* ── Post a job ───────────────────────────────────────────────────── */
export function PostJobView() { return <RequireWorkspace ws="employer"><PostJob /></RequireWorkspace>; }
function PostJob() {
  const { saveVacancy } = useRecruiter();
  const { org, verified } = useEmployer();
  const { go } = useNav();
  const [templateId, setTemplateId] = useState('');
  const [f, setF] = useState({ title: '', summary: '', location: 'Lagos', arrangement: 'hybrid' as WorkArrangement, employmentType: 'full_time' as EmploymentType, experience: '', closesAt: '2027-02-28', salaryMin: '', salaryMax: '' });
  const [comps, setComps] = useState<VacancyCompetency[]>([]);
  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const r = roleById(id);
    if (!r) return;
    setComps(competenciesFromRole(r));
    setF((x) => ({ ...x, title: x.title || r.title, summary: x.summary || r.summary, experience: x.experience || r.entryExpectations }));
  };
  const valid = f.title.trim().length > 2 && f.summary.trim().length > 10 && comps.some((c) => c.required);
  const save = (status: VacancyStatus) => {
    if (!valid) return;
    const role = roleById(templateId);
    saveVacancy({
      title: f.title.trim(), summary: f.summary.trim(), roleTemplateId: templateId || undefined, domainId: role?.domainId ?? 'cloud',
      responsibilities: role?.responsibilities ?? [], location: f.location, arrangement: f.arrangement, employmentType: f.employmentType,
      salary: f.salaryMin && f.salaryMax ? { min: Number(f.salaryMin), max: Number(f.salaryMax), currency: 'NGN', period: 'month' } : undefined,
      experience: f.experience, competencies: comps, status, closesAt: f.closesAt, managed: false,
    });
    go(RR.employerVacancies);
  };
  return (
    <>
      <VerificationNotice />
      <PageHead kicker={org.name} title="Post a job" lead="Start from a standard role and the skills are filled in for you, using the same framework candidates are assessed against. You can change everything." />
      <div className="grid g-3-2">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); save('published'); }}>
          <Card title="1. Start from a role (optional)">
            <Field label="Standard role" hint="Copies the role's skills: core skills become required, supporting skills become preferred. Roles come from the ETEN skills framework.">
              <select className="inp" value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
                <option value="">Write my own requirements</option>
                {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.stage})</option>)}
              </select>
            </Field>
          </Card>
          <Card title="2. Vacancy details">
            <Field label="Job title"><input className="inp" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Summary"><textarea className="inp" rows={3} required value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Location"><input className="inp" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
              <Field label="Work arrangement"><select className="inp" value={f.arrangement} onChange={(e) => setF({ ...f, arrangement: e.target.value as WorkArrangement })}><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></select></Field>
              <Field label="Employment type"><select className="inp" value={f.employmentType} onChange={(e) => setF({ ...f, employmentType: e.target.value as EmploymentType })}><option value="full_time">Full-time</option><option value="part_time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option></select></Field>
              <Field label="Application deadline"><input className="inp" type="date" value={f.closesAt} min={RC_TODAY} onChange={(e) => setF({ ...f, closesAt: e.target.value })} /></Field>
              <Field label="Monthly salary from (₦)" hint="Optional. Leave blank to not disclose."><input className="inp" inputMode="numeric" value={f.salaryMin} onChange={(e) => setF({ ...f, salaryMin: e.target.value.replace(/\D/g, '') })} /></Field>
              <Field label="Monthly salary to (₦)"><input className="inp" inputMode="numeric" value={f.salaryMax} onChange={(e) => setF({ ...f, salaryMax: e.target.value.replace(/\D/g, '') })} /></Field>
            </div>
            <Field label="Experience"><input className="inp" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} /></Field>
          </Card>
          <Card title="3. Skills you need" sub="Separate what is required from what is preferred. Use skills, not personal characteristics.">
            <CompetencyEditor value={comps} onChange={setComps} />
          </Card>
          <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
            <button className="btn btn-primary" disabled={!valid || !verified} title={verified ? undefined : 'Available once your organisation is verified'}><Icon name="globe" size={16} /> Publish vacancy</button>
            <button type="button" className="btn btn-ghost" disabled={!valid} onClick={() => save('draft')}>Save as draft</button>
            {!valid && <span className="muted small">Add a title, a summary and at least one required skill.</span>}
          </div>
        </form>
        <aside className="stack">
          <Card title="Preview on the jobs page">
            <div className="rc-job" style={{ padding: 0, border: 0 }}>
              <OrgBadge organisationId={org.id} />
              <h3>{f.title || 'Job title'}</h3>
              <p className="muted small">{f.summary || 'Your summary appears here.'}</p>
              <VacancyMeta v={{ location: f.location, arrangement: f.arrangement, employmentType: f.employmentType, salary: f.salaryMin && f.salaryMax ? { min: Number(f.salaryMin), max: Number(f.salaryMax), currency: 'NGN', period: 'month' } : undefined } as Vacancy} />
              <div className="chips">{comps.filter((c) => c.required).map((c) => <span key={c.skillId} className="chip chip-skill">{skillName(c.skillId)}</span>)}</div>
            </div>
          </Card>
          <Card title="Who could you reach?"><TalentPoolPreview competencies={comps} compact /></Card>
          <p className="notice"><Icon name="info" size={18} /><span>Publishing needs the <b>publish vacancy</b> permission. Hiring managers can draft; administrators and recruiters publish.</span></p>
        </aside>
      </div>
    </>
  );
}

/* ── Pipeline (ATS) ───────────────────────────────────────────────── */
export function PipelineView() { return <RequireWorkspace ws="employer"><Pipeline /></RequireWorkspace>; }
function Pipeline() {
  const { s } = useRecruiter();
  const { vacancies, applications } = useEmployerData();
  const withApps = vacancies.filter((v) => v.status !== 'draft');
  const [vid, setVid] = useState(withApps[0]?.id ?? '');
  const [sel, setSel] = useState<string | null>(null);
  const v = vacancies.find((x) => x.id === vid);
  const apps = applications.filter((a) => a.vacancyId === vid);
  const ev = useSkillEvidence();
  const { org } = useEmployer();
  const selApp = apps.find((a) => a.id === sel);
  return (
    <>
      <PageHead kicker="Applicant tracking" title="Candidate pipeline" lead="Move candidates through the stages. Every move is recorded with who made it and why." actions={
        <select className="sel" value={vid} onChange={(e) => { setVid(e.target.value); setSel(null); }} aria-label="Vacancy">{withApps.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>} />
      {v && (
        <>
          <div className="rc-outcomes">
            {(['hired', 'rejected', 'withdrawn'] as Stage[]).map((st) => <span key={st} className="pill">{stageLabel(st)}: {apps.filter((a) => a.stage === st).length}</span>)}
            <span className="pill pill-teal">{apps.length} applications</span>
          </div>
          <div className="rc-board" role="list" aria-label="Pipeline stages">
            {ACTIVE_STAGES.map((st) => {
              const col = apps.filter((a) => a.stage === st);
              return (
                <div key={st} className="rc-col" role="listitem">
                  <div className="rc-col-h"><span>{stageLabel(st)}</span><span className="tab-count">{col.length}</span></div>
                  {col.map((a) => {
                    const c = candidateById(a.candidateId)!;
                    const m = explainMatch(v, ev(a.candidateId));
                    return (
                      <button key={a.id} className={`rc-cand ${sel === a.id ? 'sel' : ''}`} onClick={() => setSel(a.id)} aria-pressed={sel === a.id}>
                        <span className="rc-cand-who"><span className="rc-av">{c.initials}</span><span><b>{c.name}</b><small>{c.headline}</small></span></span>
                        <span className="small"><b style={{ color: 'var(--p-validated)' }}>{m.requiredMetVerified}</b><span className="muted">/{m.required} required verified</span>{m.requiredMetAny > m.requiredMetVerified && <span className="muted"> · +{m.requiredMetAny - m.requiredMetVerified} self-reported</span>}</span>
                        <span className="muted small">{a.source === 'eten_invitation' ? 'Via ETEN invitation' : a.source === 'managed_sourcing' ? 'Expervia sourcing' : 'Job page'} · {a.submittedAt}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {selApp ? <><JourneyMark mark="evidence" /><ApplicationPanel key={selApp.id} app={selApp} vacancy={v} /></> : <p className="muted small">Select a candidate to see their evidence, notes and history.</p>}
          <EvidenceGuide />
          <p className="sample-note"><Icon name="info" size={13} /> Sample candidates. Only applications to {org.name} vacancies are visible here: other organisations' data is isolated. {s.applications.length - applications.length} applications belong to other organisations.</p>
        </>
      )}
    </>
  );
}

function ApplicationPanel({ app, vacancy }: { app: Application; vacancy: Vacancy }) {
  const { s, moveStage, addNote, scheduleInterview } = useRecruiter();
  const ev = useSkillEvidence();
  const c = candidateById(app.candidateId)!;
  const [note, setNote] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [ivOpen, setIvOpen] = useState(false);
  const [iv, setIv] = useState({ at: '2026-12-22T10:00', format: 'video' as 'video' | 'onsite' | 'phone' });
  const nxt = nextStage(app.stage);
  const history = s.stageEvents.filter((e) => e.applicationId === app.id);
  const fb = summariseScorecards(s.interviews.filter((i) => i.applicationId === app.id).flatMap((i) => i.scorecards ?? []));
  const final = ['hired', 'rejected', 'withdrawn'].includes(app.stage);
  return (
    <div className="grid g-3-2">
      <Card title={<span className="rc-cand-who"><span className="rc-av rc-av-lg">{c.initials}</span><span><b style={{ fontSize: 18 }}>{c.name}</b><small>{c.headline} · {c.location} · {c.yearsExperience} yrs</small></span></span>} action={<StagePill stage={app.stage} />}>
        {c.etenMember && <p className="notice"><Icon name="link" size={18} /><span>Skills below come from this candidate's <b>ETEN Talent Intelligence</b> record, shared because they applied. Labels show where each level came from.</span></p>}
        <MatchPanel vacancy={vacancy} skills={ev(app.candidateId)} />
      </Card>
      <div className="stack">
        <Card title="Decide the next step" sub="People make every decision. Nothing moves automatically.">
          {final ? <p className="muted small">{stageLabel(app.stage)} is a final outcome.</p> : (
            <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
              {nxt && <button className="btn btn-primary btn-sm" onClick={() => moveStage(app.id, nxt)}>Move to {stageLabel(nxt)}</button>}
              <select className="sel" value="" onChange={(e) => e.target.value && moveStage(app.id, e.target.value as Stage)} aria-label="Move to another stage">
                <option value="">Move to…</option>
                {STAGES.filter((st) => st.id !== 'rejected' && st.id !== 'withdrawn' && checkTransition(app.stage, st.id).ok).map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
              </select>
              <button className="btn btn-ghost btn-sm" onClick={() => setIvOpen(true)}><Icon name="calendar" size={15} /> Schedule interview</button>
              <button className="btn btn-ghost btn-sm" style={{ color: 'var(--bad)' }} onClick={() => setRejectOpen(true)}>Reject</button>
            </div>
          )}
        </Card>
        {fb.count > 0 && (
          <Card title="Interview feedback" sub="From your panel's scorecards" action={<AppLink href={RR.employerInterviews} className="link-rc small">Interviews</AppLink>}>
            <p className="small" style={{ margin: 0 }}><b>{fb.average}/4</b> average across {fb.count} {fb.count === 1 ? 'scorecard' : 'scorecards'} · {(Object.keys(fb.recommendations) as (keyof typeof fb.recommendations)[]).filter((r) => fb.recommendations[r]).map((r) => `${fb.recommendations[r]} ${RECOMMENDATION_LABEL[r].toLowerCase()}`).join(', ')}</p>
          </Card>
        )}
        <Card title="Internal notes" sub="Visible to your team only">
          <ul className="list compact">{app.notes.map((n, i) => <li key={i} className="small"><b>{n.by}</b> <span className="muted">· {n.at}</span><span className="block">{n.text}</span></li>)}{!app.notes.length && <li className="muted small">No notes yet.</li>}</ul>
          <form className="filters" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { addNote(app.id, note.trim()); setNote(''); } }}>
            <input className="inp" style={{ flex: 1 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Note" />
            <button className="btn btn-soft btn-sm" disabled={!note.trim()}>Add</button>
          </form>
        </Card>
        <Card title="Activity history">
          <ul className="timeline">
            {history.map((h) => <li key={h.id}><span className="tl-dot"><Icon name="arrow" size={13} /></span><div><span className="small"><b>{h.from ? stageLabel(h.from) : 'Applied'} → {stageLabel(h.to)}</b></span><span className="muted small">{h.actor}{h.reason ? ` · ${h.reason}` : ''}</span><span className="tl-date">{new Date(h.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div></li>)}
            <li><span className="tl-dot"><Icon name="send" size={13} /></span><div><span className="small"><b>Application received</b></span><span className="tl-date">{app.submittedAt}</span></div></li>
          </ul>
        </Card>
      </div>
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title={`Reject ${c.name}?`} footer={<><button className="btn btn-ghost" onClick={() => setRejectOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={!reason} onClick={() => { moveStage(app.id, 'rejected', reason); setRejectOpen(false); }}>Record rejection</button></>}>
        <p className="small">A reason is required and is kept in the activity history. Use job-related reasons only.</p>
        <Field label="Reason"><select className="inp" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose…</option><option>Required skills not met</option><option>Experience below what the role needs</option><option>Another candidate was a closer fit</option><option>Candidate unavailable for the start date</option><option>Vacancy closed</option></select></Field>
      </Modal>
      <Modal open={ivOpen} onClose={() => setIvOpen(false)} title={`Schedule an interview with ${c.name}`} footer={<><button className="btn btn-ghost" onClick={() => setIvOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={() => { scheduleInterview(app.id, new Date(iv.at).toISOString(), iv.format); setIvOpen(false); }}>Schedule</button></>}>
        <div className="form-grid">
          <Field label="Date and time"><input className="inp" type="datetime-local" value={iv.at} onChange={(e) => setIv({ ...iv, at: e.target.value })} /></Field>
          <Field label="Format"><select className="inp" value={iv.format} onChange={(e) => setIv({ ...iv, format: e.target.value as typeof iv.format })}><option value="video">Video</option><option value="onsite">On-site</option><option value="phone">Phone</option></select></Field>
        </div>
        <p className="muted small">Calendar and email invitations connect once a provider is approved.</p>
      </Modal>
    </div>
  );
}

/* ── Talent discovery (employer + consultant) ─────────────────────── */
function EmployerTalent() {
  const { principal } = useEmployer();
  return <><JourneyMark mark="search" /><Talent principal={principal} /></>;
}
export function TalentView() {
  const { s, loaded } = useRecruiter();
  if (!loaded) return null;
  if (s.workspace === 'consultant') return <Talent principal={CONSULTANT} />;
  return <RequireWorkspace ws="employer"><EmployerTalent /></RequireWorkspace>;
}
/** GitHub summaries: sample candidates from sample data; the shared ETEN member from their own connection in this browser. */
const githubOf = (id: string): GithubSummary | undefined => {
  if (id !== ETEN_MEMBER_ID) return CANDIDATE_GITHUB[id];
  const g = decodeGithub(readSignedGithub());
  return g ? { login: g.login, profileUrl: g.profileUrl, languages: g.languages, topRepos: g.topRepos, status: 'not_reviewed' } : undefined;
};

function Talent({ principal }: { principal: Principal }) {
  const { s, inviteCandidate, addToShortlist } = useRecruiter();
  const ev = useSkillEvidence();
  const myVacancies = scoped(principal, s.vacancies).filter((v) => v.status === 'published');
  const [vid, setVid] = useState(myVacancies[0]?.id ?? '');
  const [q, setQ] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const v = myVacancies.find((x) => x.id === vid);
  const isConsultant = principal.role === 'consultant';
  const eng = s.engagements.find((e) => v && e.vacancyIds.includes(v.id));

  // Discovery cards exist ONLY for candidates with an active opt-in (toDiscoveryCard returns null otherwise).
  const cards = CANDIDATES.map((c) => toDiscoveryCard(c, s.consents.find((x) => x.candidateId === c.candidateId), ev(c.candidateId), githubOf(c.candidateId))).filter((x): x is NonNullable<typeof x> => !!x)
    .filter((c) => !q || `${c.name} ${c.headline} ${c.skills.map((k) => skillName(k.skillId)).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .filter((c) => !verifiedOnly || c.verifiedSkillCount > 0)
    .map((c) => ({ c, m: v ? explainMatch(v, c.skills) : null }))
    .sort((a, b) => (b.m?.requiredMetVerified ?? 0) - (a.m?.requiredMetVerified ?? 0) || (b.m?.requiredMetAny ?? 0) - (a.m?.requiredMetAny ?? 0));

  return (
    <>
      <PageHead kicker={isConsultant ? 'Expervia Recruitment Services' : 'Talent discovery'} title="Find talent" lead="Only professionals who have turned on recruiter discovery appear here. ETEN membership alone never makes someone searchable." />
      <div className="filters">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search skills, titles or names" aria-label="Search talent" /></label>
        <select className="sel" value={vid} onChange={(e) => setVid(e.target.value)} aria-label="Compare against vacancy">{myVacancies.map((x) => <option key={x.id} value={x.id}>Compare with: {x.title}</option>)}</select>
        <label className="toggle small"><input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} /> Has verified skills</label>
      </div>
      <p className="muted small">{cards.length} consenting {cards.length === 1 ? 'professional' : 'professionals'} · sorted by verified evidence for the selected vacancy, then by self-reported skills. This is an order for review, not a ranking or decision.</p>
      <div className="rc-talent">
        {cards.map(({ c, m }) => (
          <article key={c.candidateId} className="rc-tcard">
            <span className="rc-cand-who"><span className="rc-av">{c.initials}</span><span><b>{c.name}</b><small>{c.headline} · {c.yearsExperience} yrs</small></span></span>
            <div className="rc-job-meta"><span><Icon name="pin" size={14} />{c.location}</span><span><Icon name="clock" size={14} />{AVAILABILITY_LABEL[c.availability]}</span><SampleTag>Sample</SampleTag></div>
            <span className="rc-consent-tag"><Icon name="check" size={13} /> Opted in to discovery · shares {c.scope === 'card' ? 'discovery card' : 'card and profile'}</span>
            <SkillChips skills={c.skills} />
            {c.github && (
              <p className="small" style={{ margin: 0 }}>
                <b>GitHub</b> <span className="muted">(shared by the candidate · not reviewed)</span>{' '}
                <a href={c.github.profileUrl} target="_blank" rel="noopener noreferrer">@{c.github.login}</a>
                {c.github.languages.length > 0 && <> · {c.github.languages.slice(0, 3).map((l) => l.name).join(', ')}</>}
                {c.github.topRepos[0] && <> · latest: <a href={c.github.topRepos[0].url} target="_blank" rel="noopener noreferrer">{c.github.topRepos[0].name}</a></>}
              </p>
            )}
            {m && v && (
              <>
                <div className="rc-mbar" role="img" aria-label="Match coverage"><span className="v" style={{ width: `${m.verifiedCoverage * 100}%` }} /><span className="s" style={{ width: `${(m.claimedCoverage - m.verifiedCoverage) * 100}%` }} /></div>
                <p className="small">{m.summary}</p>
              </>
            )}
            <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === c.candidateId ? null : c.candidateId)}>{open === c.candidateId ? 'Hide' : 'Explain'} match</button>
              {v && <button className="btn btn-primary btn-sm" onClick={() => { setInvite(c.candidateId); setMsg(`Hello ${c.name.split(' ')[0]}, we think your skills fit our ${v.title} role. Would you like to apply?`); }}><Icon name="send" size={14} /> Invite to apply</button>}
              {isConsultant && eng && <button className="btn btn-soft btn-sm" onClick={() => addToShortlist(eng.id, c.candidateId)}>Add to shortlist</button>}
            </div>
            {open === c.candidateId && v && <MatchPanel vacancy={v} skills={c.skills} />}
          </article>
        ))}
      </div>
      {!cards.length && <Empty icon="search" title="No consenting professionals match">Try removing a filter.</Empty>}
      <Modal open={!!invite} onClose={() => setInvite(null)} title="Invite to apply" footer={<><button className="btn btn-ghost" onClick={() => setInvite(null)}>Cancel</button><button className="btn btn-primary" disabled={!msg.trim()} onClick={() => { if (invite && v) inviteCandidate(invite, v.id, msg); setInvite(null); }}>Send invitation</button></>}>
        <p className="small">The candidate can accept, decline or ignore. Their fuller profile is shared with you only if they accept.</p>
        <Field label="Message"><textarea className="inp" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
        <p className="muted small">No bulk messaging. Each invitation is logged.</p>
      </Modal>
    </>
  );
}

/** Skills grouped by evidence: verified levels are never mixed with self-reported ones. */
function SkillChips({ skills }: { skills: SkillEvidence[] }) {
  const ver = skills.filter((k) => isVerified(k.provenance));
  const own = skills.filter((k) => !isVerified(k.provenance));
  return (
    <div className="stack" style={{ gap: 6 }}>
      {ver.length > 0 && <div className="rc-skillrow"><span className="rc-skillrow-l v">Verified<small>assessed or evidence-validated</small></span><span className="chips">{ver.map((k) => <span key={k.skillId} className="chip rc-chip-v" title={k.source}>{skillName(k.skillId)} L{k.level}</span>)}</span></div>}
      {own.length > 0 && <div className="rc-skillrow"><span className="rc-skillrow-l">Own report<small>self-declared or self-assessed</small></span><span className="chips">{own.map((k) => <span key={k.skillId} className="chip rc-chip-s">{skillName(k.skillId)} L{k.level}</span>)}</span></div>}
    </div>
  );
}

/* ── Team & subscription ──────────────────────────────────────────── */
export function TeamView() { return <RequireWorkspace ws="employer"><Team /></RequireWorkspace>; }
function Team() {
  const { org, members, verified } = useEmployer();
  return (
    <>
      <VerificationNotice />
      <PageHead kicker={org.name} title="Organisation and team" />
      <div className="grid g-2">
        <Card title="Organisation profile">
          <dl className="rc-kv"><dt>Name</dt><dd>{org.name} {!org.adminName && <SampleTag>Sample</SampleTag>}</dd><dt>Industry</dt><dd>{org.industry}</dd><dt>Size</dt><dd>{org.sizeBand} people</dd><dt>Location</dt><dd>{org.location}</dd>{org.website && <><dt>Website</dt><dd>{org.website}</dd></>}<dt>Verification</dt><dd>{verified ? <span className="pill pill-ok">Verified</span> : <span className="pill pill-warn">Pending</span>}</dd><dt>Registered</dt><dd>{org.createdAt}</dd></dl>
        </Card>
        <Card title="Team members" sub="Each person signs in with their own Expervia account">
          <ul className="list compact">{members.map((m) => <li key={m.userId} className="list-row"><span className="rc-av">{m.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div className="list-col grow"><b className="small">{m.name}</b><span className="muted small">{RECRUITER_ROLE_LABEL[m.role]}</span></div>{m.status === 'invited' && <span className="pill pill-warn">Invited</span>}</li>)}</ul>
          <InviteTeamMember />
          <p className="muted small">Interviewers only see the candidates they interview. Hiring managers can draft vacancies but not publish them.</p>
        </Card>
      </div>
      <Card title="Plan" sub="Pilot pricing hypothesis. Payment processing is not switched on.">
        <div className="rc-plans">{PLANS.map((p) => <div key={p.id} className={`rc-plan ${p.id === org.planId ? 'feat' : ''}`}><div className="row-between"><h3>{p.name}</h3>{p.id === org.planId && <span className="pill pill-teal">Current</span>}</div><div className="rc-plan-price">{p.monthlyPriceNgn ? `₦${p.monthlyPriceNgn.toLocaleString('en-GB')}` : 'Quoted'} <small>{p.priceNote}</small></div><span className="muted small">{p.activeVacancies ?? 'Custom'} vacancies · {p.seats ?? 'Custom'} seats · discovery {p.discovery}</span></div>)}</div>
      </Card>
    </>
  );
}
