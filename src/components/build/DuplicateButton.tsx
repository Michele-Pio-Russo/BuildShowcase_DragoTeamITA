'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getCategoryFieldFlags } from '@/lib/buildFields';
import type { Build, BuildMod } from '@/lib/types';

export default function DuplicateButton({ build, mods }: { build: Build; mods: BuildMod[] }) {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDuplicate() {
    setLoading(true);
    setError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError('Sessione scaduta, effettua di nuovo il login.');
      setLoading(false);
      return;
    }

    const { data: newBuild, error } = await supabase
      .from('builds')
      .insert({
        title: `${build.title} (copia)`,
        category_id: build.category_id,
        item_name: build.item_name,
        image_url: build.image_url,
        author_id: user.id,
        status: 'bozza',
        description_md: build.description_md,
        playstyle_md: build.playstyle_md,
        forma: build.forma,
        stile: build.stile,
        ...(build.railjack ? { railjack: build.railjack } : {}),
        reattore: build.reattore,
        aura: build.aura,
        exilus: build.exilus,
        arcane: build.arcane,
        focus_school: build.focus_school,
        archon_shards: build.archon_shards,
        mods_image_url: build.mods_image_url,
        stats: build.stats,
      })
      .select()
      .single();

    if (error || !newBuild) {
      setError('Duplicazione non riuscita. Riprova.');
      setLoading(false);
      return;
    }

    let incomplete = false;
    if (mods.length) {
      const { error: modsError } = await supabase.from('build_mods').insert(
        mods.map((m) => ({
          build_id: newBuild.id,
          mod_name: m.mod_name,
          rank: m.rank,
          slot: m.slot,
          note: m.note,
          ordine: m.ordine,
        }))
      );
      if (modsError) incomplete = true;
    }

    const { data: existingModImages, error: imagesError } = await supabase
      .from('build_mod_images')
      .select('*')
      .eq('build_id', build.id)
      .order('ordine');
    if (imagesError) incomplete = true;
    if (existingModImages && existingModImages.length > 0) {
      const { error: insertImagesError } = await supabase.from('build_mod_images').insert(
        existingModImages.map((mi: any) => ({
          build_id: newBuild.id,
          image_url: mi.image_url,
          caption: mi.caption,
          ordine: mi.ordine,
        }))
      );
      if (insertImagesError) incomplete = true;
    }

    const { data: tagLinks, error: tagsError } = await supabase
      .from('build_tags')
      .select('tag_id')
      .eq('build_id', build.id);
    if (tagsError) incomplete = true;
    if (tagLinks?.length) {
      const { error: insertTagsError } = await supabase
        .from('build_tags')
        .insert(tagLinks.map((t) => ({ build_id: newBuild.id, tag_id: t.tag_id })));
      if (insertTagsError) incomplete = true;
    }

    if (getCategoryFieldFlags(build.category?.slug).showExaltedLinks) {
      const { data: exaltedLinks, error: exaltedError } = await supabase
        .from('build_exalted_links')
        .select('exalted_build_id, ordine')
        .eq('build_id', build.id);
      if (exaltedError) incomplete = true;
      if (exaltedLinks?.length) {
        const { error: insertExaltedError } = await supabase
          .from('build_exalted_links')
          .insert(
            exaltedLinks.map((l) => ({
              build_id: newBuild.id,
              exalted_build_id: l.exalted_build_id,
              ordine: l.ordine,
            }))
          );
        if (insertExaltedError) incomplete = true;
      }
    }

    // La bozza esiste già: si apre comunque, per non crearne una seconda riprovando.
    if (incomplete) alert('Copia creata, ma non completa: controlla mod, screenshot, tag e armi Exalted.');

    router.push(`/build/${newBuild.id}/edit`);
  }

  return (
    <>
      <button onClick={handleDuplicate} disabled={loading} className="btn-secondary">
        {loading ? 'Duplicazione…' : 'Duplica'}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-400">
          {error}
        </span>
      )}
    </>
  );
}
