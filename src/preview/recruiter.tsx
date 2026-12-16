/**
 * Expervia Recruiter single-file click-through preview (NOT the production app).
 * Served at /recruiter/ next to the ETEN app at /app/. Same feature components as src/app/recruiter,
 * with hash routing. Both previews share browser storage, so the candidate's ETEN skills record
 * edited in /app/ appears in Recruiter: one identity, one record.
 */
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useState } from 'react';
import '@/app/globals.css';
import '@/app/recruiter/recruiter.css';
import { NavProvider, type NavImpl } from '@/lib/nav';
import { EcosystemProvider } from '@/lib/recruiterNav';
import { StoreProvider } from '@/state/store';
import { RecruiterStoreProvider } from '@/state/recruiterStore';
import { RecruiterShell } from '@/features/recruiter/RecruiterShell';
import { recruiterRoute } from '@/features/recruiter/routes';

// '/recruiter/employer/pipeline' <-> '#employer--pipeline'
const toHash = (p: string) => '#' + p.replace(/^\/recruiter\/?/, '').split('/').join('--');
const fromHash = (h: string) => (h.length > 1 ? '/recruiter/' + h.slice(1).split('--').join('/') : '/recruiter');
// ETEN app paths in the preview: '/career/skills' -> '/app/#career--skills'
const etenHash = (p: string) => '/app/#' + p.replace(/^\//, '').split('/').join('--');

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
    Link: ({ href, className, children, ...rest }) => <a href={href === '/recruiter' ? '#' : toHash(href)} className={className} {...rest}>{children}</a>,
  }), [path]);
  return (
    <NavProvider value={nav}>
      <EcosystemProvider value={{ eten: etenHash, etenHome: '/', recruiterSite: (window as { __EXPERVIA_RECRUITER_BASE__?: string }).__EXPERVIA_RECRUITER_BASE__ ?? '/recruiter/' }}>
        <StoreProvider>
          <RecruiterStoreProvider>
            <RecruiterShell>{recruiterRoute(path)}</RecruiterShell>
          </RecruiterStoreProvider>
        </StoreProvider>
      </EcosystemProvider>
    </NavProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
