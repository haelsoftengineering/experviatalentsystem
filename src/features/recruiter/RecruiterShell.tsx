'use client';
/**
 * Expervia Recruiter product shell: its own brand, public navigation and a role-adaptive app layout.
 * Independent from ETEN's AppShell. Public pages never render dashboard data.
 */
import { TalentAssistantChat } from './TalentAssistantChat';
import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { AppLink, useNav } from '@/lib/nav';
import { RR, useEcosystem } from '@/lib/recruiterNav';
import { useRecruiter, ACTOR } from '@/state/recruiterStore';
import type { Workspace } from '@/domain/recruiter/types';
import { Wordmark, logoSrc } from './common';

const PUBLIC_NAV = [
  { href: RR.home, label: 'Home', short: 'Home' },
  { href: RR.employers, label: 'For Employers', short: 'For Employers' },
  { href: RR.candidates, label: 'For Candidates', short: 'For Candidates' },
  { href: RR.jobs, label: 'Find Jobs', short: 'Find Jobs' },
  { href: RR.employerTalent, label: 'Find Talent', short: 'Find Talent' },
  { href: RR.services, label: 'Recruitment Services', short: 'Services' },
];
// The wordmark already links home, so the desktop bar leaves Home out to make room for Blog and Press.
const DESKTOP_NAV = PUBLIC_NAV.filter((n) => n.href !== RR.home);

const APP_NAV: Record<Workspace, { href: string; label: string; icon: string }[]> = {
  employer: [
    { href: RR.employer, label: 'Overview', icon: 'home' },
    { href: RR.employerVacancies, label: 'Job vacancies', icon: 'briefcase' },
    { href: RR.employerPostJob, label: 'Post a job', icon: 'plus' },
    { href: RR.employerTalent, label: 'Find talent', icon: 'search' },
    { href: RR.employerInvitations, label: 'Invitations', icon: 'send' },
    { href: RR.employerPipeline, label: 'Candidate pipeline', icon: 'funnel' },
    { href: RR.employerInterviews, label: 'Interviews', icon: 'calendar' },
    { href: RR.employerDecisions, label: 'Hiring decisions', icon: 'handshake' },
    { href: RR.employerOutcomes, label: 'Outcomes', icon: 'chart' },
    { href: RR.employerTeam, label: 'Organisation & team', icon: 'users' },
  ],
  candidate: [
    { href: RR.candidate, label: 'Overview', icon: 'home' },
    { href: RR.candidateProfile, label: 'Professional profile', icon: 'user' },
    { href: RR.candidateJobs, label: 'Job opportunities', icon: 'briefcase' },
    { href: RR.candidateApps, label: 'Applications & invitations', icon: 'inbox' },
    { href: RR.candidatePrivacy, label: 'Privacy & discovery', icon: 'lock' },
  ],
  consultant: [
    { href: RR.consultant, label: 'Overview', icon: 'home' },
    { href: RR.consultantEngagements, label: 'Engagements', icon: 'handshake' },
    { href: RR.consultantRequests, label: 'Service requests', icon: 'inbox' },
    { href: RR.employerTalent, label: 'Talent search', icon: 'search' },
  ],
};

const WS_LABEL: Record<Workspace, { title: string; sub: string }> = {
  employer: { title: 'Lumen Ledger', sub: 'Employer workspace' },
  candidate: { title: 'Adaeze Okafor', sub: 'Candidate · ETEN member' },
  consultant: { title: 'Expervia Recruitment Services', sub: 'Consultant workspace' },
};

const isApp = (path: string) => /^\/recruiter\/(employer|candidate|consultant)(\/|$)/.test(path);
/** Talent search is shared by employers and consultants, so the app layout follows whoever is signed in. */
const appWorkspace = (path: string, ws: Workspace | null): Workspace | null => {
  if (path.startsWith('/recruiter/employer/talent')) return ws === 'consultant' ? 'consultant' : 'employer';
  const m = path.match(/^\/recruiter\/(employer|candidate|consultant)/);
  return m ? (m[1] as Workspace) : null;
};

export function RecruiterShell({ children }: { children: ReactNode }) {
  const { path } = useNav();
  const { s } = useRecruiter();
  return (
    <div className="rc">
      <a href="#rc-main" className="skip">Skip to content</a>
      {isApp(path) ? <AppLayout ws={appWorkspace(path, s.workspace)!}>{children}</AppLayout> : <PublicLayout>{children}</PublicLayout>}
      {isApp(path) && s.workspace === 'employer' && appWorkspace(path, s.workspace) === 'employer' && <TalentAssistantChat />}
      {s.toast && <div className="rc-toast" role="status">{s.toast}</div>}
    </div>
  );
}

/** Blog and Press are static pages built from content/ (scripts/content/newsroom.mjs), so they use plain links. */
const useNewsLinks = () => {
  const site = useEcosystem().recruiterSite ?? '/recruiter/';
  return [{ href: `${site}blog/`, label: 'Blog' }, { href: `${site}press/`, label: 'Press' }];
};

function PublicLayout({ children }: { children: ReactNode }) {
  const { path } = useNav();
  const news = useNewsLinks();
  const { s, signOut } = useRecruiter();
  const [open, setOpen] = useState(false);
  const home = s.workspace === 'employer' ? RR.employer : s.workspace === 'candidate' ? RR.candidate : s.workspace === 'consultant' ? RR.consultant : null;
  return (
    <>
      <DemoBar />
      <header className="rc-top">
        <div className="rc-wrap">
          <Wordmark />
          <nav className="rc-pubnav" aria-label="Expervia Recruiter">
            {DESKTOP_NAV.map((n) => <AppLink key={n.href} href={n.href}>{n.short}</AppLink>)}
            {news.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
          </nav>
          <div className="rc-top-act">
            {home ? (
              <>
                <button className="rc-signin linkish" style={{ color: '#fff' }} onClick={signOut}>Sign out</button>
                <AppLink href={home} className="btn btn-mint">My dashboard</AppLink>
              </>
            ) : (
              <>
                <AppLink href={RR.signIn} className="rc-signin">Sign in</AppLink>
                <AppLink href={RR.signIn} className="btn btn-mint">Get started</AppLink>
              </>
            )}
            <button className="rc-menu-btn" aria-expanded={open} aria-controls="rc-mobnav" aria-label="Menu" onClick={() => setOpen(!open)}><Icon name={open ? 'x' : 'menu'} /></button>
          </div>
        </div>
        <nav id="rc-mobnav" className={`rc-mobnav ${open ? 'open' : ''}`} aria-label="Expervia Recruiter mobile" onClick={() => setOpen(false)}>
          {PUBLIC_NAV.map((n) => <AppLink key={n.href} href={n.href}>{n.label}</AppLink>)}
          {news.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
          <AppLink href={home ?? RR.signIn}>{home ? 'My dashboard' : 'Sign in or get started'}</AppLink>
        </nav>
      </header>
      <main id="rc-main" key={path}>{children}</main>
      <PublicFooter />
    </>
  );
}

const MAIN = 'https://experviatechnologies.com';
const MAIN_LINKS: { title: string; links: [string, string][] }[] = [
  { title: 'Company', links: [['About Us', `${MAIN}/about`], ['Where We Work', `${MAIN}/africa`], ['Careers', `${MAIN}/#careers`], ['Blog', `${MAIN}/blog`], ['Newsroom', `${MAIN}/#newsroom`], ['Events', `${MAIN}/events`], ['Contact', `${MAIN}/contact`]] },
  { title: 'Community', links: [['ETEN Expert Network', `${MAIN}/join-eten`], ['Women in Tech', `${MAIN}/women-in-tech`], ['Mentorship', 'https://mentorship.experviatechnologies.com'], ['Member sign in', `${MAIN}/signin`]] },
  { title: 'Legal', links: [['Privacy Policy', `${MAIN}/#privacy`], ['Terms of Service', `${MAIN}/#terms`], ['Compliance', `${MAIN}/#compliance`], ['Security Architecture', `${MAIN}/#security`], ['Cookie Policy', `${MAIN}/#cookies`]] },
];

function PublicFooter() {
  const eco = useEcosystem();
  const news = useNewsLinks();
  return (
    <footer className="rc-foot">
      <div className="rc-wrap">
        <div className="rc-foot-top">
          <div className="rc-foot-brand">
            <span className="rc-mark"><img src={logoSrc} alt="Expervia Technologies" width={114} height={28} /><span className="rc-mark-word"><span className="rc-mark-dot" aria-hidden="true" />Recruiter</span></span>
            <span className="rc-foot-sub">Expervia Technologies · Expert Network · ETEN</span>
            <p>Empowering Africa&apos;s digital future through strategic innovation, enterprise technology and security-first managed services. Expervia Recruiter is our recruitment platform and managed recruitment service, powered by ETEN Talent Intelligence.</p>
            <div className="rc-foot-badges" aria-label="Partnerships"><span>Microsoft AI Cloud Partner</span><span>Microsoft Cloud Solutions Partner</span><span>Huawei Enterprise Partner</span></div>
          </div>
          <div className="rc-foot-join">
            <h4>Become a member</h4>
            <p>Apply through the official ETEN registration page.</p>
            <a className="btn btn-mint" href={`${MAIN}/join`} rel="noopener">Join ETEN <Icon name="arrow" size={16} /></a>
            <div className="rc-foot-contact">
              <a href="mailto:info@experviatechnologies.com">info@experviatechnologies.com</a>
              <a href="tel:+2349072241432">+234 907 224 1432</a>
              <a href="tel:+2348060335189">+234 806 033 5189</a>
            </div>
          </div>
        </div>
        <nav className="rc-foot-grid" aria-label="Footer">
          <div><h4>Expervia Recruiter</h4><ul>
            <li><AppLink href={RR.employers}>For Employers</AppLink></li>
            <li><AppLink href={RR.candidates}>For Candidates</AppLink></li>
            <li><AppLink href={RR.jobs}>Find Jobs</AppLink></li>
            <li><AppLink href={RR.services}>Recruitment Services</AppLink></li>
            {news.map((n) => <li key={n.href}><a href={n.href}>{n.label}</a></li>)}
            <li><a href={eco.etenHome}>ETEN Talent Intelligence</a></li>
            <li><AppLink href={RR.signIn}>Sign in</AppLink></li>
          </ul></div>
          {MAIN_LINKS.map((col) => (
            <div key={col.title}><h4>{col.title}</h4><ul>
              {col.links.map(([label, href]) => <li key={label}><a href={href} rel="noopener">{label}</a></li>)}
            </ul></div>
          ))}
        </nav>
        <div className="rc-foot-base">
          <span>© 2026 Expervia Technologies. ETEN is an initiative of Expervia Technologies. Preview build with sample data.</span>
          <span>Lagos, Nigeria</span>
        </div>
      </div>
    </footer>
  );
}

function DemoBar() {
  const { reset } = useRecruiter();
  return (
    <div className="rc-demo-bar" role="note">
      <Icon name="info" size={14} /> Preview with sample employers, vacancies and candidates. Nothing here is a real listing or person.
      <button onClick={reset}>Reset demo data</button>
    </div>
  );
}

function AppLayout({ ws, children }: { ws: Workspace; children: ReactNode }) {
  const { path, go } = useNav();
  const { s, signIn, signOut, reset } = useRecruiter();
  const eco = useEcosystem();
  const activeOrg = s.organisations.find((o) => o.id === s.activeOrgId);
  const myOrgs = s.organisations.filter((o) => o.id === 'org-lumen' || o.adminName);
  const wsTitle = ws === 'employer' && activeOrg ? activeOrg.name : WS_LABEL[ws].title;
  const nav = APP_NAV[ws];
  const on = (href: string) => (nav[0].href === href ? path === href : path === href || (path.startsWith(href + '/') && !nav.some((n) => n.href !== href && n.href.startsWith(href) && path.startsWith(n.href))));
  const signedIn = s.workspace === ws;
  const switchTo = (v: string) => { const [w, orgId] = v.split(':') as [Workspace, string?]; signIn(w, orgId); go(w === 'employer' ? RR.employer : w === 'candidate' ? RR.candidate : RR.consultant); };
  return (
    <div className="rc-app">
      <aside className="rc-side" aria-label="Workspace navigation">
        <Wordmark />
        <div className="rc-ws"><small>{WS_LABEL[ws].sub}</small><b>{wsTitle}</b></div>
        <nav className="rc-sidenav">
          {nav.map((n) => <AppLink key={n.href} href={n.href} className={on(n.href) ? 'on' : ''}><Icon name={n.icon} size={18} />{n.label}</AppLink>)}
        </nav>
        <div className="rc-side-foot">
          {ws === 'candidate' && <a href={eco.eten('/career/skills')}><Icon name="layers" size={14} /> My skills record in ETEN</a>}
          <AppLink href={RR.home}><Icon name="globe" size={14} /> Recruiter public site</AppLink>
          <span>One Expervia account across ETEN and Recruiter.</span>
        </div>
      </aside>
      <div className="rc-appcol">
        <div className="rc-mobbar">
          <div className="rc-mobbar-top"><Wordmark /><span className="small" style={{ color: 'rgba(255,255,255,.7)' }}>{WS_LABEL[ws].sub}</span></div>
          <nav className="rc-mobnav-app" aria-label="Workspace navigation">
            {nav.map((n) => <AppLink key={n.href} href={n.href} className={on(n.href) ? 'on' : ''}>{n.label}</AppLink>)}
          </nav>
        </div>
        <div className="rc-appbar">
          <div className="rc-appbar-l"><Icon name="lock" size={14} /> Signed in with one Expervia account · {signedIn ? (ws === 'employer' ? activeOrg?.adminName ?? ACTOR.employer : ACTOR[ws]) : 'not signed in'}</div>
          <div className="rc-appbar-r">
            <label className="toggle small"><span className="muted">Workspace</span>
              <select className="sel" value={signedIn ? (ws === 'employer' ? `employer:${s.activeOrgId}` : ws) : ''} onChange={(e) => switchTo(e.target.value)} aria-label="Switch demo workspace">
                {!signedIn && <option value="">Choose…</option>}
                {myOrgs.map((o) => <option key={o.id} value={`employer:${o.id}`}>Employer · {o.name}</option>)}
                <option value="candidate">Candidate · Adaeze Okafor</option>
                <option value="consultant">Consultant · Expervia</option>
              </select>
            </label>
            {signedIn && <button className="btn btn-ghost btn-sm" onClick={() => { signOut(); go(RR.home); }}><Icon name="logout" size={15} /> Sign out</button>}
          </div>
        </div>
        <main id="rc-main" className="rc-main">{children}</main>
        <footer className="rc-app-foot">
          <span>Expervia Recruiter · preview with sample data. No live database, email or payments.</span>
          <button className="linkish" onClick={reset}><Icon name="refresh" size={14} /> Reset demo data</button>
        </footer>
      </div>
    </div>
  );
}
