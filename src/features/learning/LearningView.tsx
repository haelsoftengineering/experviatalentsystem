'use client';
import { useState } from 'react';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { PROGRAMMES, programmeById } from '@/data/catalogue';
import { DOMAINS, domainById } from '@/data/taxonomy';
import { Card, fmtDate, Notice, PageHead, Pill, Progress } from '@/components/ui';
import { Icon } from '@/components/icons';
import { LearningStatus } from '../dashboard/OverviewView';

export function LearningView() {
  const { s, openAcademy } = useStore();
  const { target, gap } = useDerived();
  const [domain, setDomain] = useState(target?.domainId ?? 'all');
  const gapSkills = new Set(gap?.rows.filter((r) => r.status === 'gap' || r.status === 'missing').map((r) => r.skillId));
  const catalogue = PROGRAMMES.filter((p) => p.status === 'published' && (domain === 'all' || p.domainId === domain))
    .sort((a, b) => Number(b.skillIds.some((x) => gapSkills.has(x))) - Number(a.skillIds.some((x) => gapSkills.has(x))));

  return (
    <div className="stack-lg">
      <PageHead title="Learning" lead="Find Expervia Academy programmes that fit your path. Courses, enrolment, payment and certificates all stay in Academy. ETEN only shows the status Academy reports back." />
      <Notice tone="warn" icon="link"><strong>Academy connection: preview mode.</strong> This build isn&apos;t connected to a live Academy API. Statuses below are sample fixtures, and the links point to a placeholder Academy address. Last sample sync 15 Dec 2026, 05:45.</Notice>

      <Card title="My Academy learning" sub="Only statuses confirmed by Academy events are shown as enrolled or completed">
        <div className="scroll">
          <table className="tbl stk">
            <thead><tr><th>Programme</th><th>Status</th><th>Progress</th><th>Last Academy event</th><th><span className="sr">Open</span></th></tr></thead>
            <tbody>
              {s.learning.map((l) => {
                const p = programmeById(l.programmeId);
                return (
                  <tr key={l.programmeId}>
                    <td><strong>{p?.title}</strong><span className="small muted block">{l.programmeId}</span></td>
                    <td><LearningStatus status={l.status} sync={l.syncStatus} /></td>
                    <td>{l.progressPct !== undefined ? <span className="prog-cell"><Progress value={l.progressPct / 100} label="Academy-reported progress" /> <span className="small">{l.progressPct}%</span></span> : <span className="small muted">Not reported</span>}</td>
                    <td className="small">{l.lastEventId.startsWith('local') ? 'Link opened from ETEN' : `${l.lastEventId} · ${fmtDate(l.lastEventAt)}`}</td>
                    <td><a className="btn btn-ghost btn-sm" href={p?.deepLink} target="_blank" rel="noreferrer noopener">Open in Academy <Icon name="external" size={13} /></a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Academy catalogue" sub={target ? `Programmes covering your ${target.title} gaps are listed first` : undefined}
        action={<select className="sel" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Domain"><option value="all">All domains</option>{DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}>
        <div className="course-grid">
          {catalogue.map((p) => {
            const rec = p.skillIds.filter((x) => gapSkills.has(x));
            const mine = s.learning.find((l) => l.programmeId === p.id);
            return (
              <article key={p.id} className="course">
                <div className="row-between"><span className="kicker">{domainById(p.domainId)?.short} · {p.level}</span>{rec.length > 0 && <Pill tone="brand" icon="target">Fits your gaps</Pill>}</div>
                <h3>{p.title}</h3>
                <p className="small muted">{p.format} · {p.duration}</p>
                <p className="small">Covers {p.skillIds.map(skillName).join(', ')}</p>
                {rec.length > 0 && <p className="small"><strong>Why it&apos;s here:</strong> your target role needs {rec.map(skillName).join(' and ')}.</p>}
                <div className="course-foot">
                  {mine ? <LearningStatus status={mine.status} sync={mine.syncStatus} /> : <span />}
                  <a className="btn btn-soft btn-sm" href={p.deepLink} target="_blank" rel="noreferrer noopener" onClick={() => openAcademy(p.id)}>View in Academy <Icon name="external" size={13} /></a>
                </div>
              </article>
            );
          })}
        </div>
        <p className="small muted">Sample catalogue for this preview. Unpublished programmes are never shown or recommended.</p>
      </Card>
    </div>
  );
}
