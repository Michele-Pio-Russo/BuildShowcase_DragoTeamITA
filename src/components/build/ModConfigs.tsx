import { ArcaneIcon } from '@/components/build/Arcanes';
import { PolarityIcon } from '@/components/build/ModCard';
import ModLayout from '@/components/build/ModLayout';
import ModSummary from '@/components/build/ModSummary';
import ModTileButton from '@/components/build/ModTileButton';
import { findArcanes } from '@/lib/arcanes';
import { findMod } from '@/lib/modCatalog';
import { rankOf, slotCost, summarize } from '@/lib/modStats';
import { POLARITY_LABELS, getModSlots, rowsToConfigs, visibleSlots } from '@/lib/mods';
import type { BuildMod } from '@/lib/types';

/** Le configurazioni composte con le singole mod, nella scheda della build (componente server: i cataloghi restano lì). */
export default function ModConfigs({
  mods,
  categorySlug,
  itemName,
  reactor,
  arcane,
}: {
  mods: BuildMod[];
  categorySlug: string | undefined;
  itemName: string;
  reactor: boolean;
  arcane: string | null;
}) {
  const configs = rowsToConfigs(mods);
  const slots = getModSlots(categorySlug, itemName) ?? { special: [], count: 0 };
  const arcanes = arcane ? findArcanes(arcane).found : [];

  return (
    <div className="space-y-8">
      {configs.map((c, i) => {
        const shown = visibleSlots(slots, c);
        const tile = (slot: string) => {
          const m = c.mods[slot];
          if (!m) {
            return (
              <div key={slot} className="pt-6">
                <div className="aspect-[2/1] rounded-lg border border-dashed border-base-700" />
              </div>
            );
          }
          const mod = findMod(m.name);
          const rank = mod ? rankOf(m, mod) : undefined;
          return (
            <div key={slot} className="min-w-0">
              <p className="h-6 flex items-center justify-center gap-1.5 text-[11px] text-gold-400">
                {!/^\d+$/.test(slot) && slot}
                {m.polarity && (
                  <span
                    title={`Polarità ${POLARITY_LABELS[m.polarity] ?? m.polarity}`}
                    className="flex text-slate-200"
                  >
                    <PolarityIcon polarity={m.polarity} />
                  </span>
                )}
              </p>
              <ModTileButton
                name={m.name}
                mod={mod}
                rank={rank}
                cost={mod && rank !== undefined ? slotCost(mod, rank, m.polarity) : undefined}
                atragraph={m.atragraph}
                note={m.note}
              />
              {m.note && <p className="mt-1 text-center text-xs text-slate-300 break-words">{m.note}</p>}
            </div>
          );
        };
        return (
          <div key={c.key}>
            {(c.name || configs.length > 1) && (
              <h3 className="text-sm text-gold-400 mb-2">{c.name || `Configurazione ${i + 1}`}</h3>
            )}
            <ModLayout
              summary={
                <ModSummary
                  summary={summarize(c, { categorySlug, itemName, reactor })}
                  categorySlug={categorySlug}
                  reactor={reactor}
                />
              }
              special={shown.special.filter((s) => c.mods[s]).map(tile)}
              normal={shown.normal.map(tile)}
              footer={
                arcanes.length > 0 && (
                  <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-slate-300">
                    {arcanes.map((a) => (
                      <li key={a.slug} className="flex flex-col items-center">
                        <ArcaneIcon arcane={a} />
                        {a.name}
                      </li>
                    ))}
                  </ul>
                )
              }
            />
          </div>
        );
      })}
    </div>
  );
}
