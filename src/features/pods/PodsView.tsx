'use client';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { POD_ACTIVITIES, PODS, podById } from '@/data/catalogue';
import { domainById } from '@/data/taxonomy';
import { Card, fmtDate, Notice, PageHead, Pill, SampleNote } from '@/components/ui';
import { Icon } from '@/components/icons';

const KIND: Record<string, string> = { learning_session: 'Learning session', project: 'Project', knowledge_share: 'Knowledge share', event: 'Event' };

export function PodsView() {
  const { s, joinPod, linkActivity } = useStore();
  const { target, gap } = useDerived();
  const gapSkills = new Set(gap?.rows.filter((r) => r.status !== 'met_verified').map((r) => r.skillId));
  const mine = PODS.filter((p) => s.podIds.includes(p.id));
  const suggested = PODS.filter((p) => !s.podIds.includes(p.id) && p.domainIds.some((d) => s.profile.careerInterests.includes(d) || d === target?.domainId));
  const activities = POD_ACTIVITIES.filter((a) => s.podIds.includes(a.podId)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="stack-lg">
      <PageHead title="Pods" lead="Your specialist communities, the development activities running in them and Pods that match your path. Taking part builds experience; it isn't proof of a skill level." />

      <div className="grid g-3-2">
        <Card title="Development activities in my Pods" sub="Link an activity to a goal to track it in your plan">
          <ul className="actions">
            {activities.map((a) => {
              const hits = a.skillIds.filter((x) => gapSkills.has(x));
              return (
                <li key={a.id} className="action">
                  <span className="date-tile"><b>{fmtDate(a.date).split(' ')[0]}</b>{fmtDate(a.date).split(' ')[1]}</span>
                  <div className="grow">
                    <strong>{a.title}</strong>
                    <span className="small muted block">{podById(a.podId)?.name} · {KIND[a.kind]} · {a.skillIds.map(skillName).join(', ')}</span>
                    {hits.length > 0 && <span className="small block"><Pill tone="brand" icon="target">Practises {hits.map(skillName).join(', ')}</Pill></span>}
                  </div>
                  <select className="sel" value={s.linkedActivities[a.id] ?? ''} onChange={(e) => linkActivity(a.id, e.target.value || null)} aria-label="Link to goal">
                    <option value="">Not linked</option>
                    {s.goals.map((g) => <option key={g.id} value={g.id}>{g.text.length > 40 ? g.text.slice(0, 40) + '…' : g.text}</option>)}
                  </select>
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="stack">
          <Card title="My Pods">
            <ul className="list compact">
              {mine.map((p) => <li key={p.id} className="list-col"><strong className="small">{p.name}</strong><span className="small muted">{p.members} members · led by {p.leader}</span></li>)}
            </ul>
          </Card>
          <Card title="Suggested for your path" sub="Based on your career interests and target domain">
            <ul className="list compact">
              {suggested.map((p) => (
                <li key={p.id} className="list-row">
                  <span className="ico-tile t-pod"><Icon name="hex" size={16} /></span>
                  <div className="grow"><strong className="small">{p.name}</strong><span className="small muted block">{p.domainIds.map((d) => domainById(d)?.short).join(', ')} · {p.members} members</span></div>
                  <button className="btn btn-soft btn-sm" onClick={() => joinPod(p.id)}>Join</button>
                </li>
              ))}
              {!suggested.length && <li className="small muted">You&apos;re in every Pod that matches your interests.</li>}
            </ul>
          </Card>
          <Notice icon="lock">Pod Leaders see aggregate participation only. Your assessment results and private development information aren&apos;t visible to them.</Notice>
        </div>
      </div>
      <SampleNote />
    </div>
  );
}
