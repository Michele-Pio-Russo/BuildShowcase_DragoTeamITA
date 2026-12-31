import { notFound } from 'next/navigation';
import { canEdit } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import BuildForm from '@/components/build/BuildForm';
import AccessDenied from '@/components/ui/AccessDenied';
import type { Build } from '@/lib/types';

export default async function ModificaBuildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, role } = await getSession();
  if (!canEdit(role)) return <AccessDenied />;

  const { data: build } = await supabase
    .from('builds')
    .select('*')
    .eq('id', id)
    .single<Build>();

  if (!build) notFound();

  return <BuildForm existingBuild={build} />;
}
