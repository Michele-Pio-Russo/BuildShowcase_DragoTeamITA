'use client';

import { useCallback, useState } from 'react';
import ModCard, { ModTile, PolarityIcon } from '@/components/build/ModCard';
import ModDialog from '@/components/build/ModDialog';
import ModLayout from '@/components/build/ModLayout';
import ModPicker from '@/components/build/ModPicker';
import ModSummary from '@/components/build/ModSummary';
import { findMod } from '@/lib/modCatalog';
import { rankOf, slotCost, summarize } from '@/lib/modStats';
import {
  MAX_CONFIGS,
  MAX_CONFIG_NAME,
  POLARITY_LABELS,
  emptyConfig,
  visibleSlots,
  type ModConfig,
  type ModSlots,
  type PlacedMod,
} from '@/lib/mods';

/** Icona della polarità con sopra un menu di sistema trasparente: funziona bene anche sul telefono. */
function PolaritySelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (polarity: string | null) => void;
}) {
  return (
    <span className="relative flex items-center gap-1.5 rounded bg-black/60 px-2.5 h-6 text-slate-100 focus-within:ring-2 focus-within:ring-accent-500/60">
      {value ? <PolarityIcon polarity={value} /> : <span className="w-4 text-center text-xs">–</span>}
      <span aria-hidden className="text-[9px]">
        ▼
      </span>
      <select
        aria-label={label}
        title="Polarità dello slot"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-base-900"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">Nessuna polarità</option>
        {Object.entries(POLARITY_LABELS).map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </span>
  );
}

function RankStepper({
  name,
  rank,
  max,
  onChange,
}: {
  name: string;
  rank: number;
  max: number;
  onChange: (rank: number) => void;
}) {
  const button = 'w-7 h-7 text-lg leading-none text-slate-300 hover:text-white disabled:opacity-30';
  return (
    <div className="mt-1 mx-auto w-fit flex items-center rounded bg-black/30 text-xs text-slate-400">
      <button
        type="button"
        className={button}
        disabled={rank <= 0}
        onClick={() => onChange(rank - 1)}
        aria-label={`Abbassa il grado di ${name}`}
      >
        −
      </button>
      <span className="min-w-[3.75rem] text-center">Grado {rank}</span>
      <button
        type="button"
        className={button}
        disabled={rank >= max}
        onClick={() => onChange(rank + 1)}
        aria-label={`Alza il grado di ${name}`}
      >
        +
      </button>
    </div>
  );
}

/** Compone una o più configurazioni con le singole mod. */
export default function ModComposer({
  categorySlug,
  itemName,
  reactor,
  onReactorChange,
  slots,
  value,
  onChange,
}: {
  categorySlug: string | undefined;
  itemName: string;
  reactor: boolean;
  onReactorChange: (value: boolean) => void;
  slots: ModSlots;
  value: ModConfig[];
  onChange: (configs: ModConfig[]) => void;
}) {
  const configs = value.length > 0 ? value : [{ key: 'prima', name: '', mods: {} } satisfies ModConfig];
  const [activeKey, setActiveKey] = useState(configs[0].key);
  const [picking, setPicking] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const closeOpened = useCallback(() => setOpened(null), []);
  const active = configs.find((c) => c.key === activeKey) ?? configs[0];
  const label = (c: ModConfig) => c.name.trim() || `Configurazione ${configs.indexOf(c) + 1}`;

  function updateActive(patch: Partial<ModConfig>) {
    onChange(configs.map((c) => (c === active ? { ...c, ...patch } : c)));
  }

  function setMod(slot: string, mod: PlacedMod | null) {
    const mods = { ...active.mods };
    if (mod) mods[slot] = mod;
    else delete mods[slot];
    updateActive({ mods });
  }

  function add(copy: boolean) {
    const next = copy ? { ...active, key: crypto.randomUUID(), name: '' } : emptyConfig();
    onChange([...configs, next]);
    setActiveKey(next.key);
  }

  function removeActive() {
    if (!window.confirm(`Eliminare «${label(active)}»?`)) return;
    onChange(configs.filter((c) => c !== active));
  }

  function renderSlot(slot: string) {
    const placed = active.mods[slot];
    const title = /^\d+$/.test(slot) ? `Slot ${slot}` : slot;
    if (!placed) {
      return (
        <div key={slot} className="min-w-0">
          <p className="h-7 flex items-center justify-center text-[11px] text-gold-400">{title}</p>
          <button
            type="button"
            onClick={() => setPicking(slot)}
            aria-label={`Scegli la mod: ${title}`}
            className="w-full aspect-[2/1] rounded-lg border border-dashed border-base-600 text-2xl text-slate-500 hover:text-slate-200 hover:border-accent-500"
          >
            +
          </button>
        </div>
      );
    }
    const mod = findMod(placed.name);
    const rank = mod ? rankOf(placed, mod) : undefined;
    return (
      <div key={slot} className="min-w-0">
        <div className="h-7 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMod(slot, null)}
            title="Rimuovi"
            aria-label={`Rimuovi ${placed.name}`}
            className="w-7 h-7 text-slate-400 hover:text-red-400"
          >
            ✕
          </button>
          <PolaritySelect
            label={`Polarità dello slot di ${placed.name}`}
            value={placed.polarity}
            onChange={(polarity) => setMod(slot, { ...placed, polarity })}
          />
          <span className="w-7" />
        </div>
        <button
          type="button"
          onClick={() => setOpened(slot)}
          title={`${title}: apri la mod`}
          aria-label={`Apri ${placed.name}`}
          className="block w-full rounded transition hover:brightness-125"
        >
          <ModTile
            name={placed.name}
            mod={mod}
            rank={rank}
            cost={mod && rank !== undefined ? slotCost(mod, rank, placed.polarity) : undefined}
            atragraph={placed.atragraph}
          />
        </button>
        {mod && rank !== undefined && (
          <RankStepper
            name={placed.name}
            rank={rank}
            max={mod.maxRank}
            onChange={(r) => setMod(slot, { ...placed, rank: r })}
          />
        )}
        {placed.note && <p className="mt-1 text-center text-xs text-slate-400 truncate">{placed.note}</p>}
      </div>
    );
  }

  const openedMod = opened ? active.mods[opened] : undefined;
  const openedEntry = openedMod && findMod(openedMod.name);
  const shown = visibleSlots(slots, active);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {configs.length > 1 &&
          configs.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={c === active}
              onClick={() => setActiveKey(c.key)}
              className={`px-3 py-1.5 rounded-lg text-xs border max-w-[12rem] truncate ${
                c === active
                  ? 'bg-accent-500/15 border-accent-500/40 text-accent-300'
                  : 'border-base-600 text-slate-400'
              }`}
            >
              {label(c)}
            </button>
          ))}
        {configs.length < MAX_CONFIGS && (
          <>
            <button
              type="button"
              onClick={() => add(false)}
              className="text-xs text-accent-400 hover:text-accent-300"
            >
              + Aggiungi configurazione
            </button>
            {Object.keys(active.mods).length > 0 && (
              <button
                type="button"
                onClick={() => add(true)}
                className="text-xs text-accent-400 hover:text-accent-300"
              >
                Copia questa
              </button>
            )}
          </>
        )}
        {configs.length > 1 && (
          <button type="button" onClick={removeActive} className="text-xs text-red-400 hover:underline">
            Elimina questa
          </button>
        )}
      </div>

      <input
        className="input-base"
        placeholder="Nome della configurazione (facoltativo, es. Steel Path)"
        aria-label="Nome della configurazione"
        maxLength={MAX_CONFIG_NAME}
        value={active.name}
        onChange={(e) => updateActive({ name: e.target.value })}
      />

      <ModLayout
        summary={
          <ModSummary
            summary={summarize(active, { categorySlug, itemName, reactor })}
            categorySlug={categorySlug}
            reactor={reactor}
            onReactorChange={onReactorChange}
          />
        }
        special={shown.special.map(renderSlot)}
        normal={shown.normal.map(renderSlot)}
      />

      {opened && openedMod && (
        <ModDialog label={openedMod.name} onClose={closeOpened} className="max-w-lg">
          <div className="overflow-y-auto p-4 grid sm:grid-cols-2 gap-4">
            <div className="max-w-[15rem] mx-auto w-full">
              <ModCard name={openedMod.name} mod={openedEntry} atragraph={openedMod.atragraph} />
            </div>
            <div className="space-y-4 text-sm">
              <p className="text-slate-100 font-medium">{openedMod.name}</p>
              {openedEntry && (
                <div>
                  <RankStepper
                    name={openedMod.name}
                    rank={rankOf(openedMod, openedEntry)}
                    max={openedEntry.maxRank}
                    onChange={(r) => setMod(opened, { ...openedMod, rank: r })}
                  />
                  {rankOf(openedMod, openedEntry) < openedEntry.maxRank && (
                    <p className="mt-1 text-center text-xs text-slate-500">
                      La carta mostra i valori al grado massimo.
                    </p>
                  )}
                </div>
              )}
              {(openedEntry?.atragraph || openedMod.atragraph) && (
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={openedMod.atragraph}
                    onChange={(e) => setMod(opened, { ...openedMod, atragraph: e.target.checked })}
                    className="accent-accent-500"
                  />
                  Variante di Follie (Atragraph)
                </label>
              )}
              <input
                className="input-base"
                placeholder="Nota (es. statistiche della Riven)"
                aria-label={`Nota su ${openedMod.name}`}
                maxLength={200}
                value={openedMod.note}
                onChange={(e) => setMod(opened, { ...openedMod, note: e.target.value })}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPicking(opened);
                    setOpened(null);
                  }}
                  className="btn-secondary"
                >
                  Cambia mod
                </button>
                <button type="button" onClick={closeOpened} className="btn-primary">
                  Fatto
                </button>
              </div>
            </div>
          </div>
        </ModDialog>
      )}

      {picking && (
        <ModPicker
          categorySlug={categorySlug}
          slot={picking}
          used={Object.values(active.mods).map((m) => m.name)}
          onClose={() => setPicking(null)}
          onPick={(name, mod) => {
            // Cambiando mod, la polarità resta: è dello slot.
            setMod(picking, {
              name,
              rank: mod ? mod.maxRank : null,
              polarity: active.mods[picking]?.polarity ?? null,
              note: '',
              atragraph: false,
            });
            setPicking(null);
          }}
        />
      )}
    </div>
  );
}
