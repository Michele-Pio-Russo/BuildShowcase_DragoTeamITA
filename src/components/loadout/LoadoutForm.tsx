'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Build, Loadout, LoadoutWeapon, WeaponSlot } from '@/lib/types';
import { SLOT_LABELS, VEHICLE_SLOTS, WEAPON_SLOTS } from '@/lib/types';
import MarkdownText from '@/components/ui/MarkdownText';
import Prop from '@/components/ui/Prop';
import Arcanes from '@/components/build/Arcanes';
import FocusSchools from '@/components/build/FocusSchools';
import ArchonShards from '@/components/build/ArchonShards';
import { uploadErrorMessage, uploadImage } from '@/lib/upload';
import BuildPicker from './BuildPicker';

type Step = 1 | 2 | 3 | 4 | 5 | 6;
type LinkMode = 'build' | 'testo';

interface WeaponRow {
  id: string;
  slot: WeaponSlot;
  mode: LinkMode;
  build: Build | null;
  itemName: string;
}

const slotCategorySlug: Record<WeaponSlot, string> = {
  primaria: 'arma_primaria',
  secondaria: 'arma_secondaria',
  melee: 'arma_melee',
  exalted: 'arma_exalted',
  necramech: 'necramech',
  k_drive: 'k_drive',
  railjack: 'railjack',
};

const emptyWeapon = (slot: WeaponSlot): WeaponRow => ({
  id: crypto.randomUUID(),
  slot,
  mode: 'build',
  build: null,
  itemName: '',
});

export default function LoadoutForm({ existingLoadout }: { existingLoadout?: Loadout }) {
  const supabase = createClient();
  const router = useRouter();
  const isEditing = !!existingLoadout;

  const [step, setStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // In modifica armi e veicoli vanno letti prima di poter salvare, altrimenti si cancellano.
  const [existingLoaded, setExistingLoaded] = useState(!isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  // Loadout già creato da un tentativo riuscito a metà: riprovando si aggiorna quello.
  const [createdId, setCreatedId] = useState<string | null>(null);

  // Step 1
  const [title, setTitle] = useState(existingLoadout?.title ?? '');
  const [imageUrl, setImageUrl] = useState(existingLoadout?.image_url ?? '');
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Step 2 — Warframe (solo da build esistente: i dati mod arrivano dalla build collegata)
  const [warframeBuild, setWarframeBuild] = useState<Build | null>(
    existingLoadout?.warframe_build ?? null
  );

  // Step 3 (armi) e step 5 (veicoli): stesse righe, distinte dallo slot
  const [weapons, setWeapons] = useState<WeaponRow[]>([emptyWeapon('primaria')]);

  // Step 4 — Companion
  const [companionMode, setCompanionMode] = useState<LinkMode>(
    existingLoadout?.companion_build_id ? 'build' : 'testo'
  );
  const [companionBuild, setCompanionBuild] = useState<Build | null>(
    existingLoadout?.companion_build ?? null
  );
  const [companionItemName, setCompanionItemName] = useState(existingLoadout?.companion_item_name ?? '');
  const [companionWeaponMode, setCompanionWeaponMode] = useState<LinkMode>(
    existingLoadout?.companion_weapon_build_id ? 'build' : 'testo'
  );
  const [companionWeaponBuild, setCompanionWeaponBuild] = useState<Build | null>(
    existingLoadout?.companion_weapon_build ?? null
  );
  const [companionWeaponItemName, setCompanionWeaponItemName] = useState(
    existingLoadout?.companion_weapon_item_name ?? ''
  );

  // Step 6
  const [notes, setNotes] = useState(existingLoadout?.notes_md ?? '');

  useEffect(() => {
    if (!existingLoadout || existingLoaded) return;
    (async () => {
      setLoadError(null);
      const { data: existingWeapons, error: weaponsError } = await supabase
        .from('loadout_weapons')
        .select('*, build:builds(*)')
        .eq('loadout_id', existingLoadout.id)
        .order('ordine');
      if (weaponsError) {
        setLoadError(weaponsError.message);
        return;
      }
      if (existingWeapons?.length) {
        setWeapons(
          (existingWeapons as LoadoutWeapon[]).map((w) => ({
            id: w.id,
            slot: w.slot,
            mode: w.build_id ? 'build' : 'testo',
            build: w.build ?? null,
            itemName: w.item_name ?? '',
          }))
        );
      }
      setExistingLoaded(true);
    })();
  }, [existingLoadout, loadAttempt]);

  function addWeapon(slot: WeaponSlot) {
    setWeapons((prev) => [...prev, emptyWeapon(slot)]);
  }

  function removeWeapon(id: string) {
    setWeapons((prev) => prev.filter((w) => w.id !== id));
  }

  function updateWeaponMode(id: string, mode: LinkMode) {
    setWeapons((prev) => prev.map((w) => (w.id === id ? { ...w, mode } : w)));
  }

  function updateWeaponBuild(id: string, build: Build | null) {
    setWeapons((prev) => prev.map((w) => (w.id === id ? { ...w, build } : w)));
  }

  function updateWeaponName(id: string, itemName: string) {
    setWeapons((prev) => prev.map((w) => (w.id === id ? { ...w, itemName } : w)));
  }

  async function persist(status: 'bozza' | 'pubblicata') {
    if (!existingLoaded) return;
    setError(null);
    if (!title.trim()) {
      setError('Il titolo del loadout è obbligatorio.');
      setStep(1);
      return;
    }
    if (!warframeBuild) {
      setError('Seleziona una build Warframe esistente.');
      setStep(2);
      return;
    }
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError('Sessione scaduta, effettua di nuovo il login.');
      setSaving(false);
      return;
    }

    // Prima l'immagine: se il caricamento fallisce, sul database non cambia nulla.
    let finalImageUrl: string | null;
    try {
      finalImageUrl = imageFile ? await uploadImage(supabase, imageFile, 'loadout-') : imageUrl || null;
    } catch (e) {
      setError(uploadErrorMessage(e));
      setSaving(false);
      return;
    }

    const payload = {
      title: title.trim(),
      status,
      image_url: finalImageUrl,
      notes_md: notes,
      warframe_build_id: warframeBuild.id,
      warframe_item_name: null,
      warframe_forma: null,
      warframe_polarity: null,
      warframe_aura: null,
      warframe_exilus: null,
      warframe_arcane: null,
      warframe_archon_shards: null,
      warframe_focus_school: null,
      companion_build_id: companionMode === 'build' ? companionBuild?.id ?? null : null,
      companion_item_name: companionMode === 'testo' ? companionItemName || null : null,
      companion_weapon_build_id:
        companionWeaponMode === 'build' ? companionWeaponBuild?.id ?? null : null,
      companion_weapon_item_name:
        companionWeaponMode === 'testo' ? companionWeaponItemName || null : null,
    };

    let loadoutId = existingLoadout?.id ?? createdId;

    if (loadoutId) {
      // select('id'): un update bloccato dalla RLS "riesce" senza errore con 0 righe
      const { data: updated, error: updateError } = await supabase
        .from('loadouts')
        .update(payload)
        .eq('id', loadoutId)
        .select('id');
      if (updateError || !updated?.length) {
        setError(updateError?.message ?? 'Salvataggio non riuscito: non puoi modificare questo loadout.');
        setSaving(false);
        return;
      }
      const { error: deleteError } = await supabase
        .from('loadout_weapons')
        .delete()
        .eq('loadout_id', loadoutId);
      if (deleteError) {
        setError(
          `Loadout salvato, ma armi e veicoli non aggiornati (${deleteError.message}). Salva di nuovo per riprovare.`
        );
        setSaving(false);
        return;
      }
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from('loadouts')
        .insert({ ...payload, author_id: user.id })
        .select()
        .single();
      if (insertError || !inserted) {
        setError(insertError?.message ?? 'Errore durante la creazione.');
        setSaving(false);
        return;
      }
      loadoutId = inserted.id as string;
      setCreatedId(loadoutId);
    }

    const weaponsToInsert = weapons
      .filter((w) => (w.mode === 'build' ? w.build : w.itemName.trim()))
      .map((w, i) => ({
        loadout_id: loadoutId,
        slot: w.slot,
        build_id: w.mode === 'build' ? w.build?.id ?? null : null,
        item_name: w.mode === 'testo' ? w.itemName.trim() : null,
        ordine: i,
      }));
    if (weaponsToInsert.length) {
      const { error: weaponsError } = await supabase.from('loadout_weapons').insert(weaponsToInsert);
      if (weaponsError) {
        setError(
          `Loadout salvato, ma senza armi e veicoli (${weaponsError.message}). Salva di nuovo per riprovare.`
        );
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push(`/loadout/${loadoutId}`);
    router.refresh();
  }

  const steps: { n: Step; label: string }[] = [
    { n: 1, label: 'Info base' },
    { n: 2, label: 'Warframe' },
    { n: 3, label: 'Armi' },
    { n: 4, label: 'Companion' },
    { n: 5, label: 'Veicoli' },
    { n: 6, label: 'Note & Anteprima' },
  ];

  const countFilled = (slots: WeaponSlot[]) =>
    weapons.filter(
      (w) => slots.includes(w.slot) && (w.mode === 'build' ? w.build : w.itemName.trim())
    ).length;

  const renderSlot = (slot: WeaponSlot) => (
    <div key={slot}>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm text-slate-300">{SLOT_LABELS[slot]}</label>
        <button
          onClick={() => addWeapon(slot)}
          className="text-xs text-accent-400 hover:text-accent-300"
        >
          + Aggiungi
        </button>
      </div>
      <div className="space-y-2">
        {weapons
          .filter((w) => w.slot === slot)
          .map((w) => (
            <div key={w.id} className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <ModeToggle mode={w.mode} onChange={(m) => updateWeaponMode(w.id, m)} />
                <div className="mt-1">
                  {w.mode === 'build' ? (
                    <BuildPicker
                      categorySlug={slotCategorySlug[slot]}
                      value={w.build}
                      onChange={(b) => updateWeaponBuild(w.id, b)}
                    />
                  ) : (
                    <input
                      className="input-base"
                      placeholder={VEHICLE_SLOTS.includes(slot) ? 'Nome' : 'Nome arma'}
                      value={w.itemName}
                      onChange={(e) => updateWeaponName(w.id, e.target.value)}
                    />
                  )}
                </div>
              </div>
              <button
                onClick={() => removeWeapon(w.id)}
                className="text-slate-500 hover:text-red-400 text-sm shrink-0"
              >
                ✕
              </button>
            </div>
          ))}
        {weapons.filter((w) => w.slot === slot).length === 0 && (
          <p className="text-xs text-slate-600">Niente aggiunto per questo slot.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <h1 className="text-2xl font-semibold text-slate-100 mb-1">
        {isEditing ? 'Modifica loadout' : 'Nuovo loadout completo'}
      </h1>
      <p className="text-slate-400 text-sm mb-1">
        Warframe, armi, companion e veicoli consigliati, in un&apos;unica scheda.
      </p>

      <div className="flex items-center gap-2 my-5 overflow-x-auto">
        {steps.map((s) => (
          <button
            key={s.n}
            onClick={() => setStep(s.n)}
            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap border transition-colors ${
              step === s.n
                ? 'bg-accent-500/15 border-accent-500/40 text-accent-300'
                : 'border-base-600 text-slate-400'
            }`}
          >
            {s.n}. {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}

      {loadError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          Non riesco a leggere armi e veicoli di questo loadout ({loadError}). Il salvataggio è bloccato
          per non cancellarli.{' '}
          <button type="button" onClick={() => setLoadAttempt((n) => n + 1)} className="underline">
            Riprova
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="card p-5 space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Titolo del loadout *</label>
            <input
              className="input-base"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="es. Saryn Spore Spam — Loadout completo Steel Path"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Immagine (URL)</label>
            <input
              className="input-base"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://…"
            />
            <p className="text-xs text-slate-500 mt-1">oppure carica un file:</p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="text-xs text-slate-400 mt-1"
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card p-5 space-y-5">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Build Warframe *</label>
            <p className="text-xs text-slate-500 mb-2">
              Seleziona una build Warframe già pubblicata nell&apos;archivio — Forma, Aura, Exilus,
              Arcane, Focus School e Archon Shards vengono presi automaticamente da quella build.
            </p>
            <BuildPicker
              categorySlug="warframe"
              value={warframeBuild}
              onChange={setWarframeBuild}
              placeholder="Cerca una build Warframe pubblicata…"
            />
          </div>

          {warframeBuild && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-base-700 text-sm">
              {warframeBuild.forma && <Prop label="Forma" value={warframeBuild.forma} />}
              {warframeBuild.aura && <Prop label="Aura" value={warframeBuild.aura} />}
              {warframeBuild.exilus && <Prop label="Exilus" value={warframeBuild.exilus} />}
              {warframeBuild.arcane && <Arcanes value={warframeBuild.arcane} />}
              {warframeBuild.focus_school && (
                <FocusSchools value={warframeBuild.focus_school} />
              )}
              {warframeBuild.archon_shards && (
                <ArchonShards value={warframeBuild.archon_shards} />
              )}
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="card p-5 space-y-5">
          <p className="text-xs text-slate-500">
            Aggiungi una o più armi consigliate per ogni slot. Ogni riga può collegarsi a una build
            già presente nell&apos;archivio oppure indicare solo il nome dell&apos;arma.
          </p>

          {WEAPON_SLOTS.map(renderSlot)}
        </div>
      )}

      {step === 4 && (
        <div className="card p-5 space-y-6">
          <div>
            <label className="block text-sm text-slate-300 mb-2">Companion</label>
            <ModeToggle mode={companionMode} onChange={setCompanionMode} />
            <div className="mt-2">
              {companionMode === 'build' ? (
                <BuildPicker
                  categorySlug="companion"
                  value={companionBuild}
                  onChange={setCompanionBuild}
                  placeholder="Cerca una build companion pubblicata…"
                />
              ) : (
                <input
                  className="input-base"
                  placeholder="Nome companion"
                  value={companionItemName}
                  onChange={(e) => setCompanionItemName(e.target.value)}
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">Arma del companion</label>
            <ModeToggle mode={companionWeaponMode} onChange={setCompanionWeaponMode} />
            <div className="mt-2">
              {companionWeaponMode === 'build' ? (
                <BuildPicker
                  categorySlug="arma_companion"
                  value={companionWeaponBuild}
                  onChange={setCompanionWeaponBuild}
                  placeholder="Cerca una build arma companion pubblicata…"
                />
              ) : (
                <input
                  className="input-base"
                  placeholder="Nome arma companion"
                  value={companionWeaponItemName}
                  onChange={(e) => setCompanionWeaponItemName(e.target.value)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="card p-5 space-y-5">
          <p className="text-xs text-slate-500">
            Facoltativo. Collega una build già presente nell&apos;archivio oppure indica solo il nome.
          </p>
          {VEHICLE_SLOTS.map(renderSlot)}
        </div>
      )}

      {step === 6 && (
        <div className="card p-5 space-y-5">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Note generali (Markdown)</label>
            <textarea
              className="input-base min-h-[120px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Strategia generale, ordine delle abilità, consigli d'uso…"
            />
          </div>

          <div className="pt-3 border-t border-base-700">
            <p className="text-xs text-slate-500 mb-3">Anteprima riassuntiva</p>
            <h2 className="text-xl font-semibold text-slate-100 mb-2">{title || 'Titolo loadout'}</h2>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>
                <span className="text-slate-500">Warframe:</span>{' '}
                {warframeBuild?.title ?? 'non selezionato'}
              </li>
              <li>
                <span className="text-slate-500">Armi:</span>{' '}
                {countFilled(WEAPON_SLOTS)} consigliate
              </li>
              <li>
                <span className="text-slate-500">Companion:</span>{' '}
                {companionMode === 'build'
                  ? companionBuild?.title ?? 'non selezionato'
                  : companionItemName || 'non specificato'}
              </li>
              <li>
                <span className="text-slate-500">Veicoli:</span> {countFilled(VEHICLE_SLOTS)}
              </li>
            </ul>
            {notes && (
              <div className="prose prose-invert prose-sm max-w-none text-slate-300 mt-3">
                <MarkdownText text={notes} />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setStep((s) => Math.max(1, s - 1) as Step)}
          disabled={step === 1}
          className="btn-secondary disabled:opacity-40"
        >
          Indietro
        </button>
        <div className="flex gap-2">
          {step < 6 ? (
            <button onClick={() => setStep((s) => Math.min(6, s + 1) as Step)} className="btn-primary">
              Avanti
            </button>
          ) : (
            <>
              <button
                onClick={() => persist('bozza')}
                disabled={saving || !existingLoaded}
                className="btn-secondary"
              >
                Salva bozza
              </button>
              <button
                onClick={() => persist('pubblicata')}
                disabled={saving || !existingLoaded}
                className="btn-gold"
              >
                {saving ? 'Salvataggio…' : 'Pubblica'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ModeToggle({
  mode,
  onChange,
}: {
  mode: LinkMode;
  onChange: (m: LinkMode) => void;
}) {
  return (
    <div className="flex gap-1">
      <button
        onClick={() => onChange('build')}
        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
          mode === 'build'
            ? 'bg-accent-500/15 border-accent-500/40 text-accent-300'
            : 'border-base-600 text-slate-400'
        }`}
      >
        Build esistente
      </button>
      <button
        onClick={() => onChange('testo')}
        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
          mode === 'testo'
            ? 'bg-accent-500/15 border-accent-500/40 text-accent-300'
            : 'border-base-600 text-slate-400'
        }`}
      >
        Solo nome
      </button>
    </div>
  );
}
