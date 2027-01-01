import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { ROLE_LABELS } from '@/lib/roles';
import Avatar from '@/components/ui/Avatar';
import ZoomImage from '@/components/ui/ZoomImage';
import TapSound from '@/components/ui/TapSound';
import BuildCard from '@/components/build/BuildCard';
import LoadoutCard from '@/components/loadout/LoadoutCard';
import type { Build, Loadout, Profile } from '@/lib/types';

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getSession();

  // chi può leggere il profilo lo decide la RLS
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', id).single<Profile>();
  if (!profile) notFound();

  const [{ data: builds }, { data: loadouts }] = await Promise.all([
    supabase
      .from('builds')
      .select('*, category:categories(*), author:profiles!builds_author_id_fkey(*)')
      .eq('author_id', profile.id)
      .eq('status', 'pubblicata')
      .order('updated_at', { ascending: false }),
    supabase
      .from('loadouts')
      .select(
        `*, author:profiles!loadouts_author_id_fkey(*),
         warframe_build:builds!loadouts_warframe_build_id_fkey(title),
         companion_build:builds!loadouts_companion_build_id_fkey(title)`
      )
      .eq('author_id', profile.id)
      .eq('status', 'pubblicata')
      .order('updated_at', { ascending: false }),
  ]);

  const buildList = (builds ?? []) as Build[];
  const loadoutList = (loadouts ?? []) as unknown as Loadout[];

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <div className="card p-5 mb-6 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
        {profile.avatar_url ? (
          <div className="shrink-0">
            <ZoomImage
              src={profile.avatar_url}
              alt={`Foto di ${profile.username}`}
              className="w-32 h-32 object-contain rounded-xl border border-base-600 bg-base-900"
            />
          </div>
        ) : (
          <Avatar profile={profile} className="w-32 h-32 text-5xl" />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-100 break-words">
            {profile.username === 'Nickname.Prime' ? (
              <TapSound src="/audio/easter-egg.mp3">{profile.username}</TapSound>
            ) : (
              profile.username
            )}
          </h1>
          <p className="mt-1">
            <span className="badge badge-gold">{ROLE_LABELS[profile.role]}</span>
          </p>
          <p className="text-sm text-slate-400 mt-2">
            Nel clan dal{' '}
            {new Date(profile.created_at).toLocaleDateString('it-IT', {
              timeZone: 'Europe/Rome',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
          <p className="text-sm text-slate-500">
            Build pubblicate: {buildList.length} · Loadout: {loadoutList.length}
          </p>
        </div>
      </div>

      {buildList.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-3">Build</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {buildList.map((b) => (
              <BuildCard key={b.id} build={b} />
            ))}
          </div>
        </section>
      )}

      {loadoutList.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-3">Loadout</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {loadoutList.map((l) => (
              <LoadoutCard key={l.id} loadout={l} />
            ))}
          </div>
        </section>
      )}

      {buildList.length === 0 && loadoutList.length === 0 && (
        <p className="text-sm text-slate-500">Non ha ancora pubblicato build o loadout.</p>
      )}
    </div>
  );
}
