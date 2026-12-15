'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import type { ProficiencyLevel, Provenance, Visibility } from '@/domain/types';
import { LEVELS, levelLabel, PROVENANCE } from '@/domain/proficiency';
import { Icon } from './icons';

export function PageHead({ title, lead, actions, kicker }: { title: string; lead?: ReactNode; actions?: ReactNode; kicker?: ReactNode }) {
  return (
    <header className="phead">
      <div>
        {kicker && <div className="kicker">{kicker}</div>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {actions && <div className="phead-actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, sub, action, children, className = '' }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <div>{title && <h2>{title}</h2>}{sub && <p className="muted small">{sub}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const Pill = ({ tone = 'neutral', children, icon }: { tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'bad' | 'info' | 'gold'; children: ReactNode; icon?: string }) => (
  <span className={`pill pill-${tone}`}>{icon && <Icon name={icon} size={13} />}{children}</span>
);

const PROV_ICON: Record<Provenance, string> = { self_declared: 'dash', self_assessed: 'eye', formally_assessed: 'badge', evidence_validated: 'check' };
export function ProvenanceBadge({ p, compact }: { p: Provenance | null; compact?: boolean }) {
  if (!p) return <span className="prov prov-none">Not recorded</span>;
  const m = PROVENANCE[p];
  return (
    <span className={`prov prov-${p}`} title={m.help}>
      <Icon name={PROV_ICON[p]} size={12} />
      {compact ? m.short : m.label}
    </span>
  );
}

/**
 * Four-segment proficiency meter. Fill style encodes provenance (solid = verified,
 * hatched = member's own claim) so it is never colour alone. `required` draws an
 * outlined target marker on the expected level.
 */
export function LevelMeter({ level, provenance, required, showLabel = true }: { level: ProficiencyLevel; provenance: Provenance | null; required?: ProficiencyLevel; showLabel?: boolean }) {
  return (
    <span className="meter-wrap">
      <span className="meter" role="img" aria-label={`${levelLabel(level)}${provenance ? `, ${PROVENANCE[provenance].label}` : ''}${required ? `; expected ${levelLabel(required)}` : ''}`}>
        {LEVELS.map(({ level: l }) => (
          <span key={l} className={`seg ${l <= level ? `on on-${provenance}` : ''} ${required && l <= required && l > level ? 'need' : ''}`} />
        ))}
      </span>
      {showLabel && <span className="meter-label">{level ? `L${level} ${levelLabel(level)}` : 'Not yet'}</span>}
    </span>
  );
}

export function ProvenanceLegend() {
  return (
    <div className="legend">
      {(Object.keys(PROVENANCE) as Provenance[]).map((p) => <ProvenanceBadge key={p} p={p} />)}
      <span className="legend-item"><span className="seg need demo" /> Level the role expects, not yet held</span>
    </div>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'brand' | 'ok' }) {
  return (
    <div className={`stat ${tone ? `stat-${tone}` : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {note && <div className="stat-note">{note}</div>}
    </div>
  );
}

export const Progress = ({ value, label }: { value: number; label?: string }) => (
  <span className="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
    <span style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
  </span>
);

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}{t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Focus the first field once when opened; keep Escape bound without re-running on every render.
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('.modal-body input, .modal-body select, .modal-body textarea, .modal-body button')?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export const Empty = ({ icon = 'info', title, children }: { icon?: string; title: string; children?: ReactNode }) => (
  <div className="empty"><Icon name={icon} size={28} /><strong>{title}</strong>{children && <p className="muted">{children}</p>}</div>
);

export const Notice = ({ tone = 'info', children, icon }: { tone?: 'info' | 'warn' | 'ok'; children: ReactNode; icon?: string }) => (
  <div className={`notice notice-${tone}`}><Icon name={icon ?? (tone === 'warn' ? 'alert' : tone === 'ok' ? 'check' : 'info')} size={18} /><div>{children}</div></div>
);

export const SampleNote = ({ children }: { children?: ReactNode }) => (
  <p className="sample-note"><Icon name="info" size={13} /> {children ?? 'Sample data for this preview.'}</p>
);

const VIS: Record<Visibility, { label: string; icon: string }> = { private: { label: 'Private', icon: 'lock' }, mentor: { label: 'Shared with mentor', icon: 'users' }, public: { label: 'Public', icon: 'globe' } };
export const VisibilityTag = ({ v }: { v: Visibility }) => <Pill icon={VIS[v].icon}>{VIS[v].label}</Pill>;

export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>
);

export const LevelSelect = ({ value, onChange, id }: { value: ProficiencyLevel; onChange: (l: ProficiencyLevel) => void; id?: string }) => (
  <div className="level-pick" id={id} role="radiogroup">
    {LEVELS.map((l) => (
      <button type="button" key={l.level} role="radio" aria-checked={value === l.level} className={value === l.level ? 'on' : ''} onClick={() => onChange(l.level)}>
        <strong>L{l.level} {l.label}</strong><span>{l.meaning}</span>
      </button>
    ))}
  </div>
);
