import { findArcanes, type Arcane } from '@/lib/arcanes';

// Immagini dalla wiki ufficiale (wiki.warframe.com), ridotte e copiate in public/arcane.
export function ArcaneIcon({ arcane }: { arcane: Arcane }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/arcane/${arcane.slug}.webp`}
      alt=""
      width={56}
      height={56}
      loading="lazy"
      className="w-14 h-14 object-contain shrink-0"
    />
  );
}

/** Le arcane di una build: immagine ed effetto per ogni nome riconosciuto, il testo se dice altro. */
export default function Arcanes({ value }: { value: string }) {
  const { found, onlyNames } = findArcanes(value);

  return (
    <div className={found.length > 0 ? 'col-span-full' : undefined}>
      <p className="text-xs text-slate-500">Arcane</p>
      {!(found.length > 0 && onlyNames) && <p className="text-slate-200">{value}</p>}
      {found.length > 0 && (
        <ul className="mt-1 grid sm:grid-cols-2 gap-3">
          {found.map((a) => (
            <li key={a.slug} className="flex items-start gap-2">
              <ArcaneIcon arcane={a} />
              <div className="min-w-0">
                <p className="text-slate-200">{a.name}</p>
                <p className="text-xs text-slate-400 whitespace-pre-line">{a.effect}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
