import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AvatarForm from '@/components/account/AvatarForm';
import DeleteAccountForm from '@/components/account/DeleteAccountForm';
import type { Profile } from '@/lib/types';

export const metadata = { title: 'Account — Archivio del Clan' };
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// Fuori dal gruppo (app): deve aprirsi anche a chi è in attesa o rifiutato.
export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<Profile>();

  return (
    <main className="max-w-xl mx-auto px-4 md:px-8 py-8 space-y-6 text-sm text-slate-300 leading-relaxed">
      <h1 className="text-2xl font-semibold text-slate-100">Account</h1>

      <section className="card p-4 space-y-4 break-words">
        <div className="space-y-1">
          <p className="text-slate-100">{profile?.username ?? '—'}</p>
          <p className="text-slate-400">{user.email}</p>
          {profile && <p className="text-slate-500 capitalize">{profile.role}</p>}
        </div>
        {/* le foto le carica solo chi è approvato (migrazione 0026) */}
        {profile?.status === 'approvato' && <AvatarForm profile={profile} />}
      </section>

      <section className="card p-4 space-y-3">
        <h2 className="text-lg font-medium text-slate-100">Elimina account</h2>
        <p>L&apos;eliminazione è immediata, definitiva e vale sia per il sito sia per l&apos;app.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            Vengono eliminati: account, email, nome utente, foto profilo, commenti, preferiti, segnalazioni e{' '}
            <strong className="text-slate-100">tutte le tue bozze</strong>.
          </li>
          <li>
            Restano nell&apos;archivio: build e loadout che hai pubblicato, con autore «utente rimosso».
          </li>
        </ul>
        <DeleteAccountForm email={user.email} />
      </section>

      <p>
        <Link href="/" className="text-accent-400 hover:text-accent-300">
          Torna al sito
        </Link>
      </p>
    </main>
  );
}
