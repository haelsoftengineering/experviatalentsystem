'use client';
/**
 * Navigation abstraction.
 *
 * Feature components never import next/link or next/navigation directly; they use
 * <AppLink> and useNav(). The Next.js app provides a NextNavProvider (real App
 * Router routes). The single-file preview provides a hash-based provider so the
 * same components can be clicked through without a server.
 */
import { createContext, useContext, type ReactNode, type MouseEvent } from 'react';

export interface NavImpl {
  path: string;
  go: (path: string) => void;
  Link: (p: { href: string; className?: string; children: ReactNode; 'aria-current'?: 'page'; onClick?: (e: MouseEvent) => void }) => ReactNode;
}

const NavCtx = createContext<NavImpl | null>(null);
export const NavProvider = ({ value, children }: { value: NavImpl; children: ReactNode }) => <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;

export function useNav() {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavProvider');
  return n;
}

export function AppLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const { Link, path } = useNav();
  return <Link href={href} className={className} aria-current={path === href ? 'page' : undefined}>{children}</Link>;
}

/** Route table — the single place URLs are defined. Mirrors src/app/. */
export const R = {
  overview: '/career',
  paths: '/career/paths',
  pathway: (domainId: string) => `/career/paths/${domainId}`,
  role: (roleId: string) => `/career/roles/${roleId}`,
  skills: '/career/skills',
  plan: '/career/plan',
  portfolio: '/career/portfolio',
  learning: '/career/learning',
  mentorship: '/career/mentorship',
  pods: '/career/pods',
  admin: '/admin/talent',
  analytics: '/admin/analytics',
};
