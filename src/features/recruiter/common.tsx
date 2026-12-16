'use client';
/** Shared building blocks for Expervia Recruiter views. */
import type { ReactNode } from 'react';
import logo from '@/assets/logo-white.png';
import { Icon } from '@/components/icons';
import { LevelMeter, ProvenanceBadge } from '@/components/ui';
import { AppLink } from '@/lib/nav';
import { RR } from '@/lib/recruiterNav';
import { skillById } from '@/data/taxonomy';
import { ORGANISATIONS, CANDIDATES } from '@/data/recruiter/sample';
import { JOURNEY_CANDIDATES } from '@/data/recruiter/journeySample';
import { registeredOrganisations } from '@/data/recruiter/registry';
import { explainMatch, REQ_STATUS_LABEL, type MatchExplanation } from '@/domain/recruiter/matching';
import { stageLabel } from '@/domain/recruiter/pipeline';
import { ARRANGEMENT_LABEL, EMPLOYMENT_LABEL, fmtSalary } from '@/domain/recruiter/vacancy';
import type { SkillEvidence, Stage, Vacancy, Workspace } from '@/domain/recruiter/types';
import { useRecruiter } from '@/state/recruiterStore';

export const logoSrc = typeof logo === 'string' ? logo : (logo as { src: string }).src;
export const orgById = (id: string) => ORGANISATIONS.find((o) => o.id === id) ?? registeredOrganisations().find((o) => o.id === id);
export const candidateById = (id: string) => CANDIDATES.find((c) => c.candidateId === id) ?? JOURNEY_CANDIDATES.find((c) => c.candidateId === id);
export const skillName = (id: string) => skillById(id)?.name ?? id;
export const orgInitials = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export function Wordmark({ href = RR.home }: { href?: string }) {
  return (
    <AppLink href={href} className="rc-mark">
      <img src={logoSrc} alt="Expervia Technologies" width={114} height={28} />
      <span className="rc-mark-word"><span className="rc-mark-dot" aria-hidden="true" />Recruiter</span>
    </AppLink>
  );
}

export const SampleTag = ({ children = 'Sample listing' }: { children?: ReactNode }) => <span className="rc-sample" title="Sample data for this preview. Not a real vacancy or organisation."><Icon name="info" size={12} />{children}</span>;

export function OrgBadge({ organisationId, sub }: { organisationId: string; sub?: ReactNode }) {
  const o = orgById(organisationId);
  return (
    <span className="rc-job-org">
      <span className="rc-org-logo" aria-hidden="true">{orgInitials(o?.name ?? '?')}</span>
      <span><span className="block">{o?.name ?? 'Organisation'}</span>{sub && <span className="block muted small">{sub}</span>}</span>
    </span>
  );
}

export function VacancyMeta({ v }: { v: Vacancy }) {
  return (
    <div className="rc-job-meta">
      <span><Icon name="pin" size={14} />{v.location}</span>
      <span><Icon name="building" size={14} />{ARRANGEMENT_LABEL[v.arrangement]}</span>
      <span><Icon name="briefcase" size={14} />{EMPLOYMENT_LABEL[v.employmentType]}</span>
      <span><Icon name="chart" size={14} />{fmtSalary(v.salary)}</span>
    </div>
  );
}

const STAGE_TONE: Partial<Record<Stage, string>> = { hired: 'pill-ok', offer: 'pill-teal', rejected: 'pill-bad', withdrawn: '', interview: 'pill-info', shortlisted: 'pill-brand' };
export const StagePill = ({ stage }: { stage: Stage }) => <span className={`pill ${STAGE_TONE[stage] ?? 'pill-neutral'}`}>{stageLabel(stage)}</span>;

/** Explainable match: verified and self-reported coverage are never blended. */
export function MatchPanel({ vacancy, skills, compact }: { vacancy: Vacancy; skills: SkillEvidence[]; compact?: boolean }) {
  const m: MatchExplanation = explainMatch(vacancy, skills);
  const vPct = Math.round(m.verifiedCoverage * 100);
  const sPct = Math.round((m.claimedCoverage - m.verifiedCoverage) * 100);
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="rc-cov">
        <div><b>{m.requiredMetVerified}<small className="muted"> / {m.required}</small></b><span>required skills met with verified evidence</span></div>
        <div className="soft"><b>{m.requiredMetAny - m.requiredMetVerified}</b><span>more met on the candidate's own report</span></div>
      </div>
      <div className="rc-mbar" role="img" aria-label={`${vPct}% verified, ${sPct}% self-reported`}>
        <span className="v" style={{ width: `${vPct}%` }} /><span className="s" style={{ width: `${sPct}%` }} />
      </div>
      {!compact && (
        <ul className="rc-req">
          {m.rows.map((r) => (
            <li key={r.competency.skillId}>
              <span>
                <b>{skillName(r.competency.skillId)}</b> <span className="muted small">{r.competency.required ? 'Required' : 'Preferred'} · target L{r.competency.targetLevel}</span>
                {r.evidence && <span className="block" style={{ marginTop: 4 }}><LevelMeter level={r.evidence.level} provenance={r.evidence.provenance} required={r.competency.targetLevel} /> <ProvenanceBadge p={r.evidence.provenance} compact /></span>}
                {r.evidence?.source && <span className="block muted small">Evidence: {r.evidence.source}</span>}
              </span>
              <span className={`rc-req-st st-${r.status}`}>{REQ_STATUS_LABEL[r.status]}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="small">{m.summary}</p>
      <p className="rc-ai-note"><Icon name="info" size={13} /> Rules-based comparison of the vacancy's competencies with the candidate's Talent Intelligence record. It does not rank, reject or decide. People make every hiring decision.</p>
    </div>
  );
}

/** Dashboards are private: show a sign-in prompt instead of any data when the visitor is not signed in to that workspace. */
export function RequireWorkspace({ ws, children }: { ws: Workspace; children: ReactNode }) {
  const { s, loaded, signIn } = useRecruiter();
  if (!loaded) return <p className="muted">Loading…</p>;
  if (s.workspace === ws) return <>{children}</>;
  const label = ws === 'employer' ? 'employer workspace' : ws === 'candidate' ? 'candidate dashboard' : 'consultant workspace';
  return (
    <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center', justifyItems: 'center' }}>
      <span className="rc-entry-ico"><Icon name="lock" /></span>
      <h2>Sign in to open the {label}</h2>
      <p className="muted">Use your existing Expervia account. ETEN members do not need a new account.</p>
      <div className="row-actions" style={{ justifyContent: 'center' }}>
        <button className="btn btn-primary" onClick={() => signIn(ws)}>Continue with Expervia account</button>
        <AppLink href={RR.signIn} className="btn btn-ghost">Other sign-in options</AppLink>
      </div>
    </div>
  );
}
