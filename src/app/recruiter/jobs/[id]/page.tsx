import { JobDetailView } from '@/features/recruiter/PublicViews';

export const metadata = { title: 'Vacancy' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobDetailView id={id} />;
}
