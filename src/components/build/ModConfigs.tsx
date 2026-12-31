import ModCard from '@/components/build/ModCard';
import { findMod } from '@/lib/modCatalog';
import { POLARITY_LABELS, rowsToConfigs } from '@/lib/mods';
import type { BuildMod } from '@/lib/types';

/** Le configurazioni composte con le singole mod, nella scheda della build (componente server: il catalogo resta lì). */
export default function ModConfigs({ mods }: { mods: BuildMod[] }) {
  const configs = rowsToConfigs(mods);

  return (
    <div className="space-y-6">
      {configs.map((c, i) => {
        // Le chiavi numeriche di un oggetto escono sempre per prime: qui gli slot speciali vanno davanti.
        const entries = Object.entries(c.mods);
        const numeric = ([slot]: [string, unknown]) => /^\d+$/.test(slot);
        const rows = [entries.filter((e) => !numeric(e)), entries.filter(numeric)].filter((r) => r.length > 0);
        return (
          <div key={c.key}>
            {(c.name || configs.length > 1) && (
              <h3 className="text-sm text-gold-400 mb-2">{c.name || `Configurazione ${i + 1}`}</h3>
            )}
            <div className="space-y-4">
              {rows.map((row, r) => (
                <ul key={r} className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {row.map(([slot, m]) => {
                    const mod = findMod(m.name);
                    const details = [
                      m.rank !== null && `Grado ${m.rank}${mod ? `/${mod.maxRank}` : ''}`,
                      m.polarity && (POLARITY_LABELS[m.polarity] ?? m.polarity),
                    ].filter(Boolean);
                    return (
                      <li key={slot} className="min-w-0 text-center text-xs">
                        {!numeric([slot, m]) && <p className="text-gold-400 mb-1">{slot}</p>}
                        <ModCard name={m.name} mod={mod} />
                        {details.length > 0 && <p className="mt-1 text-slate-400">{details.join(' · ')}</p>}
                        {m.note && <p className="text-slate-300 break-words">{m.note}</p>}
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
