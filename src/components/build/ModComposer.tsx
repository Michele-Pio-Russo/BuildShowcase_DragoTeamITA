'use client';

import { useState } from 'react';
import ModCard from '@/components/build/ModCard';
import ModPicker from '@/components/build/ModPicker';
import { findMod } from '@/lib/modCatalog';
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

/** Compone una o più configurazioni con le singole mod. */
export default function ModComposer({
  categorySlug,
  slots,
  value,
  onChange,
}: {
  categorySlug: string | undefined;
  slots: ModSlots;
  value: ModConfig[];
  onChange: (configs: ModConfig[]) => void;
}) {
  const configs = value.length > 0 ? value : [{ key: 'prima', name: '', mods: {} } satisfies ModConfig];
  const [activeKey, setActiveKey] = useState(configs[0].key);
  const [picking, setPicking] = useState<string | null>(null);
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
        <div key={slot}>
          <p className="text-[11px] text-gold-400 text-center mb-1">{title}</p>
          <button
            type="button"
            onClick={() => setPicking(slot)}
            aria-label={`Scegli la mod: ${title}`}
            className="w-full aspect-[25/36] rounded-lg border border-dashed border-base-600 text-slate-500 hover:text-slate-200 hover:border-accent-500 flex flex-col items-center justify-center"
          >
            <span className="text-2xl leading-none">+</span>
            <span className="text-xs mt-1">Scegli mod</span>
          </button>
        </div>
      );
    }
    const mod = findMod(placed.name);
    const maxRank = Math.max(mod?.maxRank ?? 10, placed.rank ?? 0);
    return (
      <div key={slot} className="min-w-0">
        <p className="text-[11px] text-gold-400 text-center mb-1">{title}</p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setPicking(slot)}
            title="Cambia mod"
            aria-label={`Cambia ${placed.name}`}
            className="block w-full"
          >
            <ModCard name={placed.name} mod={mod} />
          </button>
          <button
            type="button"
            onClick={() => setMod(slot, null)}
            title="Rimuovi"
            aria-label={`Rimuovi ${placed.name}`}
            className="absolute -top-1 -left-1 w-7 h-7 rounded-full bg-base-900 border border-base-600 text-slate-300 hover:text-red-400"
          >
            ✕
          </button>
        </div>
        <div className="mt-1 space-y-1">
          <select
            className="input-base !text-xs !px-2 !py-1"
            aria-label={`Grado di ${placed.name}`}
            value={placed.rank ?? ''}
            onChange={(e) =>
              setMod(slot, { ...placed, rank: e.target.value === '' ? null : Number(e.target.value) })
            }
          >
            <option value="">Grado —</option>
            {Array.from({ length: maxRank + 1 }, (_, i) => maxRank - i).map((r) => (
              <option key={r} value={r}>
                Grado {r}
                {r === mod?.maxRank ? ' (max)' : ''}
              </option>
            ))}
          </select>
          <select
            className="input-base !text-xs !px-2 !py-1"
            aria-label={`Polarità dello slot di ${placed.name}`}
            value={placed.polarity ?? ''}
            onChange={(e) => setMod(slot, { ...placed, polarity: e.target.value || null })}
          >
            <option value="">Polarità —</option>
            {Object.entries(POLARITY_LABELS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <input
            className="input-base !text-xs !px-2 !py-1"
            placeholder="Nota"
            aria-label={`Nota su ${placed.name}`}
            maxLength={200}
            value={placed.note}
            onChange={(e) => setMod(slot, { ...placed, note: e.target.value })}
          />
        </div>
      </div>
    );
  }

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
            <button type="button" onClick={() => add(false)} className="text-xs text-accent-400 hover:text-accent-300">
              + Aggiungi configurazione
            </button>
            {Object.keys(active.mods).length > 0 && (
              <button type="button" onClick={() => add(true)} className="text-xs text-accent-400 hover:text-accent-300">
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

      {shown.special.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{shown.special.map(renderSlot)}</div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{shown.normal.map(renderSlot)}</div>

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
            });
            setPicking(null);
          }}
        />
      )}
    </div>
  );
}
