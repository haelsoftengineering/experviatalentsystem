import type { ReactNode } from 'react';
import { Providers } from '../providers';

/** ETEN Career & Development area: keeps the ETEN shell and navigation. Route groups do not change URLs. */
export default function EtenLayout({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>;
}
