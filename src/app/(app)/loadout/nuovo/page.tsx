import { canEdit } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import LoadoutForm from '@/components/loadout/LoadoutForm';
import AccessDenied from '@/components/ui/AccessDenied';

export default async function NuovoLoadoutPage() {
  const { role } = await getSession();
  if (!canEdit(role)) return <AccessDenied />;

  return <LoadoutForm />;
}
