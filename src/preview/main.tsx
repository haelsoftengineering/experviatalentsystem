/**
 * Single-file click-through preview (NOT the production app).
 *
 * Renders the same feature components as the Next.js routes, but swaps the
 * App Router for hash-based navigation so the whole system can be hosted as
 * one static HTML file. Built by scripts/build-preview.mjs.
 */
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import '@/app/globals.css';
import { NavProvider, type NavImpl } from '@/lib/nav';
import { StoreProvider } from '@/state/store';
import { AppShell } from '@/components/AppShell';
import { OverviewView } from '@/features/dashboard/OverviewView';
import { CareerPathsView } from '@/features/career/CareerPathsView';
import { PathwayView } from '@/features/career/PathwayView';
import { RoleView } from '@/features/career/RoleView';
import { MySkillsView } from '@/features/skills/MySkillsView';
import { PlanView } from '@/features/plan/PlanView';
import { PortfolioView } from '@/features/portfolio/PortfolioView';
import { LearningView } from '@/features/learning/LearningView';
import { MentorshipView } from '@/features/mentorship/MentorshipView';
import { PodsView } from '@/features/pods/PodsView';
import { AdminView } from '@/features/admin/AdminView';
import { PlatformAnalyticsView } from '@/features/admin/PlatformAnalyticsView';

// '/career/roles/cloud-engineer' <-> '#career--roles--cloud-engineer' (hash may only hold letters, digits, hyphens)
const toHash = (p: string) => '#' + p.replace(/^\//, '').split('/').join('--');
const fromHash = (h: string) => (h.length > 1 ? '/' + h.slice(1).split('--').join('/') : '/career');

function route(path: string): ReactNode {
  const seg = path.split('/').filter(Boolean);
  if (seg[0] === 'admin') return seg[1] === 'analytics' ? <PlatformAnalyticsView /> : <AdminView />;
  switch (seg[1]) {
    case 'paths': return seg[2] ? <PathwayView key={seg[2]} domainId={seg[2]} /> : <CareerPathsView />;
    case 'roles': return <RoleView key={seg[2]} roleId={seg[2]} />;
    case 'skills': return <MySkillsView />;
    case 'plan': return <PlanView />;
    case 'portfolio': return <PortfolioView />;
    case 'learning': return <LearningView />;
    case 'mentorship': return <MentorshipView />;
    case 'pods': return <PodsView />;
    default: return <OverviewView />;
  }
}

function App() {
  const [path, setPath] = useState(() => fromHash(location.hash));
  useEffect(() => {
    const on = () => { setPath(fromHash(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const nav = useMemo<NavImpl>(() => ({
    path,
    go: (p) => { location.hash = toHash(p); },
    Link: ({ href, className, children, ...rest }) => <a href={toHash(href)} className={className} {...rest}>{children}</a>,
  }), [path]);
  return (
    <NavProvider value={nav}>
      <StoreProvider>
        <AppShell>{route(path)}</AppShell>
      </StoreProvider>
    </NavProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
