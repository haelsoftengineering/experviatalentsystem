'use client';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { MENTORS, mentorById } from '@/data/catalogue';
import { domainById } from '@/data/taxonomy';
import { Card, fmtDate, Notice, PageHead, Pill, SampleNote } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { MentorshipRelationship } from '@/domain/types';

const SHARE: { k: keyof MentorshipRelationship['sharing']; label: string; desc: string }[] = [
  { k: 'goals', label: 'Development goals', desc: 'Your goals and their actions' },
  { k: 'pathway', label: 'Career pathway', desc: 'Your target role and gap view' },
  { k: 'skills', label: 'Skills record', desc: 'Levels and provenance (not assessment answers)' },
  { k: 'portfolio', label: 'Portfolio', desc: 'Entries set to "shared with my mentor"' },
];

export function MentorshipView() {
  const { s, setSharing, toggleMilestone, feedbackToPortfolio, toast } = useStore();
  const { target, gap } = useDerived();
  const rel = s.mentorship;
  const mentor = mentorById(rel.mentorId)!;
  const goal = (id?: string) => s.goals.find((g) => g.id === id)?.text;

  return (
    <div className="stack-lg">
      <PageHead title="Mentorship" lead="Connect your development goals to your ETEN mentorship. Booking, sessions and any payments stay in the existing Mentorship area." />
      <div className="grid g-3-2">
        <div className="stack">
          <Card title={mentor.name} sub={`${mentor.title} · mentoring since ${fmtDate(rel.startedAt)}`} action={<span className="btn btn-ghost btn-sm is-static" title="Existing ETEN Mentorship">Open sessions in Mentorship <Icon name="external" size={13} /></span>}>
            <h3 className="sub-h">Agreed development milestones</h3>
            <ul className="actions">
              {rel.milestones.map((m) => (
                <li key={m.id} className={`action ${m.status === 'done' ? 'is-done' : ''}`}>
                  <button className="check" aria-pressed={m.status === 'done'} onClick={() => toggleMilestone(m.id)} aria-label="Toggle milestone (mentor confirms in production)"><Icon name={m.status === 'done' ? 'check' : 'dash'} size={14} /></button>
                  <div className="grow"><strong>{m.text}</strong><span className="small muted block">Due {fmtDate(m.due)}{m.goalId && ` · linked to “${goal(m.goalId)}”`}</span></div>
                  <Pill tone={m.status === 'done' ? 'ok' : 'neutral'}>{m.status === 'done' ? 'Done' : 'Agreed'}</Pill>
                </li>
              ))}
            </ul>
            <h3 className="sub-h">Feedback against your goals</h3>
            {rel.feedback.map((f) => (
              <div key={f.id} className="callout">
                <span className="small muted">{fmtDate(f.date)}</span>
                <span>“{f.text}”</span>
                <label className="toggle small"><input type="checkbox" checked={f.addToPortfolio} onChange={(e) => feedbackToPortfolio(f.id, e.target.checked)} /> Show this feedback on my portfolio</label>
              </div>
            ))}
            <p className="small muted"><Icon name="lock" size={13} /> Private session notes stay in the mentorship record and are never shown here or to anyone outside the relationship.</p>
          </Card>

          <Card title="What your mentor sees" sub="Preview of the shared view, based on your choices">
            {!Object.values(rel.sharing).some(Boolean) && <p className="muted small">You aren&apos;t sharing anything right now.</p>}
            {rel.sharing.pathway && target && <p className="small"><strong>Target role:</strong> {target.title} ({domainById(target.domainId)?.name}) · {gap?.metVerified}/{gap?.total} verified</p>}
            {rel.sharing.goals && <p className="small"><strong>Goals:</strong> {s.goals.map((g) => g.text).join('; ')}</p>}
            {rel.sharing.skills && gap && <p className="small"><strong>Gaps:</strong> {gap.rows.filter((r) => r.status === 'gap' || r.status === 'missing').map((r) => skillName(r.skillId)).join(', ')}</p>}
            {rel.sharing.portfolio && <p className="small"><strong>Portfolio:</strong> {s.portfolio.filter((p) => p.visibility !== 'private').map((p) => p.title).join('; ') || 'no shared entries'}</p>}
          </Card>
        </div>

        <div className="stack">
          <Card title="Sharing with your mentor" sub="Nothing is shared until you switch it on. You can change this any time.">
            <ul className="share-list">
              {SHARE.map(({ k, label, desc }) => (
                <li key={k}>
                  <div className="grow"><strong className="small">{label}</strong><span className="small muted block">{desc}</span></div>
                  <button role="switch" aria-checked={rel.sharing[k]} className={`switch ${rel.sharing[k] ? 'on' : ''}`} onClick={() => setSharing(k, !rel.sharing[k])} aria-label={`Share ${label}`}><span /></button>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Find a mentor for your next step" sub="Matched on your target domain and goals">
            <ul className="list compact">
              {MENTORS.filter((m) => m.id !== rel.mentorId).map((m) => (
                <li key={m.id} className="list-row">
                  <span className="avatar avatar-sm">{m.name.split(' ').map((x) => x[0]).join('')}</span>
                  <div className="grow"><strong className="small">{m.name}</strong><span className="small muted block">{m.title} · {m.topics.slice(0, 2).join(', ')}</span></div>
                  <button className="btn btn-ghost btn-sm" disabled={m.availability === 'full'} onClick={() => toast('Request opened in ETEN Mentorship')}>{m.availability === 'full' ? 'Full' : 'Request'}</button>
                </li>
              ))}
            </ul>
          </Card>
          <Notice>Mentor profiles are sample entries. In production they come from the existing ETEN Mentorship module and follow its matching and consent rules.</Notice>
        </div>
      </div>
      <SampleNote />
    </div>
  );
}
