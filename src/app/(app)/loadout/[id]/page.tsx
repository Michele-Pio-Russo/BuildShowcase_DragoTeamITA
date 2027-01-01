import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canDelete, canEdit, isAdmin } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import type { Loadout, LoadoutWeapon, WeaponSlot } from '@/lib/types';
import { SLOT_LABELS, VEHICLE_SLOTS, WEAPON_SLOTS } from '@/lib/types';
import MarkdownText from '@/components/ui/MarkdownText';
import Prop from '@/components/ui/Prop';
import Arcanes from '@/components/build/Arcanes';
import FocusSchools from '@/components/build/FocusSchools';
import ArchonShards from '@/components/build/ArchonShards';
import ZoomImage from '@/components/ui/ZoomImage';
import FavoriteButton from '@/components/build/FavoriteButton';
import Avatar from '@/components/ui/Avatar';
import CommentSection from '@/components/comments/CommentSection';
import LinkedBuild from '@/components/loadout/LinkedBuild';
import DeleteButton from '@/components/ui/DeleteButton';
import { authorName } from '@/lib/author';

export default async function LoadoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, role } = await getSession();

  const { data: loadout } = await supabase
    .from('loadouts')
    .select(
      `*, author:profiles!loadouts_author_id_fkey(*),
       warframe_build:builds!loadouts_warframe_build_id_fkey(*, category:categories(*)),
       companion_build:builds!loadouts_companion_build_id_fkey(*, category:categories(*)),
       companion_weapon_build:builds!loadouts_companion_weapon_build_id_fkey(*, category:categories(*))`
    )
    .eq('id', id)
    .single<Loadout>();

  if (!loadout) notFound();

  const { data: favorite } = user
    ? await supabase
        .from('favorites')
        .select('user_id')
        .eq('user_id', user.id)
        .eq('loadout_id', loadout.id)
        .maybeSingle()
    : { data: null };

  const { data: weaponsData } = await supabase
    .from('loadout_weapons')
    .select('*, build:builds(*, category:categories(*))')
    .eq('loadout_id', loadout.id)
    .order('ordine');

  const weapons = (weaponsData as LoadoutWeapon[]) ?? [];
  const bySlot = (slot: WeaponSlot) => weapons.filter((w) => w.slot === slot);
  const renderSlot = (slot: WeaponSlot) =>
    bySlot(slot).length > 0 && (
      <section key={slot} className="mb-6">
        <h2 className="text-lg font-medium text-slate-100 mb-2">{SLOT_LABELS[slot]}</h2>
        <div className="space-y-2">
          {bySlot(slot).map((w) => (
            <LinkedBuild key={w.id} build={w.build} name={w.item_name} loadoutId={loadout.id} />
          ))}
        </div>
      </section>
    );

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <div className="mb-4">
        <Link href="/loadout" className="text-sm text-slate-400 hover:text-slate-200">
          ← Torna ai loadout
        </Link>
      </div>

      {loadout.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <div className="mb-5">
          <ZoomImage
            src={loadout.image_url}
            alt={loadout.title}
            className="block mx-auto max-w-full max-h-96 w-auto h-auto rounded-xl border border-base-600"
          />
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <span className="text-sm text-gold-400">Loadout completo</span>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-100 mt-1">{loadout.title}</h1>
          <p className="flex items-center gap-2 text-slate-400 text-sm mt-1">
            {loadout.author && <Avatar profile={loadout.author} className="w-6 h-6 text-xs" />}
            {authorName(loadout.author_id, loadout.author)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <FavoriteButton
            targetType="loadout"
            targetId={loadout.id}
            initialFavorite={!!favorite}
            savesCount={loadout.saves_count}
          />
          {canEdit(role) && (
            <Link href={`/loadout/${loadout.id}/edit`} className="btn-secondary">
              Modifica
            </Link>
          )}
          {canDelete(role, loadout.author_id, user?.id) && (
            <DeleteButton table="loadouts" id={loadout.id} title={loadout.title} returnTo="/loadout" />
          )}
        </div>
      </div>

      {/* Warframe */}
      <section className="mb-6">
        <h2 className="text-lg font-medium text-slate-100 mb-2">Warframe</h2>
        <LinkedBuild
          build={loadout.warframe_build}
          name={loadout.warframe_item_name ?? '—'}
          loadoutId={loadout.id}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 text-sm">
          {loadout.warframe_forma && <Prop label="Forma" value={loadout.warframe_forma} />}
          {loadout.warframe_polarity && <Prop label="Polarità" value={loadout.warframe_polarity} />}
          {loadout.warframe_aura && <Prop label="Aura" value={loadout.warframe_aura} />}
          {loadout.warframe_exilus && <Prop label="Exilus" value={loadout.warframe_exilus} />}
          {loadout.warframe_arcane && <Arcanes value={loadout.warframe_arcane} />}
          {loadout.warframe_focus_school && (
            <FocusSchools value={loadout.warframe_focus_school} />
          )}
          {loadout.warframe_archon_shards && (
            <ArchonShards value={loadout.warframe_archon_shards} />
          )}
        </div>
      </section>

      {/* Armi */}
      {WEAPON_SLOTS.map(renderSlot)}

      {/* Companion */}
      {(loadout.companion_build || loadout.companion_item_name) && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Companion</h2>
          <LinkedBuild
            build={loadout.companion_build}
            name={loadout.companion_item_name}
            loadoutId={loadout.id}
          />

          {(loadout.companion_weapon_build || loadout.companion_weapon_item_name) && (
            <div className="mt-2">
              <p className="text-xs text-slate-500 mb-1">Arma del companion</p>
              <LinkedBuild
                build={loadout.companion_weapon_build}
                name={loadout.companion_weapon_item_name}
                loadoutId={loadout.id}
              />
            </div>
          )}
        </section>
      )}

      {/* Veicoli */}
      {VEHICLE_SLOTS.map(renderSlot)}

      {loadout.notes_md && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Note e strategia</h2>
          <div className="prose prose-invert prose-sm max-w-none text-slate-300">
            <MarkdownText text={loadout.notes_md} />
          </div>
        </section>
      )}

      <CommentSection loadoutId={loadout.id} isAdmin={isAdmin(role)} />
    </div>
  );
}
