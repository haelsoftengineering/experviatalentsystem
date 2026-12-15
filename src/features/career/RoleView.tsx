'use client';
import { useState } from 'react';
import { AppLink, R } from '@/lib/nav';
import { domainById, roleById, skillById } from '@/data/taxonomy';
import { MENTORS, podById, PROGRAMMES } from '@/data/catalogue';
import { Card, Empty, LevelMeter, Notice, PageHead, Pill, ProvenanceBadge, ProvenanceLegend } from '@/components/ui';
import { Icon } from '@/components/icons';
import { useStore } from '@/state/store';
import { computeGap, type GapStatus } from '@/domain/gap';
import { levelLabel } from '@/domain/proficiency';
import { STAGES } from './CareerPathsView';
import { CareerGuide } from './CareerGuide';

const STATUS: Record<GapStatus, [string, 'ok' | 'info' | 'warn' | 'bad', string]> = {
  met_verified: ['Met, verified', 'ok', 'check'],
  met_unverified: ['Met on your own record', 'info', 'eye'],
  gap: ['To develop', 'warn', 'arrow'],
  missing: ['Not on your record', 'bad', 'plus'],
};

export function RoleView({ roleId }: { roleId: string }) {
  const { s, setTargetRole } = useStore();
  const [showGuide, setShowGuide] = useState(false);
  const role = roleById(roleId);
  if (!role) return <Empty title="Role not found" />;
  const d = domainById(role.domainId)!;
  const g = computeGap(role, s.skills, s.assessments);
  const isTarget = s.profile.targetRoleId === role.id;
  const progs = PROGRAMMES.filter((p) => p.status === 'published' && p.skillIds.some((id) => role.competencies.some((c) => c.skillId === id)));
  const mentors = MENTORS.filter((m) => m.domainIds.includes(role.domainId));

  return (
    <div className="stack-lg">
      <AppLink href={R.pathway(d.id)} className="back"><Icon name="arrow" size={14} className="flip" /> {d.name}</AppLink>
      <PageHead kicker={<>{d.short} · {STAGES.find((x) => x.id === role.stage)?.label} role · rubric {role.rubricVersion}</>} title={role.title} lead={role.summary}
        actions={isTarget ? <Pill tone="brand" icon="target">Your target role</Pill> : <button className="btn btn-primary" onClick={() => setTargetRole(role.id)}><Icon name="target" size={16} /> Set as my target role</button>} />

      <div className="grid g-3-2">
        <Card title="Your gap view" sub="Your recorded skills compared with what this role expects" action={<button className="btn btn-ghost btn-sm" onClick={() => setShowGuide((v) => !v)}><Icon name="sparkles" size={15} /> Explain my gaps</button>}>
          <div className="gap-summary">
            <div><span className="cov-n">{g.metVerified}/{g.total}</span><span className="small">met and verified</span></div>
            <div><span className="cov-n cov-soft">{g.metUnverified}</span><span className="small">met on your own record</span></div>
            <div><span className="cov-n cov-gap">{g.gaps}</span><span className="small">to develop</span></div>
          </div>
          {showGuide && <CareerGuide role={role} gap={g} />}
          <div className="scroll">
            <table className="tbl stk">
              <thead><tr><th>Competency</th><th>You</th><th>Source</th><th>Expected</th><th>Status</th></tr></thead>
              <tbody>
                {g.rows.map((r) => {
                  const [label, tone, icon] = STATUS[r.status];
                  return (
                    <tr key={r.skillId}>
                      <td><strong>{skillById(r.skillId)?.name}</strong>{r.importance === 'supporting' && <span className="small muted"> · supporting</span>}</td>
                      <td><LevelMeter level={r.current} provenance={r.provenance} required={r.required} /></td>
                      <td><ProvenanceBadge p={r.provenance} compact /></td>
                      <td className="nowrap">L{r.required} {levelLabel(r.required)}</td>
                      <td><Pill tone={tone} icon={icon}>{label}{r.shortBy > 0 ? ` (${r.shortBy} level${r.shortBy > 1 ? 's' : ''})` : ''}</Pill></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ProvenanceLegend />
        </Card>

        <div className="stack">
          <Card title="What the role involves">
            <ul className="bullets">{role.responsibilities.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="small"><strong>Typical entry:</strong> {role.entryExpectations}</p>
          </Card>
          <Card title="Where it can lead">
            <ul className="list compact">
              {role.nextRoleIds.map((id) => <li key={id}><AppLink href={R.role(id)} className="row-link"><Icon name="arrow" size={15} /> {roleById(id)?.title}</AppLink></li>)}
              {role.alternativeRoleIds.map((id) => <li key={id}><AppLink href={R.role(id)} className="row-link alt"><Icon name="route" size={15} /> {roleById(id)?.title} <span className="small muted">({domainById(roleById(id)?.domainId)?.short})</span></AppLink></li>)}
              {!role.nextRoleIds.length && !role.alternativeRoleIds.length && <li className="muted small">No onward routes mapped yet.</li>}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid g-3">
        <Card title="Practical projects" sub="Evidence you could build and submit for review">
          <ul className="bullets">{role.projectIdeas.map((x) => <li key={x}>{x}</li>)}</ul>
        </Card>
        <Card title="Recommended learning" sub="Published Expervia Academy programmes">
          <ul className="list compact">{progs.slice(0, 5).map((p) => <li key={p.id} className="list-col"><strong className="small">{p.title}</strong><span className="small muted">{p.level} · {p.duration} · covers {p.skillIds.filter((id) => role.competencies.some((c) => c.skillId === id)).map((id) => skillById(id)?.name).join(', ')}</span></li>)}</ul>
          <AppLink href={R.learning} className="small link">Open Learning</AppLink>
        </Card>
        <Card title="Community and mentorship">
          <p className="small"><strong>Pods:</strong> {d.podIds.map((id) => podById(id)?.name).join(', ')}</p>
          <p className="small"><strong>Mentorship topics:</strong> {role.mentorshipTopics.join(', ')}</p>
          <p className="small"><strong>Mentors in this domain:</strong> {mentors.map((m) => m.name).join(', ') || 'none listed yet'}</p>
        </Card>
      </div>
      <Notice>This comparison is development guidance. It does not decide whether you are qualified or job-ready, and it never upgrades a self-declared skill to verified.</Notice>
    </div>
  );
}
