'use client';
import { CareerCoachChat } from '@/features/career/CareerCoachChat';
import { useEffect, type ReactNode } from 'react';
import logo from '@/assets/logo-white.png';
import { AppLink, R, useNav } from '@/lib/nav';
import { useStore } from '@/state/store';
import { ROLE_LABEL, can } from '@/domain/permissions';
import type { Role } from '@/domain/types';
import { Icon } from './icons';

const logoSrc = typeof logo === 'string' ? logo : (logo as { src: string }).src;

/** Career & Development sub-navigation (PRD §8). */
const SUBNAV = [
  { href: R.overview, label: 'Overview', icon: 'home' },
  { href: R.paths, label: 'Career Paths', icon: 'route' },
  { href: R.skills, label: 'My Skills', icon: 'layers' },
  { href: R.plan, label: 'Development Plan', icon: 'target' },
  { href: R.portfolio, label: 'My Portfolio', icon: 'folder' },
  { href: R.learning, label: 'Learning', icon: 'book' },
  { href: R.mentorship, label: 'Mentorship', icon: 'users' },
  { href: R.pods, label: 'Pods', icon: 'hex' },
];

/** Existing ETEN areas — shown for context only; they belong to the existing platform. */
const ETEN_NAV = ['Home', 'Community', 'Events', 'Directory'];

export function AppShell({ children }: { children: ReactNode }) {
  const { s, setRole, reset } = useStore();
  const { path } = useNav();
  const showAdmin = can(s.role, 'view_review_queue') || can(s.role, 'view_aggregate_analytics');
  const inAdmin = path.startsWith('/admin');
  // Label table cells for the stacked mobile table layout (.tbl.stack).
  useEffect(() => {
    const label = () => document.querySelectorAll<HTMLTableCellElement>('table.stk td:not([data-l])').forEach((c) => {
      const th = c.closest('table')?.querySelectorAll('thead th')[c.cellIndex];
      c.dataset.l = th?.textContent ?? '';
    });
    label();
    const mo = new MutationObserver(label);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  const isActive = (href: string) => (href === R.overview ? path === href : path.startsWith(href) || (href === R.paths && path.startsWith('/career/roles')));

  return (
    <div className="app">
      <a href="#main" className="skip">Skip to content</a>
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href="/" title="ETEN home">
            <img src={logoSrc} alt="Expervia Technologies" width={122} height={30} />
            <span className="brand-sep" />
            <span className="brand-eten">ETEN</span>
          </a>
          <nav className="globalnav" aria-label="ETEN">
            {ETEN_NAV.map((l) => <span key={l} className="gn-item gn-existing" title="Existing ETEN area (not part of this module)">{l}</span>)}
            <AppLink href={R.overview} className={`gn-item ${!inAdmin ? 'gn-on' : ''}`}>Career &amp; Development</AppLink>
            {showAdmin && <AppLink href={R.admin} className={`gn-item ${path.startsWith(R.admin) ? 'gn-on' : ''}`}>Talent Admin</AppLink>}
            {can(s.role, 'view_aggregate_analytics') && <AppLink href={R.analytics} className={`gn-item ${path.startsWith(R.analytics) ? 'gn-on' : ''}`}>Platform Analytics</AppLink>}
          </nav>
          <div className="topbar-right">
            <label className="role-switch">
              <span>View as</span>
              <select value={s.role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Demo role">
                {(['member', 'assessor', 'admin'] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </label>
            <span className="avatar" title={s.profile.name}>{s.role === 'member' ? s.profile.initials : s.role === 'assessor' ? 'SA' : 'AD'}</span>
          </div>
        </div>
      </header>
      {!inAdmin && (
        <nav className="subnav" aria-label="Career and Development">
          <div className="subnav-in">
            {SUBNAV.map((i) => (
              <AppLink key={i.href} href={i.href} className={`sn-item ${isActive(i.href) ? 'sn-on' : ''}`}><Icon name={i.icon} size={17} />{i.label}</AppLink>
            ))}
          </div>
        </nav>
      )}
      <main id="main" className="main">{children}</main>
      <CareerCoachChat />
      <footer className="foot">
        <div className="foot-in">
          <span>ETEN Talent Intelligence &amp; Career Development · preview build with sample data. No live Academy, Pods or Mentorship connection.</span>
          <button className="linkish" onClick={reset}><Icon name="refresh" size={14} /> Reset demo data</button>
        </div>
      </footer>
      {s.toast && <div className="toast" role="status">{s.toast}</div>}
    </div>
  );
}
