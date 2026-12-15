'use client';
/**
 * Career Guide — assistive explanation panel (PRD §6.4.1, §13).
 *
 * In this preview the text is assembled deterministically from approved pathway,
 * skills and catalogue data (no model call). When an AI provider is connected,
 * call it from a server route with ONLY the inputs listed in `groundingInputs`,
 * keep the label, and keep the "report" route. The AI must never change skill
 * levels or declare a member qualified.
 */
import { useState } from 'react';
import type { CareerRole } from '@/domain/types';
import type { GapSummary } from '@/domain/gap';
import { levelLabel, PROVENANCE } from '@/domain/proficiency';
import { skillById } from '@/data/taxonomy';
import { PROGRAMMES } from '@/data/catalogue';
import { Icon } from '@/components/icons';
import { useStore } from '@/state/store';

export const groundingInputs = ['target role competencies', 'member skill levels with provenance', 'published Academy catalogue'];

export function CareerGuide({ role, gap }: { role: CareerRole; gap: GapSummary }) {
  const { toast } = useStore();
  const [reported, setReported] = useState(false);
  const name = (id: string) => skillById(id)?.name ?? id;
  const gaps = gap.rows.filter((r) => r.status === 'gap' || r.status === 'missing');
  const unverified = gap.rows.filter((r) => r.status === 'met_unverified');
  const firstCourse = gaps.map((g) => PROGRAMMES.find((p) => p.status === 'published' && p.skillIds.includes(g.skillId))).find(Boolean);

  return (
    <div className="guide">
      <div className="guide-head"><Icon name="sparkles" size={16} /><strong>Career Guide</strong><span className="pill pill-gold">Assistive guidance · not an assessment</span></div>
      <p>
        For <strong>{role.title}</strong>, {gap.metVerified} of {gap.total} competencies are already met and verified on your record.
        {gaps.length > 0 && <> The largest gaps are {gaps.slice(0, 2).map((g) => `${name(g.skillId)} (you: ${g.current ? levelLabel(g.current) : 'not recorded'}, expected: ${levelLabel(g.required)})`).join(' and ')}.</>}
      </p>
      {unverified.length > 0 && <p>{unverified.map((u) => name(u.skillId)).join(', ')} meet{unverified.length === 1 ? 's' : ''} the expectation only on your {PROVENANCE[unverified[0].provenance!].label.toLowerCase()} record. A structured assessment or an evidence review would confirm {unverified.length === 1 ? 'it' : 'them'}; that decision is made by an authorised assessor, not by this guide.</p>}
      {firstCourse && <p>A sensible first step is <strong>{firstCourse.title}</strong> in Expervia Academy, followed by a practical project such as: “{role.projectIdeas[0]}”.</p>}
      <div className="guide-foot small">
        <span>Built only from: {groundingInputs.join(', ')}. Preview mode: no AI provider connected.</span>
        <button className="linkish" disabled={reported} onClick={() => { setReported(true); toast('Reported. The content team will review this guidance.'); }}><Icon name="flag" size={13} /> {reported ? 'Reported' : 'Report inaccurate guidance'}</button>
      </div>
    </div>
  );
}
