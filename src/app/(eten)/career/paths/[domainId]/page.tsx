import { notFound } from 'next/navigation';
import { PathwayView } from '@/features/career/PathwayView';
import { DOMAINS, domainById } from '@/data/taxonomy';

export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domainId: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ domainId: string }> }) {
  const { domainId } = await params;
  return { title: `${domainById(domainId)?.name ?? 'Pathway'} · Career Paths · ETEN` };
}

export default async function Page({ params }: { params: Promise<{ domainId: string }> }) {
  const { domainId } = await params;
  if (!domainById(domainId)) notFound();
  return <PathwayView domainId={domainId} />;
}
