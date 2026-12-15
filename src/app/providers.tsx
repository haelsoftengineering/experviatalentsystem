'use client';
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, type ReactNode } from 'react';
import { NavProvider, type NavImpl } from '@/lib/nav';
import { StoreProvider } from '@/state/store';
import { AppShell } from '@/components/AppShell';

/**
 * Wires the shared feature components to Next.js routing.
 * When integrating into ETEN, replace AppShell with ETEN's own layout/navigation
 * and replace StoreProvider with data fetched from the services in src/services.
 */
export function Providers({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '/career';
  const router = useRouter();
  const nav = useMemo<NavImpl>(() => ({
    path,
    go: (p) => router.push(p),
    Link: ({ href, className, children, ...rest }) => <NextLink href={href} className={className} {...rest}>{children}</NextLink>,
  }), [path, router]);
  return (
    <NavProvider value={nav}>
      <StoreProvider>
        <AppShell>{children}</AppShell>
      </StoreProvider>
    </NavProvider>
  );
}
