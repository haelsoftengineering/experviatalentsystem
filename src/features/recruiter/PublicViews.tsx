'use client';
/** Expervia Recruiter public website (Layer A). No login needed; never shows private dashboard data. */
import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { Field, ProvenanceBadge, LevelMeter } from '@/components/ui';
import { AppLink, useNav } from '@/lib/nav';
import { RR } from '@/lib/recruiterNav';
import { useRecruiter, RC_TODAY, useSkillEvidence } from '@/state/recruiterStore';
import { isPublic } from '@/domain/recruiter/vacancy';
import { DOMAINS } from '@/data/taxonomy';
import { PLANS } from '@/data/recruiter/sample';
import type { ServiceRequest, Vacancy, Workspace } from '@/domain/recruiter/types';
import { MatchPanel, OrgBadge, SampleTag, VacancyMeta, skillName } from './common';

/* ── Homepage ─────────────────────────────────────────────────────── */
export function RecruiterHomeView() {
  return (
    <>
      <Hero />
      <EntryPoints />
      <Values />
      <Solutions />
      <HowItWorks />
      <TalentIntelligence />
      <ServicesBand />
      <Opportunities />
      <FinalCta />
    </>
  );
}

/** The market the static page was built for (set by scripts/build-preview.mjs); Nigeria in the Next.js app. */
function marketName(): string {
  const m = typeof window !== 'undefined' ? (window as { __EXPERVIA_MARKET__?: { name?: string } }).__EXPERVIA_MARKET__ : undefined;
  return m?.name ?? 'Nigeria';
}

function Hero() {
  return (
    <section className="rc-hero">
      <div className="rc-wrap">
        <div>
          <span className="rc-eyebrow"><Icon name="sparkles" size={15} /> Intelligent talent acquisition · {marketName()}</span>
          <h1>Find the Right Talent. <em>Build Better Teams.</em></h1>
          <p className="lead">An intelligent recruitment platform that connects organisations with qualified professionals through talent discovery, skills intelligence and smarter recruitment workflows.</p>
          <p className="sub">From publishing vacancies and managing applications to discovering skills-validated professionals, Expervia Recruiter gives organisations the tools and support to hire with greater confidence.</p>
          <div className="rc-ctas">
            <AppLink href={RR.employerTalent} className="btn btn-mint btn-lg"><Icon name="search" size={18} /> Find Talent</AppLink>
            <AppLink href={RR.jobs} className="btn btn-outline-light btn-lg">Explore Opportunities</AppLink>
          </div>
          <div className="rc-ctas-2">
            <AppLink href={RR.employerPostJob}><Icon name="plus" size={16} /> Post a Job</AppLink>
            <AppLink href={RR.services}><Icon name="handshake" size={16} /> Request Recruitment Services</AppLink>
          </div>
        </div>
        <HeroMock />
      </div>
    </section>
  );
}

function HeroMock() {
  return (
    <div className="rc-mock" aria-label="Illustration of the Expervia Recruiter pipeline with sample candidates" role="img">
      <div className="rc-mock-h"><b>Cloud Engineer · pipeline</b><span className="pill pill-teal">14 applicants</span></div>
      <div className="rc-mock-cols">
        <div className="rc-mock-col"><span>Screening</span>
          <div className="rc-mock-card"><div className="rc-mock-who"><span className="rc-av">AO</span><b>A. Okafor</b></div><ProvenanceBadge p="formally_assessed" compact /></div>
          <div className="rc-mock-card"><div className="rc-mock-who"><span className="rc-av">TB</span><b>T. Bakare</b></div><ProvenanceBadge p="self_declared" compact /></div>
        </div>
        <div className="rc-mock-col"><span>Shortlisted</span>
          <div className="rc-mock-card hl"><div className="rc-mock-who"><span className="rc-av">SA</span><b>S. Akinwale</b></div><ProvenanceBadge p="evidence_validated" compact /></div>
        </div>
        <div className="rc-mock-col"><span>Interview</span>
          <div className="rc-mock-card"><div className="rc-mock-who"><span className="rc-av">IM</span><b>I. Musa</b></div><ProvenanceBadge p="evidence_validated" compact /></div>
        </div>
      </div>
      <div className="rc-mock-explain">
        <div className="rc-mock-row"><b>Why S. Akinwale matches</b><span className="muted small">explainable</span></div>
        <div className="rc-mock-row"><span>Infrastructure as code</span><LevelMeter level={4} provenance="evidence_validated" required={3} showLabel={false} /></div>
        <div className="rc-mock-row"><span>Cloud networking</span><LevelMeter level={4} provenance="formally_assessed" required={3} showLabel={false} /></div>
        <div className="rc-mock-row"><span>Cost management</span><LevelMeter level={3} provenance="self_declared" required={2} showLabel={false} /></div>
      </div>
      <div className="rc-float"><Icon name="check" size={18} /> Every requirement shows its evidence. You decide who moves on.</div>
    </div>
  );
}

function EntryPoints() {
  return (
    <section className="rc-entry" aria-label="Choose how you use Expervia Recruiter">
      <div className="rc-wrap rc-entry-grid">
        <article className="rc-entry-card">
          <span className="rc-entry-ico"><Icon name="building" /></span>
          <h3>For Employers</h3>
          <p>Publish vacancies, run your hiring pipeline and discover professionals who have chosen to be found.</p>
          <div className="rc-entry-act">
            <AppLink href={RR.employerPostJob} className="btn btn-rc">Post a Job</AppLink>
            <AppLink href={RR.employerTalent} className="btn btn-ghost">Find Talent</AppLink>
          </div>
        </article>
        <article className="rc-entry-card alt">
          <span className="rc-entry-ico"><Icon name="user" /></span>
          <h3>For Candidates</h3>
          <p>Use your ETEN skills record to apply, and decide for yourself whether employers can find you.</p>
          <div className="rc-entry-act">
            <AppLink href={RR.jobs} className="btn btn-rc">Explore Opportunities</AppLink>
            <AppLink href={RR.signIn} className="btn btn-ghost">Create a Professional Profile</AppLink>
          </div>
        </article>
        <article className="rc-entry-card gold">
          <span className="rc-entry-ico"><Icon name="handshake" /></span>
          <h3>For Recruitment Consultants</h3>
          <p>Expervia consultants source, screen and shortlist for client organisations. Organisations can ask us to recruit for them.</p>
          <div className="rc-entry-act">
            <AppLink href={RR.services} className="btn btn-rc">Request Recruitment Services</AppLink>
            <AppLink href={RR.signIn} className="btn btn-ghost">Consultant sign in</AppLink>
          </div>
        </article>
      </div>
    </section>
  );
}

const VALUES = [
  { icon: 'search', title: 'Discover qualified professionals', text: 'Search technology professionals who have opted in to be found, filtered by skills, level and availability.' },
  { icon: 'funnel', title: 'Manage recruitment efficiently', text: 'One pipeline from new application to hire, with every stage change recorded.' },
  { icon: 'badge', title: 'Assess candidates', text: 'Use structured assessments, practical tasks and interview scorecards with a clear rubric.' },
  { icon: 'layers', title: 'Identify relevant skills', text: 'Requirements use the same skills framework that ETEN members build their records against.' },
  { icon: 'target', title: 'Make better-informed decisions', text: 'See which requirements are met with verified evidence and which rest on the candidate’s own report.' },
  { icon: 'handshake', title: 'Get professional recruitment support', text: 'Ask Expervia’s recruitment team to run some or all of the process for you.' },
];
function Values() {
  return (
    <section className="rc-sec">
      <div className="rc-wrap">
        <div className="rc-head"><p className="rc-kicker">Why Expervia Recruiter</p><h2 className="rc-h2">Recruitment software and real talent intelligence, in one place.</h2></div>
        <div className="rc-values">
          {VALUES.map((v) => <div key={v.title} className="rc-value"><span className="ico"><Icon name={v.icon} /></span><h3>{v.title}</h3><p>{v.text}</p></div>)}
        </div>
      </div>
    </section>
  );
}

const Tick = ({ children }: { children: ReactNode }) => <li><Icon name="check" size={16} /><span>{children}</span></li>;
function Solutions() {
  return (
    <section className="rc-sec rc-sec-alt" id="solutions">
      <div className="rc-wrap">
        <div className="rc-head"><p className="rc-kicker">Solutions</p><h2 className="rc-h2">Built for everyone in the hiring process.</h2></div>
        <div className="rc-solutions">
          <div className="rc-sol"><span className="rc-sol-tag">Employers</span><h3>Run your own hiring</h3><ul>
            <Tick>Create, publish, pause and close vacancies with shareable job pages</Tick>
            <Tick>An applicant tracking pipeline from new application to hire</Tick>
            <Tick>Consent-based talent discovery with explainable matching</Tick>
            <Tick>Team roles for recruiters, hiring managers and interviewers</Tick>
          </ul><AppLink href={RR.employers} className="link-rc">For employers <Icon name="arrow" size={16} /></AppLink></div>
          <div className="rc-sol"><span className="rc-sol-tag">Candidates</span><h3>Own your professional profile</h3><ul>
            <Tick>Apply with your existing ETEN skills record. No second account.</Tick>
            <Tick>Recruiter discovery is off until you turn it on</Tick>
            <Tick>Choose exactly what employers can see, and withdraw at any time</Tick>
            <Tick>See the skills each role needs and where Expervia Academy can help</Tick>
          </ul><AppLink href={RR.candidates} className="link-rc">For candidates <Icon name="arrow" size={16} /></AppLink></div>
          <div className="rc-sol"><span className="rc-sol-tag">Recruitment agencies and consultants</span><h3>Work across client engagements</h3><ul>
            <Tick>Assigned client engagements with milestones</Tick>
            <Tick>Sourcing from consenting talent and direct applications</Tick>
            <Tick>Time-limited shortlists shared securely with clients</Tick>
          </ul></div>
          <div className="rc-sol"><span className="rc-sol-tag">Organisations seeking recruitment services</span><h3>Let Expervia recruit for you</h3><ul>
            <Tick>Tell us the roles, number of hires, timeline and location</Tick>
            <Tick>A named consultant sources, screens and coordinates assessments</Tick>
            <Tick>You make the final hiring decision</Tick>
          </ul><AppLink href={RR.services} className="link-rc">Request recruitment services <Icon name="arrow" size={16} /></AppLink></div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['Create an employer account', 'Use your Expervia account and set up your organisation workspace.'],
  ['Publish a vacancy', 'Start from a skills framework role or write your own requirements.'],
  ['Discover and receive candidates', 'Applications arrive from your job page; invite consenting talent too.'],
  ['Evaluate applications', 'Review skills evidence and record structured screening notes.'],
  ['Assess and interview', 'Run assessments and interviews with scorecards and feedback.'],
  ['Make your hiring decision', 'Record the offer and outcome. People decide, never the software.'],
];
function HowItWorks() {
  return (
    <section className="rc-sec rc-sec-dark">
      <div className="rc-wrap">
        <div className="rc-head"><p className="rc-kicker">How it works</p><h2 className="rc-h2">From vacancy to hire in six clear steps.</h2></div>
        <ol className="rc-steps">{STEPS.map(([t, d]) => <li key={t} className="rc-step"><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </div>
    </section>
  );
}

function TalentIntelligence() {
  return (
    <section className="rc-sec" id="talent-intelligence">
      <div className="rc-wrap rc-ti">
        <div>
          <p className="rc-kicker">Powered by ETEN Talent Intelligence</p>
          <h2 className="rc-h2">Know what is verified, and what is not.</h2>
          <p className="rc-intro">Candidates who are ETEN members bring a structured skills record. Every skill carries a label that says where the level came from, so you can weigh evidence properly.</p>
          <div className="rc-ti-list">
            <div className="rc-ti-item"><ProvenanceBadge p="self_declared" /><p>The professional added it. Nobody has reviewed it.</p></div>
            <div className="rc-ti-item"><ProvenanceBadge p="self_assessed" /><p>A guided self-assessment against the rubric. Still the candidate’s own view.</p></div>
            <div className="rc-ti-item"><ProvenanceBadge p="formally_assessed" /><p>Scored in a structured ETEN assessment by an authorised assessor.</p></div>
            <div className="rc-ti-item"><ProvenanceBadge p="evidence_validated" /><p>A reviewer examined practical work, such as a project, and confirmed the level.</p></div>
          </div>
          <p className="rc-honest">Not every ETEN member is assessed or verified, and course completion alone is not proof of competence. Expervia Recruiter shows exactly what each record is based on.</p>
        </div>
        <div className="card">
          <div className="row-between"><h3>Sample match explanation</h3><SampleTag>Sample</SampleTag></div>
          <SampleMatch />
        </div>
      </div>
    </section>
  );
}
function SampleMatch() {
  const { s } = useRecruiter();
  const ev = useSkillEvidence();
  const v = s.vacancies.find((x) => x.id === 'v-cloud-eng');
  return v ? <MatchPanel vacancy={v} skills={ev('ETEN-002291')} /> : null;
}

function ServicesBand() {
  return (
    <section className="rc-sec rc-sec-dark" id="services">
      <div className="rc-wrap rc-services">
        <div>
          <p className="rc-kicker">Expervia Recruitment Services</p>
          <h2 className="rc-h2">Need us to run the search? Our consultants will.</h2>
          <p className="rc-intro">For priority or hard-to-fill roles, Expervia’s recruitment team sources, screens and shortlists candidates and coordinates assessments and interviews, using the same platform you can see.</p>
          <div className="rc-ctas"><AppLink href={RR.services} className="btn btn-mint btn-lg">Request Recruitment Services</AppLink></div>
        </div>
        <div className="rc-svc-steps">
          {[['Brief', 'Roles, number of hires, timeline, location and budget'], ['Source and screen', 'Consenting ETEN talent, direct applicants and referrals'], ['Assess', 'Structured assessments and practical tasks'], ['Shortlist', 'A time-limited shortlist shared securely with you'], ['Hire', 'Interview coordination, offer and placement tracking']].map(([t, d], i) => (
            <div key={t} className="rc-svc-step"><span className="rc-svc-n">{i + 1}</span><div><b>{t}</b><span>{d}</span></div></div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Opportunities() {
  const { s } = useRecruiter();
  const all = s.vacancies.filter((v) => isPublic(v, RC_TODAY)).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  const jobs = all.slice(0, 9); // newest first, three full rows of three
  return (
    <section className="rc-sec rc-sec-alt" id="opportunities">
      <div className="rc-wrap">
        <div className="rc-head-row">
          <div><p className="rc-kicker">Candidate opportunities</p><h2 className="rc-h2">Published vacancies</h2></div>
          <AppLink href={RR.jobs} className="btn btn-ghost">See all {all.length} opportunities <Icon name="arrow" size={16} /></AppLink>
        </div>
        <div className="rc-jobs rc-jobs-home">{jobs.map((v) => <JobCard key={v.id} v={v} />)}</div>
        <p className="sample-note" style={{ marginTop: 14 }}><Icon name="info" size={13} /> Sample listings for this preview. In production this list shows only vacancies that employers have published.</p>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="rc-sec">
      <div className="rc-wrap rc-cta">
        <div className="rc-cta-card rc-cta-org">
          <p className="rc-kicker">For organisations</p>
          <h3>Hire with greater confidence.</h3>
          <p>Post your first vacancy, search consenting talent or let our consultants run the process.</p>
          <div className="rc-entry-act">
            <AppLink href={RR.employerPostJob} className="btn btn-mint">Post a Job</AppLink>
            <AppLink href={RR.employerTalent} className="btn btn-outline-light">Find Talent</AppLink>
            <AppLink href={RR.services} className="btn btn-outline-light">Request Recruitment Services</AppLink>
          </div>
        </div>
        <div className="rc-cta-card rc-cta-cand">
          <p className="rc-kicker">For candidates</p>
          <h3>Your skills, your choice.</h3>
          <p>Use your ETEN account to build a professional profile, apply for roles and control who can find you.</p>
          <div className="rc-entry-act">
            <AppLink href={RR.signIn} className="btn btn-rc">Create a Professional Profile</AppLink>
            <AppLink href={RR.jobs} className="btn btn-ghost">Explore Opportunities</AppLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Jobs ─────────────────────────────────────────────────────────── */
export function JobCard({ v, footer }: { v: Vacancy; footer?: ReactNode }) {
  return (
    <article className="rc-job">
      <div className="row-between"><OrgBadge organisationId={v.organisationId} /><SampleTag /></div>
      <h3><AppLink href={RR.job(v.id)}>{v.title}</AppLink></h3>
      <p className="muted small">{v.summary}</p>
      <VacancyMeta v={v} />
      <div className="chips">{v.competencies.filter((c) => c.required).slice(0, 4).map((c) => <span key={c.skillId} className="chip chip-skill">{skillName(c.skillId)}</span>)}</div>
      <div className="rc-job-foot">
        <span className="muted small">{v.closesAt ? `Closes ${new Date(v.closesAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Open'}</span>
        {footer ?? <AppLink href={RR.job(v.id)} className="link-rc">View and apply <Icon name="arrow" size={15} /></AppLink>}
      </div>
    </article>
  );
}

export function JobsView() {
  const { s } = useRecruiter();
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState('');
  const [arr, setArr] = useState('');
  const jobs = useMemo(() => s.vacancies.filter((v) => isPublic(v, RC_TODAY)).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .filter((v) => !q || `${v.title} ${v.summary} ${v.location}`.toLowerCase().includes(q.toLowerCase()))
    .filter((v) => !domain || v.domainId === domain).filter((v) => !arr || v.arrangement === arr), [s.vacancies, q, domain, arr]);
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">Find jobs</p><h1>Explore opportunities</h1><p>Published technology vacancies from employers on Expervia Recruiter. Apply with your existing Expervia or ETEN account.</p></div></div>
      <div className="rc-pagebody"><div className="rc-wrap stack">
        <div className="filters">
          <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search job title, skill or city" aria-label="Search jobs" /></label>
          <select className="sel" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Field"><option value="">All fields</option>{DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select className="sel" value={arr} onChange={(e) => setArr(e.target.value)} aria-label="Work arrangement"><option value="">Any arrangement</option><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></select>
        </div>
        <p className="muted small">{jobs.length} published {jobs.length === 1 ? 'vacancy' : 'vacancies'} · sample listings for this preview</p>
        {jobs.length ? <div className="rc-jobs">{jobs.map((v) => <JobCard key={v.id} v={v} />)}</div> : <div className="card"><p className="muted">No published vacancies match these filters.</p></div>}
      </div></div>
    </>
  );
}

export function JobDetailView({ id }: { id: string }) {
  const { s, apply, signIn } = useRecruiter();
  const { go } = useNav();
  const ev = useSkillEvidence();
  const v = s.vacancies.find((x) => x.id === id);
  if (!v || !isPublic(v, RC_TODAY)) {
    return <div className="rc-pagebody"><div className="rc-wrap"><div className="card"><h2>This vacancy is not available</h2><p className="muted">It may be closed, paused or not yet published.</p><AppLink href={RR.jobs} className="link-rc">See published vacancies</AppLink></div></div></div>;
  }
  const mine = s.applications.find((a) => a.vacancyId === v.id && a.candidateId === 'ETEN-004817' && a.stage !== 'withdrawn');
  const isCand = s.workspace === 'candidate';
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap">
        <AppLink href={RR.jobs} className="link-rc" ><span style={{ color: 'var(--rc-mint)' }}>← All opportunities</span></AppLink>
        <h1 style={{ marginTop: 12 }}>{v.title}</h1>
        <p>{v.summary}</p>
      </div></div>
      <div className="rc-pagebody"><div className="rc-wrap grid g-3-2">
        <div className="stack">
          <section className="card">
            <div className="row-between"><OrgBadge organisationId={v.organisationId} sub={v.managed ? 'Recruitment managed by Expervia' : undefined} /><SampleTag /></div>
            <VacancyMeta v={v} />
            <h3>What you will do</h3>
            <ul className="bullets">{v.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
            <h3>Experience</h3><p>{v.experience}</p>
          </section>
          <section className="card">
            <h3>Skills this role needs</h3>
            <p className="muted small">Levels use the four-level ETEN scale: Beginner, Intermediate, Advanced, Expert.</p>
            <ul className="rc-req">{v.competencies.map((c) => <li key={c.skillId}><span><b>{skillName(c.skillId)}</b> <span className="muted small">{c.required ? 'Required' : 'Preferred'}</span></span><LevelMeter level={c.targetLevel} provenance="formally_assessed" /></li>)}</ul>
          </section>
        </div>
        <aside className="stack">
          <section className="card">
            <h3>Apply</h3>
            {mine ? <p className="notice notice-ok"><Icon name="check" size={18} />You applied on {mine.submittedAt}. Track it in your dashboard.</p>
              : isCand ? (
                <>
                  <p className="small">You are applying as <b>Adaeze Okafor</b> with your existing Expervia account. The employer will see your profile and skills record, including where each level came from.</p>
                  <button className="btn btn-primary" onClick={() => apply(v.id)}><Icon name="send" size={16} /> Apply with my profile</button>
                </>
              ) : (
                <>
                  <p className="small">Sign in with your Expervia account to apply. ETEN members use the account they already have.</p>
                  <button className="btn btn-primary" onClick={() => signIn('candidate')}>Sign in to apply</button>
                </>
              )}
            {mine && <AppLink href={RR.candidateApps} className="link-rc">Go to my applications <Icon name="arrow" size={15} /></AppLink>}
          </section>
          {isCand && (
            <section className="card">
              <h3>How your record compares</h3>
              <MatchPanel vacancy={v} skills={ev('ETEN-004817')} />
              <button className="btn btn-ghost btn-sm" onClick={() => go(RR.candidateProfile)}>See my profile</button>
            </section>
          )}
        </aside>
      </div></div>
    </>
  );
}

/* ── Audience pages ───────────────────────────────────────────────── */
export function EmployersView() {
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">For employers</p><h1>Hire technology talent with evidence, not guesswork.</h1>
        <p>Run your recruitment on Expervia Recruiter, discover professionals who chose to be found, and bring in our consultants when you need them.</p>
        <div className="rc-ctas"><AppLink href={RR.employerRegister} className="btn btn-mint btn-lg">Register your organisation</AppLink><AppLink href={RR.employerPostJob} className="btn btn-outline-light btn-lg">Post a Job</AppLink><AppLink href={RR.employerTalent} className="btn btn-outline-light btn-lg">Find Talent</AppLink></div>
      </div></div>
      <Values />
      <HowItWorks />
      <section className="rc-sec rc-sec-alt"><div className="rc-wrap">
        <div className="rc-head"><p className="rc-kicker">Plans</p><h2 className="rc-h2">Plans for teams of every size</h2><p className="rc-intro">These are test prices for the pilot, not a final price list. Plans and limits are configurable.</p></div>
        <div className="rc-plans">{PLANS.map((p) => (
          <div key={p.id} className={`rc-plan ${p.id === 'professional' ? 'feat' : ''}`}>
            <div className="row-between"><h3>{p.name}</h3>{p.id === 'professional' && <span className="pill pill-teal">Most teams</span>}</div>
            <div className="rc-plan-price">{p.monthlyPriceNgn ? `₦${p.monthlyPriceNgn.toLocaleString('en-GB')}` : 'Quoted'} <small>{p.priceNote}</small></div>
            <ul className="bullets small"><li>{p.activeVacancies ?? 'Custom'} active vacancies</li><li>{p.seats ?? 'Custom'} team seats</li><li>Talent discovery: {p.discovery === 'none' ? 'not included' : p.discovery}</li></ul>
          </div>))}
        </div>
        <p className="sample-note" style={{ marginTop: 14 }}><Icon name="info" size={13} /> Illustrative pricing hypothesis from the Recruiter PRD. Payments are not switched on.</p>
      </div></section>
      <FinalCta />
    </>
  );
}

export function CandidatesView() {
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">For candidates</p><h1>Your skills record, working for your career.</h1>
        <p>Apply for roles with the skills record you already keep in ETEN. Employers see where each level came from, and you decide whether they can find you at all.</p>
        <div className="rc-ctas"><AppLink href={RR.jobs} className="btn btn-mint btn-lg">Explore Opportunities</AppLink><AppLink href={RR.signIn} className="btn btn-outline-light btn-lg">Create a Professional Profile</AppLink></div>
      </div></div>
      <section className="rc-sec"><div className="rc-wrap rc-values">
        <div className="rc-value"><span className="ico"><Icon name="user" /></span><h3>One account</h3><p>ETEN members sign in with the account they already have. Your skills, assessments and portfolio come with you.</p></div>
        <div className="rc-value"><span className="ico"><Icon name="lock" /></span><h3>Discovery is off by default</h3><p>Being an ETEN member does not make you searchable. You turn recruiter discovery on, pause it or withdraw it.</p></div>
        <div className="rc-value"><span className="ico"><Icon name="eye" /></span><h3>You choose what is shared</h3><p>Pick a limited card or a fuller profile. Pod discussions and mentorship notes are never shared.</p></div>
        <div className="rc-value"><span className="ico"><Icon name="badge" /></span><h3>Honest skill labels</h3><p>Self-declared skills are shown as self-declared. Get assessed in ETEN to show verified levels.</p></div>
        <div className="rc-value"><span className="ico"><Icon name="book" /></span><h3>Close the gap</h3><p>See which skills a role needs and follow links to Expervia Academy programmes.</p></div>
        <div className="rc-value"><span className="ico"><Icon name="inbox" /></span><h3>Invitations you control</h3><p>Accept or decline employer invitations. Your full profile is shared only when you accept or apply.</p></div>
      </div></section>
      <Opportunities />
      <FinalCta />
    </>
  );
}

/* ── Recruitment services request ─────────────────────────────────── */
export function ServicesView() {
  const { submitServiceRequest } = useRecruiter();
  const [f, setF] = useState({ organisationName: '', contactName: '', roles: '', hires: 1, timeline: 'Within 2 months', location: '', scope: 'full' as ServiceRequest['scope'] });
  const [sent, setSent] = useState(false);
  const valid = f.organisationName.trim() && f.contactName.trim() && f.roles.trim() && f.location.trim() && f.hires > 0;
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">Expervia Recruitment Services</p><h1>Request recruitment services</h1><p>Tell us what you need. A recruitment consultant will confirm scope, fees and terms with you before any work starts.</p></div></div>
      <div className="rc-pagebody"><div className="rc-wrap grid g-3-2">
        <section className="card">
          {sent ? (
            <div className="stack"><p className="notice notice-ok"><Icon name="check" size={18} />Thank you. Your request has been received and a consultant will contact you within two working days.</p>
              <button className="btn btn-ghost" onClick={() => { setSent(false); setF({ ...f, roles: '' }); }}>Send another request</button></div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!valid) return; submitServiceRequest(f); setSent(true); }}>
              <div className="form-grid">
                <Field label="Organisation"><input className="inp" required value={f.organisationName} onChange={(e) => setF({ ...f, organisationName: e.target.value })} /></Field>
                <Field label="Your name"><input className="inp" required value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></Field>
              </div>
              <Field label="Roles to fill" hint="For example: two SOC analysts and a security engineer"><input className="inp" required value={f.roles} onChange={(e) => setF({ ...f, roles: e.target.value })} /></Field>
              <div className="form-grid">
                <Field label="Number of hires"><input className="inp" type="number" min={1} max={200} required value={f.hires} onChange={(e) => setF({ ...f, hires: Number(e.target.value) })} /></Field>
                <Field label="Location"><input className="inp" required value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="City, or remote" /></Field>
                <Field label="Timeline"><select className="inp" value={f.timeline} onChange={(e) => setF({ ...f, timeline: e.target.value })}><option>Within 1 month</option><option>Within 2 months</option><option>Within 3 months</option><option>Q1 2027</option><option>Flexible</option></select></Field>
                <Field label="What you need"><select className="inp" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as ServiceRequest['scope'] })}><option value="full">Full recruitment, brief to placement</option><option value="sourcing_only">Sourcing only</option><option value="screening_and_assessment">Screening and assessment</option></select></Field>
              </div>
              <p className="muted small">We use these details only to respond to your request. In this preview nothing is emailed.</p>
              <div><button className="btn btn-primary" disabled={!valid}><Icon name="send" size={16} /> Send request</button></div>
            </form>
          )}
        </section>
        <aside className="card">
          <h3>What happens next</h3>
          <ol className="bullets"><li>A consultant calls to understand the roles.</li><li>We send a proposal with scope, fees and terms.</li><li>Once agreed, we source, screen and assess.</li><li>You receive a secure, time-limited shortlist.</li><li>You interview and make the hiring decision.</li></ol>
          <p className="muted small">Fees are quoted per engagement: project fee, retainer or placement fee.</p>
        </aside>
      </div></div>
    </>
  );
}

/* ── Sign in (shared identity) ────────────────────────────────────── */
export function SignInView() {
  const { signIn } = useRecruiter();
  const { go } = useNav();
  const enter = (w: Workspace, orgId?: string) => { signIn(w, orgId); go(w === 'employer' ? RR.employer : w === 'candidate' ? RR.candidate : RR.consultant); };
  return (
    <>
      <div className="rc-pagehead"><div className="rc-wrap"><p className="rc-kicker">Sign in</p><h1>One Expervia account for ETEN and Recruiter</h1><p>If you are an ETEN member, sign in with the account you already have. Employers and consultants use the same sign-in, with their own workspace.</p></div></div>
      <div className="rc-pagebody"><div className="rc-wrap stack-lg">
        <section className="card rc-sso">
          <h2>Continue with your Expervia account</h2>
          <p className="muted small">In production this button hands you to ETEN’s existing sign-in and brings you back here. No separate Recruiter password is created.</p>
          <button className="btn btn-primary" onClick={() => enter('candidate')}><Icon name="lock" size={16} /> Continue with Expervia account</button>
          <p className="muted small">New employer? <AppLink href={RR.employerRegister} className="link-rc">Register your organisation</AppLink>. Your organisation account is created in the same identity system, without ETEN community access unless you join.</p>
        </section>
        <div>
          <h2 style={{ marginBottom: 12 }}>Preview: choose a demo persona</h2>
          <div className="rc-signin-grid">
            <button className="rc-persona" onClick={() => enter('employer', 'org-lumen')}><span className="rc-entry-ico"><Icon name="building" /></span><b>Employer</b><span className="muted small">Chioma Eze, employer administrator at Lumen Ledger (sample fintech)</span></button>
            <button className="rc-persona" onClick={() => enter('candidate')}><span className="rc-entry-ico"><Icon name="user" /></span><b>Candidate</b><span className="muted small">Adaeze Okafor, ETEN member. Same person and skills record as the ETEN Talent Intelligence preview.</span></button>
            <button className="rc-persona" onClick={() => enter('consultant')}><span className="rc-entry-ico"><Icon name="handshake" /></span><b>Recruitment consultant</b><span className="muted small">Tobi Adebayo, Expervia Recruitment Services</span></button>
          </div>
        </div>
      </div></div>
    </>
  );
}
