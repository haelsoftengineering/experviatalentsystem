'use client';
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, type ReactNode } from 'react';
import { NavProvider, type NavImpl } from '@/lib/nav';
import { EcosystemProvider } from '@/lib/recruiterNav';
import { StoreProvider } from '@/state/store';
import { RecruiterStoreProvider } from '@/state/recruiterStore';
import { RecruiterShell } from '@/features/recruiter/RecruiterShell';

/**
 * Recruiter wiring for the Next.js app. Shares ETEN's navigation abstraction and the Talent
 * Intelligence store (shared identity and skills), but renders Recruiter's own shell.
 */
export function RecruiterProviders({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '/recruiter';
  const router = useRouter();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const nav = useMemo<NavImpl>(() => ({
    path,
    go: (p) => router.push(p),
    Link: ({ href, className, children, ...rest }) => <NextLink href={href} className={className} {...rest}>{children}</NextLink>,
  }), [path, router]);
  return (
    <NavProvider value={nav}>
      <EcosystemProvider value={{ eten: (p) => p, etenHome: '/career' }}>
        <StoreProvider>
          <RecruiterStoreProvider>
            <RecruiterShell>{children}</RecruiterShell>
          </RecruiterStoreProvider>
        </StoreProvider>
      </EcosystemProvider>
    </NavProvider>
  );
}
