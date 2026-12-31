import { CUSTOM_EFFECT, parseShards, type ShardColor } from '@/lib/archonShards';

// Immagini dalla wiki ufficiale (wiki.warframe.com), ridotte e copiate in public/shards.
export function ShardIcon({ color, tauforged }: { color: ShardColor; tauforged: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/shards/${color.toLowerCase()}${tauforged ? '-tauforged' : ''}.webp`}
      alt={`${tauforged ? 'Tauforged ' : ''}${color}`}
      width={40}
      height={40}
      className="w-10 h-10 object-contain shrink-0"
    />
  );
}

/** Le Archon Shards salvate come testo, con l'immagine accanto a ogni voce riconosciuta. */
export default function ArchonShards({ value }: { value: string }) {
  return (
    <div className="col-span-full">
      <p className="text-xs text-slate-500 mb-1">Archon Shards</p>
      <ul className="space-y-1">
        {parseShards(value).map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-slate-200">
            {s.raw !== undefined ? (
              <span className="break-words">{s.raw}</span>
            ) : (
              <>
                <ShardIcon color={s.color} tauforged={s.tauforged} />
                <span>
                  {s.quantity !== '1' && `${s.quantity}x `}
                  {s.tauforged && 'Tauforged '}
                  {s.color} — {s.effect === CUSTOM_EFFECT ? s.customEffect : s.effect}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
