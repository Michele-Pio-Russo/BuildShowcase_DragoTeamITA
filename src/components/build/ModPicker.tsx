'use client';

import { useEffect, useState } from 'react';
import ModCard from '@/components/build/ModCard';
import { modsForSlot, type CatalogMod } from '@/lib/modCatalog';

const PAGE = 40;

/** Finestra di scelta della mod per uno slot. `onPick` riceve null per la mod se il nome è scritto a mano. */
export default function ModPicker({
  categorySlug,
  slot,
  used,
  onPick,
  onClose,
}: {
  categorySlug: string | undefined;
  slot: string;
  /** Nomi già presenti nella configurazione: nel gioco non si ripetono. */
  used: string[];
  onPick: (name: string, mod: CatalogMod | null) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const text = query.trim().toLowerCase();
  const available = modsForSlot(categorySlug, slot).filter((m) => !used.includes(m.name));
  // Prima chi ha il testo nel nome, poi chi ce l'ha nell'effetto o nell'oggetto («Frost», «Rifle»).
  const byName = available.filter((m) => m.name.toLowerCase().includes(text));
  const results = text
    ? [
        ...byName,
        ...available.filter(
          (m) => !byName.includes(m) && `${m.compat} ${m.effect}`.toLowerCase().includes(text)
        ),
      ]
    : available;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Scegli la mod per lo slot ${slot}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex items-start justify-center p-3 sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-3xl max-h-full flex flex-col overflow-hidden"
      >
        <div className="p-3 flex gap-2 border-b border-base-700">
          <input
            autoFocus
            className="input-base"
            placeholder="Cerca per nome, effetto o oggetto (es. Frost)…"
            aria-label="Cerca una mod"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
          />
          <button type="button" onClick={onClose} className="btn-secondary shrink-0">
            Chiudi
          </button>
        </div>
        <div className="overflow-y-auto p-3">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {results.slice(0, limit).map((m) => (
              <button
                key={m.slug}
                type="button"
                title={m.name}
                onClick={() => onPick(m.name, m)}
                className="rounded-lg p-1 hover:bg-base-700/60 focus:outline-none focus:ring-2 focus:ring-accent-500/60"
              >
                <ModCard name={m.name} mod={m} />
              </button>
            ))}
          </div>
          {results.length === 0 && <p className="text-sm text-slate-500">Nessuna mod trovata.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {results.length > limit && (
              <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="btn-secondary">
                Mostra altre ({results.length - limit})
              </button>
            )}
            {text && !available.some((m) => m.name.toLowerCase() === text) && (
              <button type="button" onClick={() => onPick(query.trim(), null)} className="btn-secondary">
                Usa «{query.trim()}» scritta a mano
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
