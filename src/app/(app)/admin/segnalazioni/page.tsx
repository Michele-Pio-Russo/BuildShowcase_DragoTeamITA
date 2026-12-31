import { isAdmin } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import AdminReportsClient from '@/components/admin/AdminReportsClient';
import AccessDenied from '@/components/ui/AccessDenied';

// Niente redirect() qui (vedi admin/utenti). I permessi veri li applica la RLS:
// solo un admin può leggere, archiviare o eliminare le segnalazioni.
export default async function AdminSegnalazioniPage() {
  const { role } = await getSession();
  if (!isAdmin(role)) return <AccessDenied />;

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <h1 className="text-2xl font-semibold text-slate-100 mb-1">Segnalazioni</h1>
      <p className="text-slate-400 text-sm mb-6">I commenti segnalati dai membri del clan.</p>
      <AdminReportsClient />
    </div>
  );
}
