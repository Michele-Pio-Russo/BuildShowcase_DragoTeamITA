import type { CatalogMod } from '@/lib/modCatalog';

/** Carta della mod (immagini dalla wiki ufficiale, copiate in public/mod); senza immagine, un riquadro col testo. */
export default function ModCard({ name, mod }: { name: string; mod?: CatalogMod }) {
  if (mod && !mod.noImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/mod/${mod.slug}.webp`}
        alt={mod.effect ? `${mod.name}: ${mod.effect}` : mod.name}
        loading="lazy"
        className="w-full aspect-[25/36] object-contain"
      />
    );
  }
  return (
    <div className="w-full aspect-[25/36] rounded-lg border border-base-600 bg-base-900 p-2 flex flex-col items-center justify-center text-center overflow-hidden">
      <span className="text-sm text-slate-100 break-words max-w-full">{name}</span>
      {mod?.effect && <span className="mt-1 text-[11px] leading-tight text-slate-400">{mod.effect}</span>}
    </div>
  );
}
