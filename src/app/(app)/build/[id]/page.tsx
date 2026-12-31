import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canDelete, canEdit } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';
import type {
  Build,
  BuildExaltedLink,
  BuildMod,
  BuildModImage,
  BuildHistoryEntry,
  Loadout,
  Tag,
} from '@/lib/types';
import { CATEGORY_LABELS } from '@/lib/types';
import FavoriteButton from '@/components/build/FavoriteButton';
import DuplicateButton from '@/components/build/DuplicateButton';
import DeleteButton from '@/components/ui/DeleteButton';
import CommentSection from '@/components/comments/CommentSection';
import MarkdownText from '@/components/ui/MarkdownText';
import Prop from '@/components/ui/Prop';
import ZoomImage from '@/components/ui/ZoomImage';
import Arcanes from '@/components/build/Arcanes';
import FocusSchools from '@/components/build/FocusSchools';
import ArchonShards from '@/components/build/ArchonShards';
import RailjackSection from '@/components/build/RailjackSection';
import LinkedBuild from '@/components/loadout/LinkedBuild';
import { getCategoryFieldFlags } from '@/lib/buildFields';
import { authorName } from '@/lib/author';

// Le date sono rese dal server (su Vercel in UTC): si mostrano sempre in ora italiana.
const ROMA = { timeZone: 'Europe/Rome' };

export default async function BuildDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, role } = await getSession();

  const { data: build } = await supabase
    .from('builds')
    .select('*, category:categories(*), author:profiles!builds_author_id_fkey(*)')
    .eq('id', id)
    .single<Build>();

  if (!build) notFound();

  const showEdit = canEdit(role);
  const showDelete = canDelete(role, build.author_id, user?.id);

  const [
    { data: mods },
    { data: modImages },
    { data: buildTags },
    { data: history },
    { data: favorite },
    { data: mainLoadouts },
    { data: weaponLoadouts },
    { data: exaltedLinks },
  ] = await Promise.all([
      supabase.from('build_mods').select('*').eq('build_id', build.id).order('ordine'),
      supabase.from('build_mod_images').select('*').eq('build_id', build.id).order('ordine'),
      supabase.from('build_tags').select('tag:tags(*)').eq('build_id', build.id),
      supabase
        .from('build_history')
        .select('*, editor:profiles!build_history_editor_id_fkey(*)')
        .eq('build_id', build.id)
        .order('changed_at', { ascending: false })
        .limit(10),
      user
        ? supabase
            .from('favorites')
            .select('build_id')
            .eq('user_id', user.id)
            .eq('build_id', build.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      // loadout che usano questa build come Warframe o companion...
      supabase
        .from('loadouts')
        .select('id, title, status')
        .or(
          `warframe_build_id.eq.${build.id},companion_build_id.eq.${build.id},companion_weapon_build_id.eq.${build.id}`
        ),
      // ...oppure come arma o veicolo
      supabase
        .from('loadout_weapons')
        .select('loadout:loadouts(id, title, status)')
        .eq('build_id', build.id),
      getCategoryFieldFlags(build.category?.slug).showExaltedLinks
        ? supabase
            .from('build_exalted_links')
            .select('*, exalted:builds!build_exalted_links_exalted_build_id_fkey(*)')
            .eq('build_id', build.id)
            .order('ordine')
        : Promise.resolve({ data: null }),
    ]);

  // Un loadout può usare la stessa build più volte: compare una volta sola.
  type LoadoutRef = Pick<Loadout, 'id' | 'title' | 'status'>;
  const usedIn = Array.from(
    new Map(
      [
        ...((mainLoadouts ?? []) as LoadoutRef[]),
        ...((weaponLoadouts ?? []) as any[]).map((w) => w.loadout as LoadoutRef | null),
      ]
        .filter((l): l is LoadoutRef => !!l)
        .map((l) => [l.id, l])
    ).values()
  );

  // Un'arma tornata in bozza resta collegata, ma non si mostra finché non è di nuovo pubblicata.
  const exaltedBuilds = ((exaltedLinks ?? []) as BuildExaltedLink[])
    .map((l) => l.exalted)
    .filter((b): b is Build => b?.status === 'pubblicata');

  // conteggio visualizzazioni (fire and forget)
  supabase.rpc('increment_views', { p_build_id: build.id }).then();

  const tags = (buildTags?.map((t: any) => t.tag).filter(Boolean) ?? []) as Tag[];

  const statLabels: Record<string, string> = {
    critica: 'Critica',
    status: 'Status',
    danno: 'Danno',
    sopravvivenza: 'Sopravvivenza',
    energia: 'Energia',
    range: 'Range',
    durata: 'Durata',
    forza: 'Forza',
    efficienza: 'Efficienza',
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <div className="mb-4">
        <Link
          href={build.category?.slug ? `/categoria/${build.category.slug}` : '/build'}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          ← Torna a {CATEGORY_LABELS[build.category?.slug ?? ''] ?? 'tutte le build'}
        </Link>
      </div>

      {build.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <div className="mb-5">
          <ZoomImage
            src={build.image_url}
            alt={build.title}
            className="block mx-auto max-w-full max-h-96 w-auto h-auto rounded-xl border border-base-600"
          />
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
        <div>
          <span className="text-sm text-gold-400">
            {CATEGORY_LABELS[build.category?.slug ?? ''] ?? build.category?.label}
          </span>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-100 mt-1">{build.title}</h1>
          <p className="text-slate-400 text-sm mt-1">{build.item_name}</p>
        </div>
        <div className="flex items-center gap-2">
          <FavoriteButton
            targetType="build"
            targetId={build.id}
            initialFavorite={!!favorite}
            savesCount={build.saves_count}
          />
          {showEdit && (
            <>
              <Link href={`/build/${build.id}/edit`} className="btn-secondary">
                Modifica
              </Link>
              <DuplicateButton build={build} mods={(mods as BuildMod[]) ?? []} />
            </>
          )}
          {showDelete && <DeleteButton table="builds" id={build.id} title={build.title} returnTo="/build" />}
        </div>
      </div>

      {/* Proprietà */}
      <div className="card p-4 my-5 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <Prop label="Autore" value={authorName(build.author_id, build.author)} />
        <Prop label="Stato" value={build.status === 'pubblicata' ? 'Pubblicata' : 'Bozza'} />
        <Prop label="Creata" value={new Date(build.created_at).toLocaleDateString('it-IT', ROMA)} />
        <Prop label="Aggiornata" value={new Date(build.updated_at).toLocaleDateString('it-IT', ROMA)} />
        {build.forma && <Prop label="Forma" value={build.forma} />}
        {build.stile && <Prop label="Stile" value={build.stile} />}
        {build.reattore && <Prop label="Reattore/Catalizzatore" value="Sì" />}
        {build.aura && <Prop label="Aura" value={build.aura} />}
        {build.exilus && <Prop label="Exilus" value={build.exilus} />}
        {build.arcane && <Arcanes value={build.arcane} />}
        {build.focus_school && <FocusSchools value={build.focus_school} />}
        {build.archon_shards && <ArchonShards value={build.archon_shards} />}
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {tags.map((t) => (
            <span key={t.id} className="badge badge-gold">
              {t.nome}
            </span>
          ))}
        </div>
      )}

      {build.description_md && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Descrizione</h2>
          <div className="prose prose-invert prose-sm max-w-none text-slate-300">
            <MarkdownText text={build.description_md} />
          </div>
        </section>
      )}

      {build.playstyle_md && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Stile di gioco e casi d&apos;uso</h2>
          <div className="prose prose-invert prose-sm max-w-none text-slate-300">
            <MarkdownText text={build.playstyle_md} />
          </div>
        </section>
      )}

      <RailjackSection data={build.railjack} />

      {modImages && modImages.length > 0 ? (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Configurazione mod</h2>
          <div className="space-y-4">
            {(modImages as BuildModImage[]).map((mi) => (
              <div key={mi.id} className="w-fit max-w-full mx-auto">
                {mi.caption && <p className="text-sm text-slate-400 mb-1.5">{mi.caption}</p>}
                <ZoomImage
                  src={mi.image_url}
                  alt={mi.caption ?? 'Configurazione mod'}
                  className="block max-w-full max-h-[32rem] w-auto h-auto rounded-xl border border-base-600"
                />
              </div>
            ))}
          </div>
        </section>
      ) : build.mods_image_url ? (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Configurazione mod</h2>
          <ZoomImage
            src={build.mods_image_url}
            alt="Configurazione mod"
            className="block mx-auto max-w-full max-h-[32rem] w-auto h-auto rounded-xl border border-base-600"
          />
        </section>
      ) : (
        mods && mods.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Mod</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500 bg-base-700/40">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Mod</th>
                  <th className="text-left px-4 py-2 font-medium">Slot</th>
                  <th className="text-left px-4 py-2 font-medium">Rank</th>
                  <th className="text-left px-4 py-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-700">
                {(mods as BuildMod[]).map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2 text-slate-100">{m.mod_name}</td>
                    <td className="px-4 py-2 text-slate-400">{m.slot ?? '—'}</td>
                    <td className="px-4 py-2 text-slate-400">{m.rank ?? '—'}</td>
                    <td className="px-4 py-2 text-slate-400">{m.note ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        )
      )}

      {build.stats && Object.keys(build.stats).length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Statistiche e priorità</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(build.stats).map(
              ([key, value]) =>
                value && (
                  <div key={key} className="card px-3 py-2">
                    <p className="text-xs text-slate-500">{statLabels[key] ?? key}</p>
                    <p className="text-sm text-slate-100">{value}</p>
                  </div>
                )
            )}
          </div>
        </section>
      )}

      {exaltedBuilds.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">{CATEGORY_LABELS.arma_exalted}</h2>
          <div className="space-y-2">
            {exaltedBuilds.map((b) => (
              <LinkedBuild key={b.id} build={b} name={b.item_name} />
            ))}
          </div>
        </section>
      )}

      {usedIn.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Usata nei loadout</h2>
          <div className="card divide-y divide-base-700">
            {usedIn.map((l) => (
              <Link
                key={l.id}
                href={`/loadout/${l.id}`}
                className="block px-4 py-2 text-sm text-slate-200 hover:text-accent-300"
              >
                {l.title}
                {l.status === 'bozza' && <span className="text-slate-500"> (bozza)</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {showEdit && history && history.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-medium text-slate-100 mb-2">Storico modifiche</h2>
          <div className="card divide-y divide-base-700">
            {(history as BuildHistoryEntry[]).map((h) => (
              <div key={h.id} className="px-4 py-2 text-sm flex justify-between">
                <span className="text-slate-300">{authorName(h.editor_id, h.editor)}</span>
                <span className="text-slate-500">
                  {new Date(h.changed_at).toLocaleString('it-IT', ROMA)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <CommentSection buildId={build.id} />
    </div>
  );
}
