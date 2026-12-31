import { canEdit } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import BuildForm from '@/components/build/BuildForm';
import AccessDenied from '@/components/ui/AccessDenied';

export default async function NuovaBuildPage({
  searchParams,
}: {
  searchParams: Promise<{ r?: string }>;
}) {
  const { role } = await getSession();
  if (!canEdit(role)) return <AccessDenied />;

  return <BuildForm key={(await searchParams).r ?? 'default'} />;
}
