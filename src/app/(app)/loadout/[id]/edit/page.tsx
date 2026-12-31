import { notFound } from 'next/navigation';
import { canEdit } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import LoadoutForm from '@/components/loadout/LoadoutForm';
import AccessDenied from '@/components/ui/AccessDenied';
import type { Loadout } from '@/lib/types';

export default async function ModificaLoadoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, role } = await getSession();
  if (!canEdit(role)) return <AccessDenied />;

  const { data: loadout } = await supabase
    .from('loadouts')
    .select(
      `*,
       warframe_build:builds!loadouts_warframe_build_id_fkey(*),
       companion_build:builds!loadouts_companion_build_id_fkey(*),
       companion_weapon_build:builds!loadouts_companion_weapon_build_id_fkey(*)`
    )
    .eq('id', id)
    .single<Loadout>();

  if (!loadout) notFound();

  return <LoadoutForm existingLoadout={loadout} />;
}
