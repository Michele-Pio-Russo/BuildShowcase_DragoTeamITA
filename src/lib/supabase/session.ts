import { createClient } from '@/lib/supabase/server';
import type { UserRole } from '@/lib/types';

/** Client del server, utente connesso e suo ruolo (null se manca l'utente o il profilo). */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, role: null };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: UserRole }>();
  return { supabase, user, role: profile?.role ?? null };
}
