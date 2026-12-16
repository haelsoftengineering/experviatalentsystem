'use client';
/**
 * Expervia Recruiter route table and cross-product links.
 *
 * Recruiter uses the same AppLink/useNav abstraction as ETEN (src/lib/nav.tsx) but has its own
 * route table. When recruiter.experviatechnologies.com goes live, a host rewrite maps "/x" to
 * "/recruiter/x" (see docs/recruiter/EXPERVIA_RECRUITER_INTEGRATION_DESIGN.md §4).
 */
import { createContext, useContext, type ReactNode } from 'react';

const B = '/recruiter';
export const RR = {
  home: B,
  employers: `${B}/employers`,
  candidates: `${B}/candidates`,
  jobs: `${B}/jobs`,
  job: (id: string) => `${B}/jobs/${id}`,
  services: `${B}/services`,
  signIn: `${B}/sign-in`,
  employer: `${B}/employer`,
  employerVacancies: `${B}/employer/vacancies`,
  employerPostJob: `${B}/employer/vacancies/new`,
  employerPipeline: `${B}/employer/pipeline`,
  employerTalent: `${B}/employer/talent`,
  employerTeam: `${B}/employer/team`,
  employerInvitations: `${B}/employer/invitations`,
  employerInterviews: `${B}/employer/interviews`,
  employerDecisions: `${B}/employer/decisions`,
  employerOutcomes: `${B}/employer/outcomes`,
  employerRegister: `${B}/employers/register`,
  candidate: `${B}/candidate`,
  candidateProfile: `${B}/candidate/profile`,
  candidateJobs: `${B}/candidate/opportunities`,
  candidateApps: `${B}/candidate/applications`,
  candidatePrivacy: `${B}/candidate/privacy`,
  consultant: `${B}/consultant`,
  consultantEngagements: `${B}/consultant/engagements`,
  consultantRequests: `${B}/consultant/requests`,
};

/**
 * Links into the ETEN Talent Intelligence product. Next app: real paths. Static preview: /app/#…
 * `recruiterSite` is where Recruiter's static pages (Blog, Press) live: '/recruiter/', or '/' on its own subdomain.
 */
export interface EcosystemLinks { eten: (path: string) => string; etenHome: string; recruiterSite?: string }
const Ctx = createContext<EcosystemLinks>({ eten: (p) => p, etenHome: '/' });
export const EcosystemProvider = ({ value, children }: { value: EcosystemLinks; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export const useEcosystem = () => useContext(Ctx);
