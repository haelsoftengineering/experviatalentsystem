'use client';
import { useMemo, useState } from 'react';
import { AppLink, R } from '@/lib/nav';
import { DOMAINS, ROLES, rolesInDomain, roleById, domainById } from '@/data/taxonomy';
import { Card, Notice, PageHead, Pill } from '@/components/ui';
import { Icon } from '@/components/icons';
import { useStore } from '@/state/store';
import type { RoleStage } from '@/domain/types';

export const STAGES: { id: RoleStage; label: string }[] = [
  { id: 'entry', label: 'Entry' }, { id: 'mid', label: 'Mid-level' }, { id: 'senior', label: 'Senior' }, { id: 'lead', label: 'Lead' },
];

export function CareerPathsView() {
  const { s } = useStore();
  const [q, setQ] = useState('');
  const [stage, setStage] = useState<RoleStage | 'all'>('all');
  const target = roleById(s.profile.targetRoleId);

  const roleHits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ROLES.filter((r) => (stage === 'all' || r.stage === stage) && (!t || r.title.toLowerCase().includes(t) || r.summary.toLowerCase().includes(t)));
  }, [q, stage]);

  return (
    <div className="stack-lg">
      <PageHead title="Career Paths" lead="Explore eight technology domains, the roles in each, what each role expects and how people move between them. Pathways are guidance, not a promise of a job or promotion."
        actions={target && <AppLink href={R.role(target.id)} className="btn btn-primary"><Icon name="target" size={16} /> My target: {target.title}</AppLink>} />

      <div className="filters">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roles, e.g. engineer, analyst" aria-label="Search roles" /></label>
        <div className="seg-ctl" role="group" aria-label="Experience level">
          {[{ id: 'all', label: 'All levels' }, ...STAGES].map((x) => <button key={x.id} className={stage === x.id ? 'on' : ''} onClick={() => setStage(x.id as RoleStage | 'all')}>{x.label}</button>)}
        </div>
      </div>

      {q || stage !== 'all' ? (
        <Card title={`${roleHits.length} matching roles`}>
          <div className="role-grid">
            {roleHits.map((r) => (
              <AppLink key={r.id} href={R.role(r.id)} className="role-card">
                <span className="kicker">{domainById(r.domainId)?.short} · {STAGES.find((x) => x.id === r.stage)?.label}</span>
                <strong>{r.title}</strong>
                <span className="small muted">{r.summary}</span>
              </AppLink>
            ))}
          </div>
        </Card>
      ) : (
        <div className="domain-grid">
          {DOMAINS.map((d) => {
            const roles = rolesInDomain(d.id);
            const interested = s.profile.careerInterests.includes(d.id);
            return (
              <AppLink key={d.id} href={R.pathway(d.id)} className={`domain-card ${interested ? 'is-interest' : ''}`}>
                <div className="domain-top">
                  <span className="domain-ico"><Icon name={d.icon} size={24} /></span>
                  {d.meta.status !== 'published' ? <Pill tone="warn">In SME review</Pill> : interested ? <Pill tone="brand">Your interest</Pill> : null}
                </div>
                <h2>{d.name}</h2>
                <p className="small muted">{d.description}</p>
                <div className="domain-roles">{roles.map((r) => <span key={r.id}>{r.title}</span>)}</div>
                <span className="domain-foot">{roles.length} roles · v{d.meta.version} <Icon name="arrow" size={16} /></span>
              </AppLink>
            );
          })}
        </div>
      )}
      <Notice>Role names, competencies and expected levels are a starting taxonomy for subject-matter-expert review. No salary, demand or certification-equivalence claims are shown.</Notice>
    </div>
  );
}
