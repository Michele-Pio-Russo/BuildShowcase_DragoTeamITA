'use client';

import { FocusSchoolIcon } from '@/components/build/FocusSchools';
import { FOCUS_SCHOOLS, findFocusSchools, toggleFocusSchool } from '@/lib/focusSchools';

/** Un pulsante per scuola (acceso = scelta); il testo sotto resta modificabile per le note. */
export default function FocusSchoolPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { found } = findFocusSchools(value);

  return (
    <div>
      <p className="text-sm text-slate-300 mb-1">Focus School consigliata</p>
      <div className="flex flex-wrap gap-2 mb-2">
        {FOCUS_SCHOOLS.map((s) => {
          const active = found.includes(s);
          return (
            <button
              key={s.slug}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(toggleFocusSchool(value, s))}
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? 'border-accent-500 bg-accent-500/15 text-slate-100'
                  : 'border-base-600 text-slate-400 hover:text-slate-200 hover:bg-base-700/60'
              }`}
            >
              <FocusSchoolIcon school={s} />
              {s.name}
            </button>
          );
        })}
      </div>
      <input
        className="input-base"
        placeholder="Scegli sopra, oppure aggiungi una nota"
        aria-label="Focus School della build"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
