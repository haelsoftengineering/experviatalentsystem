'use client';
import { GithubEvidenceCard } from './GithubEvidenceCard';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { DOMAINS, domainById, SKILLS, skillById } from '@/data/taxonomy';
import { Card, Empty, Field, fmtDate, LevelMeter, LevelSelect, Modal, Notice, PageHead, Pill, ProvenanceBadge, ProvenanceLegend, SampleNote, Tabs } from '@/components/ui';
import { Icon } from '@/components/icons';
import { levelLabel, PROVENANCE, type SkillStanding } from '@/domain/proficiency';
import type { ProficiencyLevel } from '@/domain/types';
import { badgeEligibility } from '@/domain/badges';
import { BadgesPanel } from './BadgesPanel';

type Dialog = { kind: 'add' } | { kind: 'edit'; skillId: string } | { kind: 'self'; skillId: string } | { kind: 'review'; skillId: string } | null;

export function MySkillsView() {
  const { s, removeSkill } = useStore();
  const { standings, target } = useDerived();
  const [tab, setTab] = useState<'record' | 'history' | 'badges'>('record');
  const [badgeFocus, setBadgeFocus] = useState<string>();
  const shareable = standings.filter((st) => badgeEligibility(st).eligible).length;
  const [domain, setDomain] = useState('all');
  const [dlg, setDlg] = useState<Dialog>(null);
  const required = new Map(target?.competencies.map((c) => [c.skillId, c.requiredLevel]));

  const rows = standings
    .filter((st) => domain === 'all' || skillById(st.skillId)?.domainId === domain)
    .sort((a, b) => (required.has(b.skillId) ? 1 : 0) - (required.has(a.skillId) ? 1 : 0) || skillName(a.skillId).localeCompare(skillName(b.skillId)));

  return (
    <div className="stack-lg">
      <PageHead title="My Skills" lead="Your skills record on the ETEN four-level scale. Every level shows where it came from, so a self-declared skill never looks verified."
        actions={<button className="btn btn-primary" onClick={() => setDlg({ kind: 'add' })}><Icon name="plus" size={16} /> Add a skill</button>} />

      <div className="scale-strip">
        {[1, 2, 3, 4].map((l) => <div key={l}><strong>L{l} {levelLabel(l as ProficiencyLevel)}</strong><span className="small muted">{['Understands foundations; needs guidance.', 'Common tasks with limited guidance.', 'Delivers complex work independently.', 'Designs, leads and mentors others.'][l - 1]}</span></div>)}
      </div>

      <Tabs value={tab} onChange={setTab} items={[{ id: 'record', label: 'Skills record', count: standings.length }, { id: 'history', label: 'Assessment history', count: s.assessments.length }, { id: 'badges', label: 'Badges', count: shareable }]} />

      {tab === 'badges' ? <BadgesPanel focusSkillId={badgeFocus} /> : tab === 'record' ? (
        <Card title="Skills record" sub={target ? `Skills your target role (${target.title}) needs are listed first.` : undefined}
          action={<select className="sel" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Filter by domain"><option value="all">All domains</option>{DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}>
          {rows.length ? (
            <div className="scroll">
              <table className="tbl stk">
                <thead><tr><th>Skill</th><th>Current level</th><th>Source</th><th>Your declaration</th><th>Target</th><th><span className="sr">Actions</span></th></tr></thead>
                <tbody>{rows.map((st) => <SkillRow key={st.skillId} st={st} required={required.get(st.skillId)} onDlg={setDlg} onRemove={() => removeSkill(st.skillId)} onShare={() => { setBadgeFocus(st.skillId); setTab('badges'); }} />)}</tbody>
              </table>
            </div>
          ) : <Empty title="No skills in this domain yet" icon="layers">Add a skill to start your record.</Empty>}
          <ProvenanceLegend />
        </Card>
      ) : (
        <Card title="Assessment history" sub="Every outcome keeps its rubric and framework version. Later framework changes never rewrite these.">
          <div className="scroll">
            <table className="tbl stk">
              <thead><tr><th>Skill</th><th>Type</th><th>Level</th><th>Status</th><th>Source</th><th>Rubric</th><th>Date</th></tr></thead>
              <tbody>
                {s.assessments.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{skillName(a.skillId)}</strong>{a.feedback && <p className="small muted">“{a.feedback}”</p>}</td>
                    <td><ProvenanceBadge p={a.type} /></td>
                    <td className="nowrap">L{a.level} {levelLabel(a.level)}</td>
                    <td><Pill tone={a.status === 'approved' ? 'ok' : a.status === 'pending_review' ? 'info' : a.status === 'changes_requested' ? 'warn' : 'neutral'}>{a.status.replace('_', ' ')}</Pill></td>
                    <td className="small">{a.source}</td>
                    <td className="small nowrap">{a.rubricVersion}</td>
                    <td className="small nowrap">{fmtDate(a.decidedAt ?? a.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <GithubEvidenceCard />
      <SampleNote />
      <SkillDialogs dlg={dlg} close={() => setDlg(null)} />
    </div>
  );
}

function SkillRow({ st, required, onDlg, onRemove, onShare }: { st: SkillStanding; required?: ProficiencyLevel; onDlg: (d: Dialog) => void; onRemove: () => void; onShare: () => void }) {
  const sk = skillById(st.skillId);
  const differs = st.declared && st.provenance !== 'self_declared' && st.declared.declaredLevel !== st.level;
  return (
    <tr>
      <td><strong>{sk?.name}</strong><span className="small muted block">{domainById(sk?.domainId)?.short} · {sk?.category}</span></td>
      <td><LevelMeter level={st.level} provenance={st.provenance} required={required} /></td>
      <td>
        <ProvenanceBadge p={st.provenance} />
        {st.pending && <span className="block"><Pill tone="info" icon="clock">{PROVENANCE[st.pending.type].label} review pending</Pill></span>}
      </td>
      <td className="small">{st.declared ? <>L{st.declared.declaredLevel} {differs && <span className="muted">(verified level differs)</span>}</> : <span className="muted">none</span>}</td>
      <td className="small nowrap">{required ? `L${required}` : <span className="muted">n/a</span>}</td>
      <td>
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => onDlg({ kind: 'edit', skillId: st.skillId })}>Edit</button>
          <button className="btn btn-ghost btn-sm" onClick={() => onDlg({ kind: 'self', skillId: st.skillId })}>Self-assess</button>
          <button className="btn btn-soft btn-sm" disabled={!!st.pending} onClick={() => onDlg({ kind: 'review', skillId: st.skillId })}>Get verified</button>
          {badgeEligibility(st).eligible && <button className="btn btn-ghost btn-sm" onClick={onShare} title="Share this verified skill as a badge"><Icon name="badge" size={14} /> Badge</button>}
          {st.declared && <button className="icon-btn" aria-label="Remove self-declared skill" title="Remove self-declared skill" onClick={onRemove}><Icon name="x" size={16} /></button>}
        </div>
      </td>
    </tr>
  );
}

function SkillDialogs({ dlg, close }: { dlg: Dialog; close: () => void }) {
  const { s, upsertSkill, selfAssess, requestReview } = useStore();
  const [q, setQ] = useState('');
  const [pick, setPick] = useState('');
  const [level, setLevel] = useState<ProficiencyLevel>(2);
  const [note, setNote] = useState('');
  const [reviewType, setReviewType] = useState<'formally_assessed' | 'evidence_validated'>('formally_assessed');
  const [evidence, setEvidence] = useState('');
  const [answers, setAnswers] = useState<number[]>([1, 1, 1, 1]);
  const owned = new Set(s.skills.map((k) => k.skillId));
  const hits = useMemo(() => SKILLS.filter((k) => !owned.has(k.id) && (k.name + k.category + (domainById(k.domainId)?.name ?? '')).toLowerCase().includes(q.toLowerCase())).slice(0, 8), [q, s.skills]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!dlg) return null;
  const done = () => { close(); setQ(''); setPick(''); setNote(''); setEvidence(''); setAnswers([1, 1, 1, 1]); };

  if (dlg.kind === 'add' || dlg.kind === 'edit') {
    const skillId = dlg.kind === 'edit' ? dlg.skillId : pick;
    return (
      <Modal open title={dlg.kind === 'add' ? 'Add a skill' : `Edit ${skillName(dlg.skillId)}`} onClose={done}
        footer={<><button className="btn btn-ghost" onClick={done}>Cancel</button><button className="btn btn-primary" disabled={!skillId} onClick={() => { upsertSkill(skillId, level, note || undefined); done(); }}>Save as self-declared</button></>}>
        {dlg.kind === 'add' && (
          <Field label="Skill" hint="Search the ETEN skills taxonomy">
            <input className="inp" value={q} onChange={(e) => { setQ(e.target.value); setPick(''); }} placeholder="e.g. Kubernetes, SQL, incident response" />
            <div className="pick-list">{hits.map((k) => <button type="button" key={k.id} className={pick === k.id ? 'on' : ''} onClick={() => setPick(k.id)}><strong>{k.name}</strong><span className="small muted">{domainById(k.domainId)?.short} · {k.category}</span></button>)}</div>
          </Field>
        )}
        <Field label="Your level"><LevelSelect value={level} onChange={setLevel} /></Field>
        <Field label="Note (optional)"><input className="inp" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Context, tools, years of use" /></Field>
        <Notice>This will show as <strong>Self-declared</strong> until you complete an assessment or an assessor reviews evidence.</Notice>
      </Modal>
    );
  }

  if (dlg.kind === 'self') {
    const qs = ['How often do you use this skill without help?', 'Could you explain the key design decisions to a colleague?', 'Have you troubleshot a non-trivial problem with it?', 'Have you designed or led work using it, or coached others?'];
    const score = answers.reduce((a, b) => a + b, 0);
    const result = (score <= 4 ? 1 : score <= 7 ? 2 : score <= 10 ? 3 : 4) as ProficiencyLevel;
    return (
      <Modal open title={`Guided self-assessment: ${skillName(dlg.skillId)}`} onClose={done}
        footer={<><button className="btn btn-ghost" onClick={done}>Cancel</button><button className="btn btn-primary" onClick={() => { selfAssess(dlg.skillId, result); done(); }}>Save result (L{result})</button></>}>
        <p className="small muted">Rubric ETEN-RB-2026.1 · sample questions. Scoring logic is shown here because this is a self-assessment; formal assessments never expose answer keys.</p>
        {qs.map((qq, i) => (
          <Field key={qq} label={qq}>
            <div className="seg-ctl">{['Not yet', 'Sometimes', 'Usually', 'Always'].map((l, v) => <button type="button" key={l} className={answers[i] === v ? 'on' : ''} onClick={() => setAnswers(answers.map((x, j) => (j === i ? v : x)))}>{l}</button>)}</div>
          </Field>
        ))}
        <Notice>Suggested level: <strong>L{result} {levelLabel(result)}</strong>. It will be labelled <strong>Self-assessed</strong>.</Notice>
      </Modal>
    );
  }

  const items = [...s.portfolio].sort((a, b) => Number(b.skillIds.includes(dlg.skillId)) - Number(a.skillIds.includes(dlg.skillId)));
  return (
    <Modal open title={`Get ${skillName(dlg.skillId)} verified`} onClose={done}
      footer={<><button className="btn btn-ghost" onClick={done}>Cancel</button><button className="btn btn-primary" disabled={reviewType === 'evidence_validated' && !evidence} onClick={() => { requestReview(dlg.skillId, reviewType, level, evidence ? [evidence] : []); done(); }}>Send to assessor queue</button></>}>
      <Field label="Route">
        <div className="level-pick">
          <button type="button" className={reviewType === 'formally_assessed' ? 'on' : ''} onClick={() => setReviewType('formally_assessed')}><strong>Structured assessment</strong><span>Questions and a practical task scored against the rubric, then reviewed by an assessor.</span></button>
          <button type="button" className={reviewType === 'evidence_validated' ? 'on' : ''} onClick={() => setReviewType('evidence_validated')}><strong>Evidence review</strong><span>An assessor reviews a portfolio project that demonstrates the skill.</span></button>
        </div>
      </Field>
      {reviewType === 'evidence_validated' && (
        <Field label="Evidence" hint="Choose a portfolio entry">
          <select className="sel" value={evidence} onChange={(e) => setEvidence(e.target.value)}><option value="">Select…</option>{items.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        </Field>
      )}
      <Field label="Level you're seeking"><LevelSelect value={level} onChange={setLevel} /></Field>
      <Notice>Only an authorised assessor assigned to this review can record the outcome. Your level won&apos;t change until they do.</Notice>
    </Modal>
  );
}
