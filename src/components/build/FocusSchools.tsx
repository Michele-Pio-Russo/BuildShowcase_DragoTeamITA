import { findFocusSchools, type FocusSchool } from '@/lib/focusSchools';

// Simboli dalla wiki ufficiale (wiki.warframe.com), ricolorati per il tema scuro e copiati in public/focus.
export function FocusSchoolIcon({ school }: { school: FocusSchool }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/focus/${school.slug}.webp`}
      alt=""
      width={40}
      height={40}
      className="w-10 h-10 object-contain shrink-0"
    />
  );
}

/** Le Focus School di una build: simbolo e nome, più il testo se contiene anche note. */
export default function FocusSchools({ value }: { value: string }) {
  const { found, onlyNames } = findFocusSchools(value);

  return (
    <div className={found.length > 1 ? 'col-span-full' : undefined}>
      <p className="text-xs text-slate-500">Focus School</p>
      {!(found.length > 0 && onlyNames) && <p className="text-slate-200">{value}</p>}
      {found.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
          {found.map((s) => (
            <li key={s.slug} className="flex items-center gap-2 text-slate-200">
              <FocusSchoolIcon school={s} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
