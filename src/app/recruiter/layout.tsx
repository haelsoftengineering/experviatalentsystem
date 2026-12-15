import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './recruiter.css';
import { RecruiterProviders } from './providers';

export const metadata: Metadata = {
  title: { default: 'Expervia Recruiter · Find the Right Talent. Build Better Teams.', template: '%s · Expervia Recruiter' },
  description: 'Expervia Recruiter is an intelligent recruitment platform that connects organisations with qualified professionals through talent discovery, skills intelligence and smarter recruitment workflows.',
};

/** Expervia Recruiter: its own layout, brand and navigation. Shares identity and data with ETEN. */
export default function RecruiterLayout({ children }: { children: ReactNode }) {
  return <RecruiterProviders>{children}</RecruiterProviders>;
}
