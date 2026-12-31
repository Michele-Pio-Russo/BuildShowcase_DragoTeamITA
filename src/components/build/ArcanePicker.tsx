'use client';

import { useState } from 'react';
import { ArcaneIcon } from '@/components/build/Arcanes';
import { arcanesForCategory, findArcanes, removeArcane, type Arcane } from '@/lib/arcanes';

/** Campo Arcane: testo libero come sempre, più una ricerca che aggiunge il nome esatto. */
export default function ArcanePicker({
  categorySlug,
  value,
  onChange,
}: {
  categorySlug: string | undefined;
  value: string;
  onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const { found } = findArcanes(value);
  const text = query.trim().toLowerCase();
  const results = arcanesForCategory(categorySlug).filter(
    (a) => !found.includes(a) && (a.name.toLowerCase().includes(text) || a.effect.toLowerCase().includes(text))
  );

  function add(a: Arcane) {
    onChange(value.trim() ? `${value.trim()} + ${a.name}` : a.name);
    setQuery('');
    setOpen(false);
  }

  return (
    <div>
      <label className="block text-sm text-slate-300 mb-1">Arcane</label>
      <div className="grid sm:grid-cols-2 gap-2">
        <div className="relative">
          <input
            className="input-base"
            placeholder="Cerca un'arcana da aggiungere…"
            aria-label="Cerca un'arcana da aggiungere"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          {open && (
            <div className="absolute z-10 mt-1 w-full card max-h-72 overflow-y-auto">
              {results.map((a) => (
                <button
                  key={a.slug}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    add(a);
                  }}
                  className="flex w-full items-start gap-2 text-left px-3 py-2 hover:bg-base-700/60 border-b border-base-700 last:border-0"
                >
                  <ArcaneIcon arcane={a} />
                  <span className="min-w-0">
                    <span className="block text-sm text-slate-200">{a.name}</span>
                    <span className="block text-xs text-slate-500">{a.effect}</span>
                  </span>
                </button>
              ))}
              {results.length === 0 && (
                <p className="px-3 py-2 text-xs text-slate-500">
                  Nessuna arcana trovata: puoi scriverla a mano.
                </p>
              )}
            </div>
          )}
        </div>
        <input
          className="input-base"
          placeholder="es. Molt Augmented + Arcane Grace"
          aria-label="Arcane della build"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {found.length > 0 && (
        <ul className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-3">
          {found.map((a) => (
            <li key={a.slug} className="flex flex-col items-center text-center text-sm text-slate-300">
              <ArcaneIcon arcane={a} />
              {a.name}
              <button
                type="button"
                onClick={() => onChange(removeArcane(value, a))}
                aria-label={`Rimuovi ${a.name}`}
                title="Rimuovi"
                className="px-1 text-slate-500 hover:text-red-400"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
