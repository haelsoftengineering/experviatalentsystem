'use client';
import { useState } from 'react';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { roleById } from '@/data/taxonomy';
import { Card, Empty, Field, fmtDate, Modal, Notice, PageHead, Pill, Progress, Tabs } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { ActionType, DevelopmentAction, RecommendationState } from '@/domain/types';
import { ENGINE_VERSION } from '@/domain/recommendations';

const TYPE_LABEL: Record<ActionType, string> = { course: 'Academy course', assessment: 'Assessment', project: 'Project', pod: 'Pod', mentorship: 'Mentorship', event: 'Pod activity', portfolio: 'Portfolio' };
const TYPE_ICON: Record<ActionType, string> = { course: 'book', assessment: 'badge', project: 'folder', pod: 'hex', mentorship: 'users', event: 'calendar', portfolio: 'folder' };

/** Which action types the member may tick off themselves (REC-005: only where completion is verifiable). */
const completionRule = (a: DevelopmentAction): { self: boolean; note: string } => {
  if (a.type === 'course') return { self: false, note: 'Completes when Expervia Academy confirms it' };
  if (a.type === 'assessment') return { self: false, note: 'Completes when an assessor records an outcome' };
  if (a.type === 'mentorship') return { self: false, note: 'Your mentor confirms this milestone' };
  return { self: true, note: 'You can mark this done' };
};

export function PlanView() {
  const { s, setRec, reportRec, setActionStatus, setActionDue, addGoal, addAction } = useStore();
  const { recs } = useDerived();
  const [tab, setTab] = useState<RecommendationState>('new');
  const [goalOpen, setGoalOpen] = useState(false);
  const [actionFor, setActionFor] = useState<string | null>(null);
  const [form, setForm] = useState({ text: '', date: '2027-06-30', type: 'project' as ActionType });

  const byState = (st: RecommendationState) => recs.filter((r) => (s.recState[r.id] ?? 'new') === st);
  const shown = byState(tab);

  return (
    <div className="stack-lg">
      <PageHead title="Development Plan" lead="Your goals, the actions you've chosen and suggestions from the recommendation engine. You decide what goes into your plan."
        actions={<button className="btn btn-primary" onClick={() => setGoalOpen(true)}><Icon name="plus" size={16} /> New goal</button>} />

      <div className="grid g-3-2">
        <div className="stack">
          {s.goals.map((g) => {
            const acts = s.actions.filter((a) => a.goalId === g.id);
            const done = acts.filter((a) => a.status === 'done').length;
            return (
              <Card key={g.id} title={g.text} sub={<>Target date {fmtDate(g.targetDate)}{g.targetRoleId && <> · linked to <strong>{roleById(g.targetRoleId)?.title}</strong></>}</>}
                action={<button className="btn btn-ghost btn-sm" onClick={() => setActionFor(g.id)}><Icon name="plus" size={14} /> Action</button>}>
                <div className="row-between small"><span>{done} of {acts.length} actions done</span></div>
                <Progress value={acts.length ? done / acts.length : 0} label="Goal progress" />
                <ul className="actions">
                  {acts.map((a) => {
                    const rule = completionRule(a);
                    return (
                      <li key={a.id} className={`action ${a.status === 'done' ? 'is-done' : ''}`}>
                        <span className={`ico-tile t-${a.type}`}><Icon name={TYPE_ICON[a.type]} size={16} /></span>
                        <div className="grow">
                          <strong>{a.title}</strong>
                          <span className="small muted block">{TYPE_LABEL[a.type]}{a.skillIds.length ? ` · ${a.skillIds.map(skillName).join(', ')}` : ''}</span>
                          <span className="small muted block">{a.status === 'done' && a.completionSource ? `Completed · confirmed by ${a.completionSource.replace('_', ' ')}` : rule.note}</span>
                        </div>
                        <input type="date" className="inp inp-date" value={a.dueDate} onChange={(e) => setActionDue(a.id, e.target.value)} aria-label="Due date" />
                        {rule.self ? (
                          <select className="sel" value={a.status} onChange={(e) => setActionStatus(a.id, e.target.value as DevelopmentAction['status'])} aria-label="Status">
                            <option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option>
                          </select>
                        ) : <Pill tone={a.status === 'done' ? 'ok' : a.status === 'in_progress' ? 'brand' : 'neutral'}>{a.status === 'done' ? 'Done' : a.status === 'in_progress' ? 'In progress' : 'To do'}</Pill>}
                      </li>
                    );
                  })}
                  {!acts.length && <li className="muted small">No actions yet. Accept a recommendation or add your own.</li>}
                </ul>
              </Card>
            );
          })}
        </div>

        <Card title="Recommendations" sub={`Rules-based engine ${ENGINE_VERSION}. Refreshes when your goals, skills or verified progress change.`}>
          <Tabs value={tab} onChange={setTab} items={[{ id: 'new', label: 'New', count: byState('new').length }, { id: 'saved', label: 'Saved', count: byState('saved').length }, { id: 'accepted', label: 'In plan', count: byState('accepted').length }, { id: 'dismissed', label: 'Dismissed', count: byState('dismissed').length }]} />
          <ul className="recs">
            {shown.map((r) => (
              <li key={r.id} className="rec">
                <div className="rec-top"><span className={`ico-tile t-${r.type}`}><Icon name={TYPE_ICON[r.type]} size={16} /></span><div className="grow"><span className="kicker">{TYPE_LABEL[r.type]}</span><strong>{r.title}</strong></div></div>
                <p className="small"><strong>Why:</strong> {r.rationale}</p>
                <div className="rec-meta small muted"><span>Rule {r.ruleId}</span>{r.origin === 'ai_assisted' && <Pill tone="gold">AI-assisted</Pill>}</div>
                <div className="rec-actions">
                  {tab !== 'accepted' && <button className="btn btn-primary btn-sm" onClick={() => setRec(r, 'accepted')}>Add to plan</button>}
                  {tab === 'new' && <button className="btn btn-ghost btn-sm" onClick={() => setRec(r, 'saved')}><Icon name="bookmark" size={14} /> Save</button>}
                  {tab !== 'dismissed' && tab !== 'accepted' && <button className="btn btn-ghost btn-sm" onClick={() => setRec(r, 'dismissed')}>Dismiss</button>}
                  {tab === 'dismissed' && <button className="btn btn-ghost btn-sm" onClick={() => setRec(r, 'new')}>Restore</button>}
                  <button className="linkish small" disabled={s.recReports.includes(r.id)} onClick={() => reportRec(r.id)}><Icon name="flag" size={13} /> {s.recReports.includes(r.id) ? 'Reported' : 'Report'}</button>
                </div>
              </li>
            ))}
            {!shown.length && <Empty title="Nothing here" icon="target" />}
          </ul>
          <Notice>Recommendations never change your skill levels and are never used for hiring, promotion or eligibility decisions.</Notice>
        </Card>
      </div>

      <Modal open={goalOpen} title="New development goal" onClose={() => setGoalOpen(false)}
        footer={<><button className="btn btn-ghost" onClick={() => setGoalOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={!form.text} onClick={() => { addGoal({ text: form.text, targetDate: form.date, targetRoleId: s.profile.targetRoleId }); setGoalOpen(false); setForm({ ...form, text: '' }); }}>Add goal</button></>}>
        <Field label="Goal"><input className="inp" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="e.g. Lead a Pod project end to end" /></Field>
        <Field label="Target date"><input type="date" className="inp" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
      </Modal>
      <Modal open={!!actionFor} title="Add an action" onClose={() => setActionFor(null)}
        footer={<><button className="btn btn-ghost" onClick={() => setActionFor(null)}>Cancel</button><button className="btn btn-primary" disabled={!form.text} onClick={() => { addAction({ goalId: actionFor!, title: form.text, type: form.type, skillIds: [], dueDate: form.date }); setActionFor(null); setForm({ ...form, text: '' }); }}>Add action</button></>}>
        <Field label="Action"><input className="inp" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="What will you do?" /></Field>
        <Field label="Type"><select className="sel" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ActionType })}>{(['project', 'portfolio', 'event', 'course', 'assessment'] as ActionType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}</select></Field>
        <Field label="Due date"><input type="date" className="inp" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
