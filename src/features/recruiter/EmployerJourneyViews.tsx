'use client';
/**
 * The employer journey, end to end (Recruiter PRD §7.1):
 * register → vacancy → competencies → search consenting talent → review evidence → invite → interview → decide → track outcomes.
 *
 * Written so an employer gets value without knowing the ETEN ecosystem: plain language, one checklist that
 * shows the next step, and evidence labels explained in everyday words. Every list is scoped to the active
 * organisation (tenant isolation) and only consenting professionals are ever counted or shown.
 */
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/icons';
import { Card, Field, Modal, PageHead, Stat, Tabs, Empty, ProvenanceBadge } from '@/components/ui';
import { AppLink, useNav } from '@/lib/nav';
import { RR } from '@/lib/recruiterNav';
import { useEmployer, useRecruiter, useSkillEvidence, RC_TODAY } from '@/state/recruiterStore';
import { scoped } from '@/domain/recruiter/permissions';
import { explainMatch } from '@/domain/recruiter/matching';
import { stageLabel } from '@/domain/recruiter/pipeline';
import { competenciesFromRole } from '@/domain/recruiter/vacancy';
import {
  JOURNEY, LEVEL_PLAIN, RATING_LABEL, RECOMMENDATION_LABEL, SOURCE_LABEL, FUNNEL_LABEL,
  competencyWarnings, journeyStatus, offerChecks, outcomesCsv, recruitmentOutcomes, registrationIssues, scorecardIssues, summariseScorecards, talentPool,
  type FunnelStep, type RegistrationDraft,
} from '@/domain/recruiter/journey';
import { ROLES, SKILLS, roleById } from '@/data/taxonomy';
import { CANDIDATES, PLANS } from '@/data/recruiter/sample';
import { RECRUITER_ROLE_LABEL } from '@/domain/recruiter/permissions';
import type { Application, Interview, OrganisationMember, Recommendation, ScoreRating, Vacancy, VacancyCompetency } from '@/domain/recruiter/types';
import type { ProficiencyLevel } from '@/domain/types';
import { MatchPanel, RequireWorkspace, StagePill, candidateById, skillName } from './common';

const fmtWhen = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);

/** The active organisation's records, isolated from every other organisation. */
function useOrgData() {
  const { s } = useRecruiter();
  const { principal } = useEmployer();
  return useMemo(() => {
    const vacancies = scoped(principal, s.vacancies);
    const applications = scoped(principal, s.applications);
    const appIds = new Set(applications.map((a) => a.id));
    return {
      vacancies, applications,
      interviews: s.interviews.filter((i) => appIds.has(i.applicationId)),
      stageEvents: s.stageEvents.filter((e) => appIds.has(e.applicationId)),
      invitations: scoped(principal, s.invitations),
      offers: scoped(principal, s.offers),
      decisions: scoped(principal, s.decisions),
    };
  }, [s, principal]);
}

/** Marks a journey step done when its page is opened (search, evidence review, outcomes). */
export function JourneyMark({ mark }: { mark: string }) {
  const { s, markJourney } = useRecruiter();
  const done = (s.journeyMarks[s.activeOrgId] ?? []).includes(mark);
  useEffect(() => { if (s.workspace === 'employer' && !done) markJourney(mark); }, [s.workspace, done, mark, markJourney]);
  return null;
}

const STEP_HREF: Record<string, string> = {
  register: RR.employerTeam, vacancy: RR.employerPostJob, competencies: RR.employerVacancies, search: RR.employerTalent,
  evidence: RR.employerPipeline, invite: RR.employerInvitations, interview: RR.employerInterviews, decide: RR.employerDecisions, outcomes: RR.employerOutcomes,
};

/* ── Overview: the hiring journey checklist ───────────────────────── */
export function HiringJourney() {
  const { org, marks } = useEmployer();
  const d = useOrgData();
  const done = journeyStatus({ organisation: org, vacancies: d.vacancies, applications: d.applications, invitations: d.invitations, interviews: d.interviews, decisions: d.decisions, marks });
  const next = JOURNEY.find((st) => !done[st.id]);
  const count = JOURNEY.filter((st) => done[st.id]).length;
  return (
    <Card title="Your hiring journey" sub={`${count} of ${JOURNEY.length} steps done${next ? ` · next: ${next.title.toLowerCase()}` : ' · you have used every part of Recruiter'}`} className="rc-journey-card">
      <div className="rc-journey-bar" role="img" aria-label={`${count} of ${JOURNEY.length} steps done`}><span style={{ width: `${(count / JOURNEY.length) * 100}%` }} /></div>
      <ol className="rc-journey">
        {JOURNEY.map((st, i) => (
          <li key={st.id} className={done[st.id] ? 'done' : next?.id === st.id ? 'next' : ''}>
            <span className="rc-journey-n" aria-hidden="true">{done[st.id] ? <Icon name="check" size={14} /> : i + 1}</span>
            <div className="grow"><b className="small">{st.title}</b><span className="block muted small">{st.plain}</span></div>
            {next?.id === st.id ? <AppLink href={STEP_HREF[st.id]} className="btn btn-primary btn-sm">Start</AppLink>
              : <AppLink href={STEP_HREF[st.id]} className="link-rc small">{done[st.id] ? 'Open' : 'Go'}</AppLink>}
            <span className="sr-only">{done[st.id] ? 'Done' : 'Not done yet'}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Shown while an organisation is waiting for verification. */
export function VerificationNotice() {
  const { org, verified } = useEmployer();
  const { verifyOrganisation } = useRecruiter();
  if (verified) return null;
  return (
    <div className="notice rc-verify">
      <Icon name="clock" size={18} />
      <span className="grow"><b>{org.name} is being verified.</b> This usually takes one working day. Meanwhile you can draft vacancies, define skills and see how many people fit. Publishing jobs and inviting candidates open once verification is done, so candidates are only contacted by checked organisations.</span>
      <button className="btn btn-soft btn-sm" onClick={verifyOrganisation} title="Preview only: in production Expervia's team verifies the organisation">Preview: complete verification</button>
    </div>
  );
}

/* ── Competencies: shared editor and live talent-pool count ───────── */
export function TalentPoolPreview({ competencies, compact }: { competencies: VacancyCompetency[]; compact?: boolean }) {
  const { s } = useRecruiter();
  const ev = useSkillEvidence();
  const pool = talentPool(competencies, CANDIDATES, s.consents, ev);
  const hasReq = competencies.some((c) => c.required);
  return (
    <div className={`rc-pool ${compact ? 'compact' : ''}`} aria-live="polite">
      <span className="muted small">People open to offers who fit these skills</span>
      {hasReq ? (
        <div className="rc-pool-nums">
          <div><b>{pool.allRequiredVerified}</b><span>meet every required skill, <strong>checked by Expervia</strong></span></div>
          <div><b>{pool.allRequiredAny - pool.allRequiredVerified}</b><span>more meet them on their <strong>own rating</strong></span></div>
          <div><b>{Math.max(0, pool.closeFit - pool.allRequiredAny)}</b><span>meet at least half: worth a look</span></div>
        </div>
      ) : <p className="small" style={{ margin: 0 }}>Mark at least one skill as required to see who fits.</p>}
      <span className="muted small">Out of {pool.consenting} professionals who chose to be found. Counts only: names are shown in talent search, never before.</span>
    </div>
  );
}

export function CompetencyEditor({ value, onChange }: { value: VacancyCompetency[]; onChange: (v: VacancyCompetency[]) => void }) {
  const [add, setAdd] = useState('');
  const warnings = competencyWarnings(value);
  return (
    <div className="stack" style={{ gap: 12 }}>
      {value.length ? (
        <ul className="rc-req">
          {value.map((c, i) => (
            <li key={c.skillId}>
              <span><b>{skillName(c.skillId)}</b>
                <span className="block" style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select className="sel" value={c.targetLevel} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, targetLevel: Number(e.target.value) as ProficiencyLevel } : x)))} aria-label={`Level needed for ${skillName(c.skillId)}`}>
                    {([1, 2, 3, 4] as const).map((l) => <option key={l} value={l}>L{l} {LEVEL_PLAIN[l].name}</option>)}
                  </select>
                  <select className="sel" value={c.required ? 'r' : 'p'} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, required: e.target.value === 'r' } : x)))} aria-label={`Required or preferred: ${skillName(c.skillId)}`}><option value="r">Required</option><option value="p">Preferred</option></select>
                  <span className="muted small">{LEVEL_PLAIN[(c.targetLevel || 1) as 1 | 2 | 3 | 4].plain}</span>
                </span>
              </span>
              <button type="button" className="icon-btn" aria-label={`Remove ${skillName(c.skillId)}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><Icon name="x" size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted small">No skills yet. Start from a standard role or add skills below.</p>}
      <div className="filters">
        <select className="sel" value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Add a skill"><option value="">Add a skill…</option>{SKILLS.filter((k) => !value.some((c) => c.skillId === k.id)).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>
        <button type="button" className="btn btn-soft btn-sm" disabled={!add} onClick={() => { onChange([...value, { skillId: add, targetLevel: 2, required: true }]); setAdd(''); }}>Add</button>
      </div>
      {warnings.map((w) => <p key={w} className="notice" style={{ margin: 0 }}><Icon name="info" size={16} /><span className="small">{w}</span></p>)}
    </div>
  );
}

export function RequirementsModal({ vacancy, onClose }: { vacancy: Vacancy | null; onClose: () => void }) {
  const { updateCompetencies } = useRecruiter();
  const [comps, setComps] = useState<VacancyCompetency[]>(vacancy?.competencies ?? []);
  useEffect(() => { setComps(vacancy?.competencies ?? []); }, [vacancy]);
  if (!vacancy) return null;
  return (
    <Modal open onClose={onClose} title={`Skills for ${vacancy.title}`} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!comps.some((c) => c.required)} onClick={() => { updateCompetencies(vacancy.id, comps); onClose(); }}>Save requirements</button></>}>
      <p className="small">Required skills decide who fits. Preferred skills help you compare. Levels use the same four-step scale candidates are assessed on.</p>
      <CompetencyEditor value={comps} onChange={setComps} />
      <TalentPoolPreview competencies={comps} compact />
    </Modal>
  );
}

/** Plain-language key to the evidence labels, for employers who have never heard of ETEN. */
export function EvidenceGuide() {
  return (
    <details className="rc-guide">
      <summary><Icon name="info" size={15} /> How to read skill evidence</summary>
      <dl>
        <dt><ProvenanceBadge p="evidence_validated" compact /></dt><dd>An Expervia reviewer checked real work, such as a project, runbook or portfolio item.</dd>
        <dt><ProvenanceBadge p="formally_assessed" compact /></dt><dd>The person passed a structured Expervia skills assessment with a rubric.</dd>
        <dt><ProvenanceBadge p="self_assessed" compact /></dt><dd>The person rated themselves using a guided questionnaire. Not checked by anyone else.</dd>
        <dt><ProvenanceBadge p="self_declared" compact /></dt><dd>The person says they have this skill. Treat it as a claim to explore in interview.</dd>
      </dl>
      <p className="muted small">The first two count as <b>verified</b>. Recruiter never mixes verified and self-reported levels, and it never ranks or rejects anyone for you.</p>
    </details>
  );
}

/* ── 1. Register an organisation (public) ─────────────────────────── */
const INDUSTRIES = ['Banking and financial services', 'Fintech', 'Telecoms', 'Technology and software', 'Logistics and transport', 'Energy and utilities', 'Healthcare', 'Government and public sector', 'Education', 'Retail and consumer', 'Professional services', 'Other'];
const SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'] as const;
type TeamRow = { name: string; email: string; role: OrganisationMember['role'] };

export function RegisterOrganisationView() {
  const { s, registerOrganisation } = useRecruiter();
  const { go } = useNav();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<RegistrationDraft>({ name: '', industry: '', sizeBand: '', location: 'Lagos', website: '', adminName: '', adminEmail: '', adminTitle: '', agreements: { genuineRoles: false, jobRelated: false, consent: false } });
  const [roleId, setRoleId] = useState('');
  const [planId, setPlanId] = useState('professional');
  const [team, setTeam] = useState<TeamRow[]>([{ name: '', email: '', role: 'hiring_manager' }]);
  const [tried, setTried] = useState(false);
  const issues = registrationIssues(d, s.organisations.map((o) => o.name));
  const step0Ok = !issues.name && !issues.industry && !issues.sizeBand && !issues.location && !issues.adminName && !issues.adminEmail;
  const role = roleById(roleId);
  const comps = useMemo(() => (role ? competenciesFromRole(role) : []), [role]);
  const set = <K extends keyof RegistrationDraft>(k: K, v: RegistrationDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const err = (k: keyof typeof issues) => (tried && issues[k] ? <span className="rc-err">{issues[k]}</span> : null);

  const submit = () => {
    setTried(true);
    if (Object.keys(issues).length) return;
    registerOrganisation({
      ...d, planId, team: team.filter((t) => t.name.trim()), firstRoleId: roleId || undefined,
      firstVacancy: role ? { title: role.title, summary: role.summary, roleTemplateId: role.id, domainId: role.domainId, responsibilities: role.responsibilities, location: d.location, arrangement: 'hybrid', employmentType: 'full_time', experience: role.entryExpectations, competencies: comps, closesAt: '2027-03-31', managed: false } : undefined,
    });
    go(RR.employer);
  };

  const STEPS = ['Your organisation', 'Your first hire', 'Team and plan'];
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">For employers</p><h1>Register your organisation</h1><p>Three short steps. You will see who could fit your first role before you post anything. No payment is taken during the pilot.</p></div></div>
      <div className="rc-pagebody"><div className="rc-wrap">
        <ol className="rc-regsteps" aria-label="Registration steps">
          {STEPS.map((t, i) => <li key={t} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}><span>{i < step ? <Icon name="check" size={13} /> : i + 1}</span>{t}</li>)}
        </ol>
        <div className="grid g-3-2" style={{ marginTop: 18 }}>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (step === 0) { setTried(true); if (step0Ok) { setTried(false); setStep(1); } } else if (step === 1) setStep(2); else submit(); }} noValidate>
            {step === 0 && (
              <>
                <Card title="About the organisation">
                  <Field label="Registered name"><input className="inp" value={d.name} onChange={(e) => set('name', e.target.value)} autoComplete="organization" />{err('name')}</Field>
                  <div className="form-grid">
                    <Field label="Industry"><select className="inp" value={d.industry} onChange={(e) => set('industry', e.target.value)}><option value="">Choose…</option>{INDUSTRIES.map((x) => <option key={x}>{x}</option>)}</select>{err('industry')}</Field>
                    <Field label="Number of employees"><select className="inp" value={d.sizeBand} onChange={(e) => set('sizeBand', e.target.value as RegistrationDraft['sizeBand'])}><option value="">Choose…</option>{SIZES.map((x) => <option key={x} value={x}>{x}</option>)}</select>{err('sizeBand')}</Field>
                    <Field label="Head office city"><input className="inp" value={d.location} onChange={(e) => set('location', e.target.value)} />{err('location')}</Field>
                    <Field label="Website" hint="Optional. Helps us verify you faster."><input className="inp" type="url" value={d.website} onChange={(e) => set('website', e.target.value)} placeholder="https://" /></Field>
                  </div>
                </Card>
                <Card title="About you" sub="You become the organisation’s administrator.">
                  <div className="form-grid">
                    <Field label="Full name"><input className="inp" value={d.adminName} onChange={(e) => set('adminName', e.target.value)} autoComplete="name" />{err('adminName')}</Field>
                    <Field label="Job title" hint="Optional"><input className="inp" value={d.adminTitle} onChange={(e) => set('adminTitle', e.target.value)} /></Field>
                  </div>
                  <Field label="Work email" hint="We use the domain to verify the organisation."><input className="inp" type="email" value={d.adminEmail} onChange={(e) => set('adminEmail', e.target.value)} autoComplete="email" />{err('adminEmail')}</Field>
                  <p className="muted small">Already have an Expervia or ETEN account? You will sign in with it; no second password.</p>
                </Card>
              </>
            )}
            {step === 1 && (
              <Card title="Who do you want to hire first?" sub="Optional. Pick a standard role and we draft the vacancy and its skills for you. You can change everything later.">
                <Field label="Role">
                  <select className="inp" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
                    <option value="">Skip for now</option>
                    {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                  </select>
                </Field>
                {role && (
                  <>
                    <p className="small">{role.summary}</p>
                    <div className="chips">{comps.map((c) => <span key={c.skillId} className={`chip ${c.required ? 'chip-skill' : ''}`}>{skillName(c.skillId)} · L{c.targetLevel}{c.required ? '' : ' (preferred)'}</span>)}</div>
                    <TalentPoolPreview competencies={comps} />
                  </>
                )}
              </Card>
            )}
            {step === 2 && (
              <>
                <Card title="Invite your team" sub="Optional. Each person signs in with their own account and gets only the access their role needs.">
                  {team.map((t, i) => (
                    <div key={i} className="form-grid rc-team-row">
                      <Field label="Name"><input className="inp" value={t.name} onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></Field>
                      <Field label="Work email"><input className="inp" type="email" value={t.email} onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)))} /></Field>
                      <Field label="Role"><select className="inp" value={t.role} onChange={(e) => setTeam(team.map((x, j) => (j === i ? { ...x, role: e.target.value as TeamRow['role'] } : x)))}>
                        {(['recruiter', 'hiring_manager', 'interviewer'] as const).map((r) => <option key={r} value={r}>{RECRUITER_ROLE_LABEL[r]}</option>)}
                      </select></Field>
                    </div>
                  ))}
                  {team.length < 5 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTeam([...team, { name: '', email: '', role: 'interviewer' }])}><Icon name="plus" size={14} /> Add another person</button>}
                </Card>
                <Card title="Choose a plan" sub="Pilot test prices. Nothing is charged during the pilot.">
                  <div className="rc-plans">{PLANS.map((p) => (
                    <button type="button" key={p.id} className={`rc-plan rc-plan-pick ${planId === p.id ? 'feat' : ''}`} aria-pressed={planId === p.id} onClick={() => setPlanId(p.id)}>
                      <span className="row-between"><h3>{p.name}</h3>{planId === p.id && <span className="pill pill-teal">Selected</span>}</span>
                      <span className="rc-plan-price">{p.monthlyPriceNgn ? `₦${p.monthlyPriceNgn.toLocaleString('en-GB')}` : 'Quoted'} <small>{p.priceNote}</small></span>
                      <span className="muted small">{p.activeVacancies ?? 'Custom'} vacancies · {p.seats ?? 'Custom'} seats · talent search {p.discovery === 'none' ? 'not included' : p.discovery}</span>
                    </button>))}
                  </div>
                </Card>
                <Card title="Our commitments to candidates">
                  {([['genuineRoles', 'We will only contact candidates about genuine, open vacancies.'], ['jobRelated', 'We will make hiring decisions on job-related criteria, not personal characteristics.'], ['consent', 'We understand candidates share their information only with their consent, and we will not copy or reuse it elsewhere.']] as const).map(([k, label]) => (
                    <label key={k} className="toggle small rc-agree"><input type="checkbox" checked={d.agreements[k]} onChange={(e) => set('agreements', { ...d.agreements, [k]: e.target.checked })} /> {label}</label>
                  ))}
                  {err('agreements')}
                </Card>
              </>
            )}
            <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
              {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
              <button className="btn btn-primary">{step < 2 ? 'Continue' : 'Create employer account'} <Icon name="arrow" size={16} /></button>
              {tried && step === 0 && !step0Ok && <span className="rc-err">Check the highlighted fields.</span>}
            </div>
          </form>
          <aside className="stack">
            <Card title="What happens next">
              <ol className="rc-next small">
                <li><b>Right away:</b> your workspace opens with a step-by-step hiring checklist{role ? ` and a draft ${role.title} vacancy` : ''}.</li>
                <li><b>Within one working day:</b> Expervia verifies the organisation. Then you can publish jobs and invite candidates.</li>
                <li><b>Any time:</b> ask our consultants to run the search for you through Recruitment Services.</li>
              </ol>
            </Card>
            <p className="notice"><Icon name="lock" size={18} /><span className="small">Candidates are only visible if they chose to be found. You never get access to the wider ETEN community, its discussions or mentorship notes.</span></p>
          </aside>
        </div>
      </div></div>
    </>
  );
}

/* ── 6. Invitations ───────────────────────────────────────────────── */
export function InvitationsView() { return <RequireWorkspace ws="employer"><Invitations /></RequireWorkspace>; }
function Invitations() {
  const { simulateInvitationReply } = useRecruiter();
  const { org } = useEmployer();
  const d = useOrgData();
  const [tab, setTab] = useState<'all' | 'sent' | 'accepted' | 'declined'>('all');
  const rows = d.invitations.filter((i) => tab === 'all' || i.status === tab).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const n = (st: string) => d.invitations.filter((i) => i.status === st).length;
  const acc = n('accepted'); const dec = n('declined');
  return (
    <>
      <PageHead kicker={org.name} title="Invitations" lead="Candidates you invited from talent search. They decide whether to apply; their fuller profile reaches you only if they accept." actions={<AppLink href={RR.employerTalent} className="btn btn-primary"><Icon name="search" size={16} /> Find talent</AppLink>} />
      <div className="stats">
        <Stat label="Sent" value={d.invitations.length} />
        <Stat label="Awaiting reply" value={n('sent')} />
        <Stat label="Accepted" value={acc} tone="ok" note="Now in your pipeline" />
        <Stat label="Acceptance rate" value={pct(acc + dec ? acc / (acc + dec) : null)} note="Of replies received" />
      </div>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'All', count: d.invitations.length }, { id: 'sent', label: 'Awaiting', count: n('sent') }, { id: 'accepted', label: 'Accepted', count: acc }, { id: 'declined', label: 'Declined', count: dec }]} />
      <Card>
        <div className="scroll"><table className="tbl stk">
          <thead><tr><th>Candidate</th><th>Vacancy</th><th>Sent</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.map((i) => {
            const c = candidateById(i.candidateId); const v = d.vacancies.find((x) => x.id === i.vacancyId);
            return (
              <tr key={i.id}>
                <td><span className="rc-cand-who"><span className="rc-av">{c?.initials}</span><span><b>{c?.name}</b><small>{c?.headline}</small></span></span></td>
                <td>{v?.title}</td>
                <td>{i.sentAt}<span className="block muted small">expires {i.expiresAt}</span></td>
                <td><span className={`pill ${i.status === 'accepted' ? 'pill-ok' : i.status === 'declined' ? 'pill-bad' : 'pill-warn'}`}>{i.status === 'sent' ? 'Awaiting reply' : i.status}</span></td>
                <td><div className="row-actions">
                  {i.status === 'accepted' && <AppLink href={RR.employerPipeline} className="btn btn-ghost btn-sm">Open pipeline</AppLink>}
                  {i.status === 'sent' && (c?.candidateId === 'ETEN-004817'
                    ? <span className="muted small">Adaeze replies from her candidate dashboard</span>
                    : <><button className="btn btn-soft btn-sm" onClick={() => simulateInvitationReply(i.id, true)} title="Preview only">Preview: accept</button><button className="btn btn-ghost btn-sm" onClick={() => simulateInvitationReply(i.id, false)} title="Preview only">Preview: decline</button></>)}
                </div></td>
              </tr>
            );
          })}</tbody>
        </table></div>
        {!rows.length && <Empty icon="send" title="No invitations here">Open talent search, compare people with a vacancy and invite the ones who fit.</Empty>}
      </Card>
      <p className="sample-note"><Icon name="info" size={13} /> Sample candidates cannot sign in to this preview, so the “Preview” buttons play their reply. In production only the candidate can answer. When someone declines you are told only that they declined.</p>
    </>
  );
}

/* ── 7. Interviews ────────────────────────────────────────────────── */
export function InterviewsView() { return <RequireWorkspace ws="employer"><Interviews /></RequireWorkspace>; }
function Interviews() {
  const { scheduleInterview } = useRecruiter();
  const { org, members } = useEmployer();
  const d = useOrgData();
  const [tab, setTab] = useState<'upcoming' | 'feedback' | 'completed' | 'cancelled'>('upcoming');
  const [newOpen, setNewOpen] = useState(false);
  const [card, setCard] = useState<Interview | null>(null);
  const [resched, setResched] = useState<Interview | null>(null);
  const [cancel, setCancel] = useState<Interview | null>(null);
  const upcoming = d.interviews.filter((i) => i.status === 'scheduled' && i.at >= `${RC_TODAY}T00:00`);
  // Past scheduled interviews still waiting for scorecards.
  const feedback = d.interviews.filter((i) => i.status === 'scheduled' && i.at < `${RC_TODAY}T00:00`);
  const rows = (tab === 'upcoming' ? upcoming : tab === 'feedback' ? feedback : d.interviews.filter((i) => i.status === tab)).sort((a, b) => (tab === 'upcoming' ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at)));
  const eligible = d.applications.filter((a) => ['initial_review', 'screening', 'shortlisted', 'assessment', 'interview', 'final_review'].includes(a.stage));
  const [f, setF] = useState({ appId: '', at: '2026-12-22T10:00', format: 'video' as Interview['format'], durationMins: 45, where: '', panel: [] as string[] });
  const people = members.map((m) => m.name);

  return (
    <>
      <PageHead kicker={org.name} title="Interviews" lead="Schedule interviews, choose the panel and collect structured feedback against the vacancy’s skills. Candidates never see scorecards." actions={<button className="btn btn-primary" onClick={() => { setF({ ...f, appId: eligible[0]?.id ?? '', panel: people.slice(0, 1) }); setNewOpen(true); }} disabled={!eligible.length}><Icon name="calendar" size={16} /> Schedule interview</button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'upcoming', label: 'Upcoming', count: upcoming.length }, { id: 'feedback', label: 'Waiting for feedback', count: feedback.length }, { id: 'completed', label: 'Completed', count: d.interviews.filter((i) => i.status === 'completed').length }, { id: 'cancelled', label: 'Cancelled', count: d.interviews.filter((i) => i.status === 'cancelled').length }]} />
      <div className="stack">
        {rows.map((i) => {
          const a = d.applications.find((x) => x.id === i.applicationId)!; const c = candidateById(a.candidateId); const v = d.vacancies.find((x) => x.id === a.vacancyId);
          const sum = summariseScorecards(i.scorecards ?? []);
          return (
            <article key={i.id} className="rc-iv">
              <div className="rc-iv-when"><b>{new Date(i.at).toLocaleDateString('en-GB', { day: 'numeric' })}</b><span>{new Date(i.at).toLocaleDateString('en-GB', { month: 'short' })}</span></div>
              <div className="grow stack" style={{ gap: 6 }}>
                <span className="rc-cand-who"><span className="rc-av">{c?.initials}</span><span><b>{c?.name}</b><small>{v?.title} · <StagePill stage={a.stage} /></small></span></span>
                <span className="muted small"><Icon name="clock" size={13} /> {fmtWhen(i.at)} · {i.durationMins ?? 45} min · {i.format === 'video' ? 'Video' : i.format === 'onsite' ? 'On-site' : 'Phone'}{i.where ? ` · ${i.where}` : ''}</span>
                <span className="small"><b>Panel:</b> {i.panel.join(', ')}</span>
                {i.status === 'cancelled' && <span className="small muted">Cancelled: {i.cancelReason}</span>}
                {sum.count > 0 && (
                  <span className="small"><b>Feedback:</b> {sum.count} of {i.panel.length} scorecards · average {sum.average}/4 · {(Object.keys(sum.recommendations) as Recommendation[]).filter((r) => sum.recommendations[r]).map((r) => `${sum.recommendations[r]} ${RECOMMENDATION_LABEL[r].toLowerCase()}`).join(', ')}
                    {sum.split && <span className="pill pill-warn" style={{ marginLeft: 6 }}>Panel disagrees</span>}</span>
                )}
              </div>
              <div className="row-actions">
                {i.status !== 'cancelled' && <button className="btn btn-primary btn-sm" onClick={() => setCard(i)}>{(i.scorecards ?? []).length ? 'Add scorecard' : 'Submit scorecard'}</button>}
                {i.status === 'scheduled' && <><button className="btn btn-ghost btn-sm" onClick={() => setResched(i)}>Reschedule</button><button className="btn btn-ghost btn-sm" style={{ color: 'var(--bad)' }} onClick={() => setCancel(i)}>Cancel</button></>}
              </div>
            </article>
          );
        })}
        {!rows.length && <Card><Empty icon="calendar" title={tab === 'upcoming' ? 'No interviews coming up' : 'Nothing here'}>{tab === 'upcoming' ? 'Schedule one for a shortlisted candidate.' : ''}</Empty></Card>}
      </div>
      <EvidenceGuide />

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Schedule an interview" footer={<><button className="btn btn-ghost" onClick={() => setNewOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={!f.appId || !f.panel.length} onClick={() => { scheduleInterview(f.appId, new Date(f.at).toISOString(), f.format, { panel: f.panel, durationMins: f.durationMins, where: f.where || undefined }); setNewOpen(false); setTab('upcoming'); }}>Schedule</button></>}>
        <Field label="Candidate"><select className="inp" value={f.appId} onChange={(e) => setF({ ...f, appId: e.target.value })}>{eligible.map((a) => <option key={a.id} value={a.id}>{candidateById(a.candidateId)?.name} · {d.vacancies.find((v) => v.id === a.vacancyId)?.title} ({stageLabel(a.stage)})</option>)}</select></Field>
        <div className="form-grid">
          <Field label="Date and time"><input className="inp" type="datetime-local" value={f.at} min={`${RC_TODAY}T08:00`} onChange={(e) => setF({ ...f, at: e.target.value })} /></Field>
          <Field label="Length"><select className="inp" value={f.durationMins} onChange={(e) => setF({ ...f, durationMins: Number(e.target.value) })}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></Field>
          <Field label="Format"><select className="inp" value={f.format} onChange={(e) => setF({ ...f, format: e.target.value as Interview['format'] })}><option value="video">Video</option><option value="onsite">On-site</option><option value="phone">Phone</option></select></Field>
          <Field label={f.format === 'onsite' ? 'Address' : 'Link or number'} hint="Optional"><input className="inp" value={f.where} onChange={(e) => setF({ ...f, where: e.target.value })} /></Field>
        </div>
        <fieldset className="rc-panel-pick"><legend className="small"><b>Panel</b></legend>
          {people.map((p) => <label key={p} className="toggle small"><input type="checkbox" checked={f.panel.includes(p)} onChange={(e) => setF({ ...f, panel: e.target.checked ? [...f.panel, p] : f.panel.filter((x) => x !== p) })} /> {p}</label>)}
        </fieldset>
        <p className="muted small">Candidates at an earlier stage move to Interview, and the move is recorded. Calendar and email invitations connect once a provider is approved.</p>
      </Modal>
      {card && <ScorecardModal interview={card} onClose={() => setCard(null)} />}
      {resched && <RescheduleModal interview={resched} onClose={() => setResched(null)} />}
      {cancel && <CancelModal interview={cancel} onClose={() => setCancel(null)} />}
    </>
  );
}

function RescheduleModal({ interview, onClose }: { interview: Interview; onClose: () => void }) {
  const { rescheduleInterview } = useRecruiter();
  const [at, setAt] = useState(interview.at.slice(0, 16));
  return (
    <Modal open onClose={onClose} title="Reschedule interview" footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => { rescheduleInterview(interview.id, new Date(at).toISOString()); onClose(); }}>Save new time</button></>}>
      <Field label="New date and time"><input className="inp" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} /></Field>
    </Modal>
  );
}
function CancelModal({ interview, onClose }: { interview: Interview; onClose: () => void }) {
  const { cancelInterview } = useRecruiter();
  const [reason, setReason] = useState('');
  return (
    <Modal open onClose={onClose} title="Cancel interview?" footer={<><button className="btn btn-ghost" onClick={onClose}>Keep it</button><button className="btn btn-primary" disabled={!reason} onClick={() => { cancelInterview(interview.id, reason); onClose(); }}>Cancel interview</button></>}>
      <Field label="Reason"><select className="inp" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose…</option><option>Candidate asked to rearrange</option><option>Panel unavailable</option><option>Candidate withdrew</option><option>Vacancy on hold</option></select></Field>
    </Modal>
  );
}

function ScorecardModal({ interview, onClose }: { interview: Interview; onClose: () => void }) {
  const { s, submitScorecard } = useRecruiter();
  const ev = useSkillEvidence();
  const a = s.applications.find((x) => x.id === interview.applicationId)!;
  const v = s.vacancies.find((x) => x.id === a.vacancyId)!;
  const c = candidateById(a.candidateId);
  const done = new Set((interview.scorecards ?? []).map((x) => x.interviewer));
  const [who, setWho] = useState(interview.panel.find((p) => !done.has(p)) ?? '');
  const [ratings, setRatings] = useState<Record<string, ScoreRating>>({});
  const [rec, setRec] = useState<Recommendation>('yes');
  const [notes, setNotes] = useState('');
  const card = { interviewer: who, ratings: Object.entries(ratings).map(([skillId, rating]) => ({ skillId, rating })), recommendation: rec, notes };
  const issue = scorecardIssues(card, v.competencies);
  const match = explainMatch(v, ev(a.candidateId));
  return (
    <Modal open onClose={onClose} title={`Scorecard: ${c?.name}`} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!!issue} onClick={() => { submitScorecard(interview.id, card); onClose(); }}>Submit scorecard</button></>}>
      <Field label="Submitted by"><select className="inp" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Choose…</option>{interview.panel.map((p) => <option key={p} value={p}>{p}{done.has(p) ? ' (replace earlier scorecard)' : ''}</option>)}</select></Field>
      <p className="small">Rate what the candidate <b>showed in the interview</b>. Their recorded evidence is shown for reference.</p>
      <ul className="rc-req rc-score">
        {v.competencies.map((comp) => {
          const row = match.rows.find((r) => r.competency.skillId === comp.skillId);
          return (
            <li key={comp.skillId}>
              <span><b>{skillName(comp.skillId)}</b> <span className="muted small">{comp.required ? 'Required' : 'Preferred'} · target L{comp.targetLevel}</span>
                <span className="block muted small">Recorded: {row?.evidence ? <>L{row.evidence.level} <ProvenanceBadge p={row.evidence.provenance} compact /></> : 'nothing recorded'}</span></span>
              <span className="rc-rate" role="radiogroup" aria-label={`Rating for ${skillName(comp.skillId)}`}>
                {([1, 2, 3, 4] as const).map((r) => <button key={r} type="button" role="radio" aria-checked={ratings[comp.skillId] === r} className={ratings[comp.skillId] === r ? 'on' : ''} onClick={() => setRatings({ ...ratings, [comp.skillId]: r })} title={RATING_LABEL[r]}>{r}</button>)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="muted small">1 {RATING_LABEL[1]} · 2 {RATING_LABEL[2]} · 3 {RATING_LABEL[3]} · 4 {RATING_LABEL[4]}</p>
      <Field label="Recommendation"><select className="inp" value={rec} onChange={(e) => setRec(e.target.value as Recommendation)}>{(Object.keys(RECOMMENDATION_LABEL) as Recommendation[]).map((r) => <option key={r} value={r}>{RECOMMENDATION_LABEL[r]}</option>)}</select></Field>
      <Field label="Evidence for your recommendation" hint="Job-related observations only. Avoid comments on age, gender, religion, ethnicity, accent or family."><textarea className="inp" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {issue && <p className="muted small">{issue}</p>}
    </Modal>
  );
}

/* ── 8. Hiring decisions ──────────────────────────────────────────── */
export function DecisionsView() { return <RequireWorkspace ws="employer"><Decisions /></RequireWorkspace>; }
function Decisions() {
  const { org, verified } = useEmployer();
  const d = useOrgData();
  const ev = useSkillEvidence();
  const withFinalists = d.vacancies.filter((v) => d.applications.some((a) => a.vacancyId === v.id && ['interview', 'final_review', 'offer', 'hired'].includes(a.stage)));
  const [vid, setVid] = useState(withFinalists.find((v) => v.status === 'published')?.id ?? withFinalists[0]?.id ?? '');
  const [act, setAct] = useState<{ kind: 'offer' | 'final' | 'reject'; app: Application } | null>(null);
  const [resp, setResp] = useState<{ offerId: string; accepted: boolean } | null>(null);
  const v = d.vacancies.find((x) => x.id === vid);
  const finalists = d.applications.filter((a) => a.vacancyId === vid && ['interview', 'final_review', 'offer', 'hired'].includes(a.stage));
  const log = d.decisions.filter((x) => d.applications.find((a) => a.id === x.applicationId)?.vacancyId === vid).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHead kicker={org.name} title="Hiring decisions" lead="Compare finalists side by side, then record each decision with a job-related reason. People decide; Recruiter keeps the record." actions={
        withFinalists.length ? <select className="sel" value={vid} onChange={(e) => setVid(e.target.value)} aria-label="Vacancy">{withFinalists.map((x) => <option key={x.id} value={x.id}>{x.title}{x.status === 'closed' ? ' (closed)' : ''}</option>)}</select> : undefined} />
      {!v ? <Card><Empty icon="users" title="No finalists yet">Candidates appear here once they reach the Interview stage.</Empty></Card> : (
        <>
          <Card title="Compare finalists" sub={`${finalists.length} at interview or later for ${v.title}`}>
            <div className="scroll"><table className="tbl stk rc-compare">
              <thead><tr><th>Candidate</th><th>Required skills (verified)</th><th>Interview feedback</th><th>Stage</th><th /></tr></thead>
              <tbody>{finalists.map((a) => {
                const c = candidateById(a.candidateId); const m = explainMatch(v, ev(a.candidateId));
                const ivs = d.interviews.filter((i) => i.applicationId === a.id);
                const sum = summariseScorecards(ivs.flatMap((i) => i.scorecards ?? []));
                const offer = d.offers.find((o) => o.applicationId === a.id && o.status === 'extended');
                return (
                  <tr key={a.id}>
                    <td><span className="rc-cand-who"><span className="rc-av">{c?.initials}</span><span><b>{c?.name}</b><small>{c?.headline}</small></span></span></td>
                    <td><b style={{ color: 'var(--p-validated)' }}>{m.requiredMetVerified}</b><span className="muted"> / {m.required}</span>{m.requiredMetAny > m.requiredMetVerified && <span className="block muted small">+{m.requiredMetAny - m.requiredMetVerified} on own rating</span>}</td>
                    <td>{sum.count ? <><b>{sum.average}</b><span className="muted">/4 avg · {sum.count} {sum.count === 1 ? 'scorecard' : 'scorecards'}</span><span className="block small">{(Object.keys(sum.recommendations) as Recommendation[]).filter((r) => sum.recommendations[r]).map((r) => `${sum.recommendations[r]} ${RECOMMENDATION_LABEL[r].toLowerCase()}`).join(', ')}</span>{sum.split && <span className="pill pill-warn">Panel disagrees</span>}</> : <span className="muted small">No scorecards yet</span>}</td>
                    <td><StagePill stage={a.stage} />{offer && <span className="block muted small">Offer out · reply by {offer.expiresAt}</span>}</td>
                    <td><div className="row-actions">
                      {a.stage === 'interview' && <button className="btn btn-soft btn-sm" onClick={() => setAct({ kind: 'final', app: a })}>Final review</button>}
                      {['interview', 'final_review'].includes(a.stage) && <button className="btn btn-primary btn-sm" disabled={!verified} title={verified ? undefined : 'Available once your organisation is verified'} onClick={() => setAct({ kind: 'offer', app: a })}>Make offer</button>}
                      {offer && <><button className="btn btn-primary btn-sm" onClick={() => setResp({ offerId: offer.id, accepted: true })}>Offer accepted</button><button className="btn btn-ghost btn-sm" onClick={() => setResp({ offerId: offer.id, accepted: false })}>Declined</button></>}
                      {['interview', 'final_review'].includes(a.stage) && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--bad)' }} onClick={() => setAct({ kind: 'reject', app: a })}>Reject</button>}
                    </div></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
            {!finalists.length && <Empty title="No finalists for this vacancy" />}
          </Card>
          <Card title="Decision record" sub="Who decided what, when and why. Kept for audit and for candidate feedback.">
            <ul className="timeline">
              {log.map((x) => <li key={x.id}><span className="tl-dot"><Icon name={x.decision === 'hire' ? 'check' : x.decision === 'reject' ? 'x' : 'arrow'} size={13} /></span><div><span className="small"><b>{{ advance: 'Moved forward', offer: 'Offer made', hire: 'Hired', reject: 'Rejected', offer_declined: 'Offer declined' }[x.decision]}: {candidateById(d.applications.find((a) => a.id === x.applicationId)!.candidateId)?.name}</b></span><span className="muted small">{x.decidedBy} · {x.rationale}</span><span className="tl-date">{new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div></li>)}
              {!log.length && <li className="muted small">No decisions recorded yet.</li>}
            </ul>
          </Card>
        </>
      )}
      {act && v && <DecisionModal kind={act.kind} app={act.app} vacancy={v} interviews={d.interviews.filter((i) => i.applicationId === act.app.id)} onClose={() => setAct(null)} />}
      {resp && <OfferResponseModal {...resp} onClose={() => setResp(null)} />}
    </>
  );
}

function DecisionModal({ kind, app, vacancy, interviews, onClose }: { kind: 'offer' | 'final' | 'reject'; app: Application; vacancy: Vacancy; interviews: Interview[]; onClose: () => void }) {
  const { makeOffer, advanceWithReason } = useRecruiter();
  const ev = useSkillEvidence();
  const c = candidateById(app.candidateId);
  const [rationale, setRationale] = useState('');
  const [reason, setReason] = useState('');
  const [o, setO] = useState({ amount: vacancy.salary ? String(Math.round((vacancy.salary.min + vacancy.salary.max) / 2)) : '', startDate: '2027-02-01', expiresAt: '2027-01-08' });
  const chk = offerChecks(app, interviews, rationale);
  const title = kind === 'offer' ? `Make an offer to ${c?.name}` : kind === 'final' ? `Move ${c?.name} to final review` : `Reject ${c?.name}?`;
  const ok = kind === 'offer' ? !chk.blocking.length : kind === 'reject' ? !!reason && rationale.trim().length >= 15 : rationale.trim().length >= 15;
  const go = () => {
    if (kind === 'offer') makeOffer(app.id, { amount: o.amount ? Number(o.amount) : undefined, startDate: o.startDate, expiresAt: o.expiresAt, rationale: rationale.trim() });
    else if (kind === 'final') advanceWithReason(app.id, 'final_review', rationale.trim());
    else advanceWithReason(app.id, 'rejected', `${reason}: ${rationale.trim()}`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={title} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!ok} onClick={go}>{kind === 'offer' ? 'Record offer' : kind === 'final' ? 'Move to final review' : 'Record rejection'}</button></>}>
      <MatchPanel vacancy={vacancy} skills={ev(app.candidateId)} compact />
      {kind === 'offer' && (
        <div className="form-grid">
          <Field label="Monthly salary (₦)" hint="Optional"><input className="inp" inputMode="numeric" value={o.amount} onChange={(e) => setO({ ...o, amount: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Start date"><input className="inp" type="date" value={o.startDate} min={RC_TODAY} onChange={(e) => setO({ ...o, startDate: e.target.value })} /></Field>
          <Field label="Reply needed by"><input className="inp" type="date" value={o.expiresAt} min={RC_TODAY} onChange={(e) => setO({ ...o, expiresAt: e.target.value })} /></Field>
        </div>
      )}
      {kind === 'reject' && <Field label="Reason"><select className="inp" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose…</option><option>Required skills not met</option><option>Another candidate was a closer fit</option><option>Experience below what the role needs</option><option>Candidate unavailable for the start date</option><option>Vacancy closed</option></select></Field>}
      <Field label={kind === 'reject' ? 'What the decision rests on' : 'Why this decision'} hint="Refer to the vacancy’s skills, interview evidence or practical needs. This is kept in the decision record."><textarea className="inp" rows={3} value={rationale} onChange={(e) => setRationale(e.target.value)} /></Field>
      {kind === 'offer' && chk.warnings.map((w) => <p key={w} className="notice" style={{ margin: 0 }}><Icon name="alert" size={16} /><span className="small">{w}</span></p>)}
      {kind === 'offer' && <p className="muted small">The candidate becomes Hired only when you record that they accepted. Offer letters and e-signature connect once a provider is approved.</p>}
    </Modal>
  );
}

function OfferResponseModal({ offerId, accepted, onClose }: { offerId: string; accepted: boolean; onClose: () => void }) {
  const { recordOfferResponse } = useRecruiter();
  const [note, setNote] = useState('');
  return (
    <Modal open onClose={onClose} title={accepted ? 'Record accepted offer' : 'Record declined offer'} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => { recordOfferResponse(offerId, accepted, note.trim() || undefined); onClose(); }}>{accepted ? 'Record hire' : 'Record decline'}</button></>}>
      {accepted ? <p className="small">The candidate moves to <b>Hired</b> and the hire counts in your outcomes. Close the vacancy when every position is filled.</p>
        : <Field label="Reason given (optional)"><select className="inp" value={note} onChange={(e) => setNote(e.target.value)}><option value="">Not given</option><option>accepted another role</option><option>salary below expectations</option><option>start date did not work</option><option>location or arrangement</option></select></Field>}
    </Modal>
  );
}

/* ── 9. Recruitment outcomes ──────────────────────────────────────── */
export function OutcomesView() { return <RequireWorkspace ws="employer"><JourneyMark mark="outcomes" /><Outcomes /></RequireWorkspace>; }
function Outcomes() {
  const { org } = useEmployer();
  const d = useOrgData();
  const ev = useSkillEvidence();
  const [vid, setVid] = useState('all');
  const vacs = vid === 'all' ? d.vacancies : d.vacancies.filter((v) => v.id === vid);
  const ids = new Set(vacs.map((v) => v.id));
  const apps = d.applications.filter((a) => ids.has(a.vacancyId));
  const appIds = new Set(apps.map((a) => a.id));
  const o = recruitmentOutcomes({
    vacancies: vacs, applications: apps, stageEvents: d.stageEvents, interviews: d.interviews.filter((i) => appIds.has(i.applicationId)),
    offers: d.offers.filter((x) => appIds.has(x.applicationId)), invitations: d.invitations.filter((i) => ids.has(i.vacancyId)), evidence: ev, today: RC_TODAY,
  });
  const steps = Object.keys(FUNNEL_LABEL) as FunnelStep[];
  const max = Math.max(1, o.funnel.applied);
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(outcomesCsv(o))}`;
  return (
    <>
      <PageHead kicker={org.name} title="Recruitment outcomes" lead="How your hiring is going, calculated from your own pipeline. Figures are for your organisation only." actions={<>
        <select className="sel" value={vid} onChange={(e) => setVid(e.target.value)} aria-label="Vacancy"><option value="all">All vacancies</option>{d.vacancies.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</select>
        <a className="btn btn-ghost" href={csvHref} download={`${org.name.replace(/\W+/g, '-')}-recruitment-outcomes.csv`}><Icon name="arrow" size={15} /> Export CSV</a>
      </>} />
      <div className="stats">
        <Stat label="Hires" value={o.hires} tone="brand" note={o.hires ? `${o.verifiedHires} with every required skill verified` : 'None recorded yet'} />
        <Stat label="Median time to hire" value={o.medianDaysToHire === null ? '—' : `${o.medianDaysToHire} days`} note="From application to accepted offer" />
        <Stat label="Offer acceptance" value={pct(o.offerAcceptance.rate)} note={`${o.offerAcceptance.accepted} accepted · ${o.offerAcceptance.declined} declined`} />
        <Stat label="Invitation acceptance" value={pct(o.invitations.rate)} note={`${o.invitations.sent} sent · ${o.invitations.awaiting} awaiting`} />
      </div>
      <div className="grid g-3-2">
        <Card title="Hiring funnel" sub="How far each application got. Rejected and withdrawn applications count up to the furthest stage they reached.">
          <div className="hbars" role="table" aria-label="Hiring funnel">
            {steps.map((st, i) => {
              const n = o.funnel[st]; const prev = i ? o.funnel[steps[i - 1]] : null;
              return (
                <div key={st} className="hbar-row" role="row" style={{ gridTemplateColumns: '110px 1fr 90px' }} title={`${FUNNEL_LABEL[st]}: ${n}${prev ? ` (${Math.round((n / prev) * 100)}% of previous step)` : ''}`}>
                  <span className="small" role="rowheader">{FUNNEL_LABEL[st]}</span>
                  <span className="hbar-track"><span style={{ width: `${(n / max) * 100}%`, background: 'var(--rc-teal)' }} /></span>
                  <span className="num small" role="cell">{n}{prev ? <span className="muted"> · {Math.round((n / prev) * 100)}%</span> : null}</span>
                </div>
              );
            })}
          </div>
        </Card>
        <Card title="Where candidates came from">
          <div className="scroll"><table className="tbl">
            <thead><tr><th>Source</th><th className="num">Applications</th><th className="num">Hires</th></tr></thead>
            <tbody>{o.bySource.map((r) => <tr key={r.source}><td>{SOURCE_LABEL[r.source]}</td><td className="num">{r.applications}</td><td className="num">{r.hires}</td></tr>)}</tbody>
          </table></div>
          {!o.bySource.length && <p className="muted small">No applications yet.</p>}
        </Card>
      </div>
      <div className="grid g-3-2">
        <Card title="By vacancy">
          <div className="scroll"><table className="tbl stk">
            <thead><tr><th>Vacancy</th><th>Status</th><th className="num">Applied</th><th className="num">Interviewed</th><th className="num">Offered</th><th className="num">Hired</th><th className="num">Days open</th></tr></thead>
            <tbody>{o.perVacancy.map((r) => (
              <tr key={r.vacancy.id}><td><b>{r.vacancy.title}</b>{r.daysToFill !== null && <span className="block muted small">Filled in {r.daysToFill} days</span>}</td><td><span className={`pill ${r.vacancy.status === 'published' ? 'pill-ok' : r.vacancy.status === 'draft' ? 'pill-warn' : ''}`}>{r.vacancy.status}</span></td>
                <td className="num">{r.applications}</td><td className="num">{r.interviewed}</td><td className="num">{r.offered}</td><td className="num">{r.hired}</td><td className="num">{r.daysOpen}</td></tr>
            ))}</tbody>
          </table></div>
        </Card>
        <Card title="Reasons recorded for rejections" sub="Useful to check requirements are realistic">
          <ul className="list compact">{o.rejectionReasons.map((r) => <li key={r.reason} className="list-row"><span className="grow small">{r.reason}</span><b className="num small">{r.count}</b></li>)}{!o.rejectionReasons.length && <li className="muted small">No rejections recorded.</li>}</ul>
        </Card>
      </div>
      <p className="sample-note"><Icon name="info" size={13} /> Includes sample history for a filled IT Service Desk Lead vacancy so the figures have something to show. Candidate names are never included in the export.</p>
    </>
  );
}

/* ── Team: invite a colleague (used on the Team page) ─────────────── */
export function InviteTeamMember() {
  const { inviteTeamMember } = useRecruiter();
  const { members, plan } = useEmployer();
  const [name, setName] = useState('');
  const [role, setRole] = useState<OrganisationMember['role']>('interviewer');
  const full = plan.seats !== null && members.length >= plan.seats;
  return (
    <form className="filters" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !full) { inviteTeamMember(name, role); setName(''); } }}>
      <input className="inp" style={{ flex: 1, minWidth: 160 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Colleague’s name" aria-label="Colleague's name" />
      <select className="sel" value={role} onChange={(e) => setRole(e.target.value as OrganisationMember['role'])} aria-label="Role">{(['recruiter', 'hiring_manager', 'interviewer', 'employer_admin'] as const).map((r) => <option key={r} value={r}>{RECRUITER_ROLE_LABEL[r]}</option>)}</select>
      <button className="btn btn-soft btn-sm" disabled={!name.trim() || full}>Invite</button>
      {full && <span className="muted small">All {plan.seats} seats on the {plan.name} plan are used.</span>}
    </form>
  );
}

