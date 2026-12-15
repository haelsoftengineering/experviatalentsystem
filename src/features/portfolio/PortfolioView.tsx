'use client';
import { useState } from 'react';
import { useStore } from '@/state/store';
import { skillName } from '@/state/derived';
import { DOMAINS, domainById, SKILLS } from '@/data/taxonomy';
import { Card, Empty, Field, fmtDate, Modal, Notice, PageHead, Pill, SampleNote, Tabs, VisibilityTag } from '@/components/ui';
import { Icon } from '@/components/icons';
import { ReviewTag } from '../dashboard/OverviewView';
import type { PortfolioItem, Visibility } from '@/domain/types';

const KIND: Record<PortfolioItem['kind'], string> = { project: 'Project', assignment: 'Practical assignment', experience: 'Work experience', publication: 'Article / publication', credential: 'Credential' };
const blank = { title: '', kind: 'project' as PortfolioItem['kind'], summary: '', role: '', contribution: '', outcome: '', technologies: '', skillIds: [] as string[], domainId: 'cloud', startDate: '2026-12-01', link: '', visibility: 'private' as Visibility };

export function PortfolioView() {
  const { s, setVisibility, requestReview, addPortfolio, removePortfolio } = useStore();
  const [filter, setFilter] = useState<'all' | 'reviewed' | 'unreviewed'>('all');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const items = s.portfolio.filter((p) => filter === 'all' || (filter === 'reviewed' ? p.reviewStatus === 'reviewed' : p.reviewStatus !== 'reviewed'));
  const valid = f.title && f.summary && f.contribution && f.skillIds.length && (!f.link || /^https:\/\//.test(f.link));

  return (
    <div className="stack-lg">
      <PageHead title="My Portfolio" lead="Projects, practical work, experience and credentials that show what you can do. An entry is your own claim until a reviewer looks at it."
        actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> Add entry</button>} />
      <Tabs value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All', count: s.portfolio.length }, { id: 'reviewed', label: 'Independently reviewed', count: s.portfolio.filter((p) => p.reviewStatus === 'reviewed').length }, { id: 'unreviewed', label: 'Not yet reviewed', count: s.portfolio.filter((p) => p.reviewStatus !== 'reviewed').length }]} />

      <div className="pf-grid">
        {items.map((p) => (
          <article key={p.id} className={`pf ${p.reviewStatus === 'reviewed' ? 'pf-reviewed' : ''}`}>
            <div className="pf-top"><span className="kicker">{KIND[p.kind]} · {domainById(p.domainId)?.short}</span><ReviewTag status={p.reviewStatus} /></div>
            <h2>{p.title}</h2>
            <p className="small">{p.summary}</p>
            <dl className="pf-dl small">
              <dt>My role</dt><dd>{p.role}</dd>
              <dt>Contribution</dt><dd>{p.contribution}</dd>
              <dt>Outcome</dt><dd>{p.outcome}</dd>
              <dt>Dates</dt><dd>{fmtDate(p.startDate)}{p.endDate ? ` to ${fmtDate(p.endDate)}` : ''}</dd>
            </dl>
            <div className="chips">{p.technologies.map((t) => <span key={t} className="chip">{t}</span>)}</div>
            <div className="chips">{p.skillIds.map((id) => <span key={id} className="chip chip-skill">{skillName(id)}</span>)}</div>
            {p.links.map((l) => <a key={l.url} className="small link" href={l.url} target="_blank" rel="noreferrer noopener"><Icon name="external" size={13} /> {l.label}</a>)}
            {p.reviewStatus === 'reviewed' && <div className="callout small"><strong>Reviewed by {p.reviewer} on {fmtDate(p.reviewedAt!)}</strong><span>“{p.reviewFeedback}”</span></div>}
            {p.reviewStatus === 'changes_requested' && <div className="callout callout-warn small"><strong>Reviewer asked for changes</strong><span>{p.reviewFeedback}</span></div>}
            <div className="pf-foot">
              <label className="vis-sel"><span className="sr">Visibility</span>
                <select className="sel" value={p.visibility} onChange={(e) => setVisibility(p.id, e.target.value as Visibility)}>
                  <option value="private">Private</option><option value="mentor">Shared with my mentor</option><option value="public">Public</option>
                </select>
              </label>
              <VisibilityTag v={p.visibility} />
              {p.reviewStatus === 'member_submitted' && <button className="btn btn-soft btn-sm" onClick={() => requestReview(p.skillIds[0], 'evidence_validated', 2, [p.id])}>Request review</button>}
              <button className="icon-btn" aria-label="Remove entry" onClick={() => removePortfolio(p.id)}><Icon name="x" size={16} /></button>
            </div>
          </article>
        ))}
        {!items.length && <Empty title="No entries" icon="folder">Add a project or piece of work to start.</Empty>}
      </div>
      <Notice>Uploaded files are validated and malware-scanned before anyone else can see them (server-side in production). Anyone can report inappropriate or infringing content for removal.</Notice>
      <SampleNote />

      <Modal open={open} title="Add portfolio entry" onClose={() => setOpen(false)}
        footer={<><button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={!valid} onClick={() => {
          addPortfolio({ title: f.title, kind: f.kind, summary: f.summary, role: f.role, contribution: f.contribution, outcome: f.outcome, technologies: f.technologies.split(',').map((t) => t.trim()).filter(Boolean), skillIds: f.skillIds, domainId: f.domainId, startDate: f.startDate, links: f.link ? [{ label: 'Link', url: f.link }] : [], visibility: f.visibility });
          setOpen(false); setF(blank);
        }}>Save entry</button></>}>
        <div className="form-grid">
          <Field label="Title"><input className="inp" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Type"><select className="sel" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PortfolioItem['kind'] })}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Career domain"><select className="sel" value={f.domainId} onChange={(e) => setF({ ...f, domainId: e.target.value })}>{DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
          <Field label="Start date"><input type="date" className="inp" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
        </div>
        <Field label="Summary"><textarea className="inp" rows={2} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></Field>
        <Field label="Your role"><input className="inp" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
        <Field label="Your individual contribution"><textarea className="inp" rows={2} value={f.contribution} onChange={(e) => setF({ ...f, contribution: e.target.value })} /></Field>
        <Field label="Outcome"><input className="inp" value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value })} /></Field>
        <Field label="Technologies" hint="Comma separated"><input className="inp" value={f.technologies} onChange={(e) => setF({ ...f, technologies: e.target.value })} /></Field>
        <Field label="Skills this demonstrates">
          <div className="chips">{SKILLS.filter((k) => k.domainId === f.domainId).map((k) => <button type="button" key={k.id} className={`chip chip-btn ${f.skillIds.includes(k.id) ? 'on' : ''}`} onClick={() => setF({ ...f, skillIds: f.skillIds.includes(k.id) ? f.skillIds.filter((x) => x !== k.id) : [...f.skillIds, k.id] })}>{k.name}</button>)}</div>
        </Field>
        <Field label="Link (optional)" hint="Repository, demo or article. Must start with https://"><input className="inp" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></Field>
        <Field label="Visibility"><select className="sel" value={f.visibility} onChange={(e) => setF({ ...f, visibility: e.target.value as Visibility })}><option value="private">Private</option><option value="mentor">Shared with my mentor</option><option value="public">Public</option></select></Field>
        <Notice>Saved as <strong>Member-submitted</strong>. Request a review to have it checked by an assessor.</Notice>
      </Modal>
    </div>
  );
}
