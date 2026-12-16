'use client';
/** Path → view for the Recruiter static preview. Mirrors src/app/recruiter/ (one Next page per route). */
import type { ReactNode } from 'react';
import { RecruiterHomeView, EmployersView, CandidatesView, JobsView, JobDetailView, ServicesView, SignInView } from './PublicViews';
import { EmployerOverviewView, EmployerVacanciesView, PostJobView, PipelineView, TalentView, TeamView } from './EmployerViews';
import { CandidateOverviewView, CandidateProfileView, CandidateJobsView, CandidateApplicationsView, CandidatePrivacyView } from './CandidateViews';
import { RegisterOrganisationView, InvitationsView, InterviewsView, DecisionsView, OutcomesView } from './EmployerJourneyViews';
import { ConsultantOverviewView, EngagementsView, ServiceRequestsView } from './ConsultantViews';

export function recruiterRoute(path: string): ReactNode {
  const p = path.replace(/^\/recruiter/, '').replace(/\/$/, '') || '/';
  const seg = p.split('/').filter(Boolean);
  if (seg[0] === 'jobs' && seg[1]) return <JobDetailView key={seg[1]} id={seg[1]} />;
  switch (p) {
    case '/employers': return <EmployersView />;
    case '/employers/register': return <RegisterOrganisationView />;
    case '/employer/invitations': return <InvitationsView />;
    case '/employer/interviews': return <InterviewsView />;
    case '/employer/decisions': return <DecisionsView />;
    case '/employer/outcomes': return <OutcomesView />;
    case '/candidates': return <CandidatesView />;
    case '/jobs': return <JobsView />;
    case '/services': return <ServicesView />;
    case '/sign-in': return <SignInView />;
    case '/employer': return <EmployerOverviewView />;
    case '/employer/vacancies': return <EmployerVacanciesView />;
    case '/employer/vacancies/new': return <PostJobView />;
    case '/employer/pipeline': return <PipelineView />;
    case '/employer/talent': return <TalentView />;
    case '/employer/team': return <TeamView />;
    case '/candidate': return <CandidateOverviewView />;
    case '/candidate/profile': return <CandidateProfileView />;
    case '/candidate/opportunities': return <CandidateJobsView />;
    case '/candidate/applications': return <CandidateApplicationsView />;
    case '/candidate/privacy': return <CandidatePrivacyView />;
    case '/consultant': return <ConsultantOverviewView />;
    case '/consultant/engagements': return <EngagementsView />;
    case '/consultant/requests': return <ServiceRequestsView />;
    default: return <RecruiterHomeView />;
  }
}
