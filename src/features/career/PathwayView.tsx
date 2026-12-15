'use client';
import { AppLink, R } from '@/lib/nav';
import { domainById, rolesInDomain, roleById } from '@/data/taxonomy';
import { podById, PROGRAMMES } from '@/data/catalogue';
import { Card, Empty, fmtDate, PageHead, Pill } from '@/components/ui';
import { Icon } from '@/components/icons';
import { useStore } from '@/state/store';
import { computeGap } from '@/domain/gap';
import { STAGES } from './CareerPathsView';

export function PathwayView({ domainId }: { domainId: string }) {
  const { s } = useStore();
  const d = domainById(domainId);
  if (!d) return <Empty title="Pathway not found" />;
  const roles = rolesInDomain(d.id);
  const progs = PROGRAMMES.filter((p) => p.domainId === d.id && p.status === 'published');

  return (
    <div className="stack-lg">
      <AppLink href={R.paths} className="back"><Icon name="arrow" size={14} className="flip" /> All career paths</AppLink>
      <PageHead kicker={<><Icon name={d.icon} size={16} /> Career domain</>} title={d.name} lead={d.description} />
      <div className="meta-row small">
        <span>Version {d.meta.version}</span><span>Owner: {d.meta.owner}</span><span>Last reviewed {fmtDate(d.meta.reviewedAt)}</span><span>Next review {fmtDate(d.meta.nextReviewAt)}</span>
        {d.meta.status !== 'published' && <Pill tone="warn">Draft in SME review: shown for preview only</Pill>}
      </div>

      <Card title="Role map" sub="Columns show typical seniority. Arrows are common next steps; dashed links are routes into other domains. There's no single correct order.">
        <div className="pathmap">
          {STAGES.map((st) => (
            <div key={st.id} className="pm-col">
              <div className="pm-head">{st.label}</div>
              {roles.filter((r) => r.stage === st.id).map((r) => {
                const g = computeGap(r, s.skills, s.assessments);
                const isTarget = s.profile.targetRoleId === r.id;
                const isCurrent = s.profile.currentRoleId === r.id;
                return (
                  <AppLink key={r.id} href={R.role(r.id)} className={`pm-card ${isTarget ? 'is-target' : ''} ${isCurrent ? 'is-current' : ''}`}>
                    {(isTarget || isCurrent) && <span className="pm-flag">{isTarget ? 'Your target' : 'Your current role'}</span>}
                    <strong>{r.title}</strong>
                    <span className="small muted">{r.summary}</span>
                    <span className="pm-cov small"><b>{g.metVerified}</b> verified · <b>{g.metUnverified}</b> self-reported · <b>{g.gaps}</b> to develop</span>
                    {!!r.nextRoleIds.length && <span className="pm-next small"><Icon name="arrow" size={13} /> {r.nextRoleIds.map((id) => roleById(id)?.title).join(', ')}</span>}
                    {!!r.alternativeRoleIds.filter((id) => roleById(id)?.domainId !== d.id).length && (
                      <span className="pm-alt small">Also leads to {r.alternativeRoleIds.filter((id) => roleById(id)?.domainId !== d.id).map((id) => roleById(id)?.title).join(', ')}</span>
                    )}
                  </AppLink>
                );
              })}
              {!roles.some((r) => r.stage === st.id) && <div className="pm-empty small muted">No role mapped at this level yet</div>}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid g-2">
        <Card title="Academy programmes in this domain" sub="From the approved Academy catalogue">
          <ul className="list compact">{progs.map((p) => <li key={p.id} className="list-row"><Icon name="book" size={16} /><span className="grow small"><strong>{p.title}</strong> · {p.level}</span><span className="small muted">{p.duration}</span></li>)}</ul>
        </Card>
        <Card title="Related Pods">
          <ul className="list compact">{d.podIds.map((id) => { const p = podById(id)!; return <li key={id} className="list-col"><strong className="small">{p.name}</strong><span className="small muted">{p.description}</span></li>; })}</ul>
        </Card>
      </div>
    </div>
  );
}
