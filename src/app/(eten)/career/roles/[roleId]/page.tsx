import { notFound } from 'next/navigation';
import { RoleView } from '@/features/career/RoleView';
import { ROLES, roleById } from '@/data/taxonomy';

export function generateStaticParams() {
  return ROLES.map((r) => ({ roleId: r.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return { title: `${roleById(roleId)?.title ?? 'Role'} · Career Paths · ETEN` };
}

export default async function Page({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  if (!roleById(roleId)) notFound();
  return <RoleView roleId={roleId} />;
}
