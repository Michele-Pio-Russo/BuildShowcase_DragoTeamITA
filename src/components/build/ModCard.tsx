import type { CatalogMod } from '@/lib/modCatalog';
import type { SlotCost } from '@/lib/modStats';

// Immagini dalla wiki ufficiale, copiate in public/mod, public/atragraph e public/polarita.

const FRAMES: Record<string, { light: string; dark: string; text: string }> = {
  common: { light: '#d8a07a', dark: '#6d4229', text: '#f0d2bd' },
  uncommon: { light: '#dfe5ee', dark: '#6b7686', text: '#e8edf4' },
  rare: { light: '#f0d488', dark: '#8a6722', text: '#f7e7b6' },
  legendary: { light: '#ffffff', dark: '#93aabd', text: '#ffffff' },
  riven: { light: '#c9a5ff', dark: '#5a3a92', text: '#e6d5ff' },
};

export function PolarityIcon({ polarity, className = 'w-4 h-4' }: { polarity: string; className?: string }) {
  const url = `url(/polarita/${polarity}.${polarity === 'universal' ? 'webp' : 'svg'})`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ mask: `${url} center / contain no-repeat`, WebkitMask: `${url} center / contain no-repeat` }}
    />
  );
}

/** Mod chiusa, come nella schermata di potenziamento del gioco: illustrazione, nome, costo e grado. */
export function ModTile({
  name,
  mod,
  rank,
  cost,
  atragraph = false,
}: {
  name: string;
  mod?: CatalogMod;
  rank?: number;
  cost?: SlotCost;
  atragraph?: boolean;
}) {
  const frame = FRAMES[mod?.rarity ?? 'common'];
  const art = atragraph && mod?.atragraph;
  const costColor = !cost || cost.match === null ? frame.text : cost.match ? '#5ee06b' : '#ff6b6b';
  return (
    <span className="relative block w-full aspect-[2/1]">
      <span className="absolute inset-x-[2%] top-[5%] bottom-[16%] overflow-hidden rounded-b-[12%_30%] bg-base-900">
        {art ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/atragraph/${mod.atragraph}.webp`}
            alt=""
            loading="lazy"
            className="absolute inset-x-0 w-full max-w-none top-[-18%]"
          />
        ) : (
          mod &&
          !mod.noImage && (
            // La carta intera, spostata in modo che si veda solo l'illustrazione.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/mod/${mod.slug}.webp`}
              alt=""
              loading="lazy"
              className="absolute max-w-none w-[113%] left-[-6.5%] top-[-46%]"
            />
          )
        )}
        <span className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/45 to-black/70" />
      </span>
      <svg
        aria-hidden
        viewBox="0 0 200 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <path
          d="M4 72 V10 L9 5 H76 L81 2 H119 L124 5 H191 L196 10 V72"
          fill="none"
          stroke={frame.light}
          strokeWidth="1.6"
        />
        <path
          d="M1 60 L5 66 Q9 80 26 81 H70 L76 84 H124 L130 81 H174 Q191 80 195 66 L199 60 V78 L186 90 H14 L1 78 Z"
          fill={frame.dark}
          stroke={frame.light}
          strokeWidth="1.4"
        />
        <path d="M22 86 H178" stroke={frame.light} strokeWidth="1.2" opacity=".7" />
        <path d="M30 90 L36 98 H164 L170 90" fill="#0b0d14" stroke={frame.dark} strokeWidth="1" />
      </svg>
      {mod && rank !== undefined && mod.maxRank > 0 && (
        <span className="absolute inset-x-0 bottom-[3%] flex justify-center gap-[1.5%]">
          {Array.from({ length: mod.maxRank }, (_, i) => (
            <span
              key={i}
              className={`w-1 h-1 rounded-full ${
                i < rank ? 'bg-sky-300 shadow-[0_0_3px_#7dd3fc]' : 'bg-slate-700'
              }`}
            />
          ))}
        </span>
      )}
      {cost && (
        <span
          className="absolute right-[2%] top-[9%] flex items-center gap-0.5 bg-black/75 pl-2 pr-1 py-px text-[11px] sm:text-xs font-semibold leading-none [clip-path:polygon(8px_0,100%_0,100%_100%,8px_100%,0_50%)]"
          style={{ color: costColor }}
        >
          {cost.gives && '↑'}
          {cost.value}
          {mod?.polarity && <PolarityIcon polarity={mod.polarity} className="w-3.5 h-3.5" />}
        </span>
      )}
      <span
        className="absolute inset-x-[6%] top-[26%] bottom-[22%] flex items-center justify-center text-center text-xs sm:text-sm font-medium leading-tight [text-shadow:0_1px_3px_#000,0_0_6px_#000]"
        style={{ color: frame.text }}
      >
        <span className="line-clamp-2 break-words max-w-full">{name}</span>
      </span>
    </span>
  );
}

/** Mod aperta: la carta intera; la variante Atragraph e le mod senza immagine sono composte qui. */
export default function ModCard({
  name,
  mod,
  atragraph = false,
}: {
  name: string;
  mod?: CatalogMod;
  atragraph?: boolean;
}) {
  const art = atragraph && mod?.atragraph;
  if (mod && !mod.noImage && !art) {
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
  const frame = FRAMES[mod?.rarity ?? 'common'];
  return (
    <div
      className={`w-full rounded-lg border-2 bg-base-900 flex flex-col text-center overflow-hidden ${art ? '' : 'aspect-[25/36]'}`}
      style={{ borderColor: frame.light, boxShadow: art ? `0 0 14px ${frame.light}55` : undefined }}
    >
      {art && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/atragraph/${mod.atragraph}.webp`}
          alt=""
          className="w-full aspect-square object-contain"
        />
      )}
      <div className="flex-1 flex flex-col items-center justify-center p-2">
        <span className="text-sm break-words max-w-full" style={{ color: frame.text }}>
          {name}
        </span>
        {mod?.effect && (
          <span className="mt-1 text-[11px] leading-tight text-slate-300 whitespace-pre-line">
            {mod.effect}
          </span>
        )}
      </div>
    </div>
  );
}
