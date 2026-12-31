import type { ConfigSummary } from '@/lib/modStats';

/** Colonna laterale come nel gioco: capacità, reattore e statistiche con le mod montate. */
export default function ModSummary({
  summary,
  categorySlug,
  reactor,
  onReactorChange,
}: {
  summary: ConfigSummary;
  categorySlug: string | undefined;
  reactor: boolean;
  /** Se manca, il reattore si vede e basta. */
  onReactorChange?: (value: boolean) => void;
}) {
  const { capacity, item, rows } = summary;
  const left = capacity.total - capacity.used;
  const isWeapon = /^arma_|^archgun$|^archmelee$/.test(categorySlug ?? '');
  const reactorName = isWeapon ? 'Catalizzatore Orokin' : 'Reattore Orokin';

  return (
    <div className="rounded-lg border border-base-600 bg-base-900/70 p-3 text-sm space-y-3">
      <div>
        <div className="flex items-baseline justify-between">
          <span className="text-slate-400">Capacità</span>
          <span className={left < 0 ? 'text-red-400 font-semibold' : 'text-slate-100 font-semibold'}>
            {left} / {capacity.total}
          </span>
        </div>
        <div className="mt-1 h-1.5 rounded bg-base-700 overflow-hidden">
          <div
            className={`h-full ${left < 0 ? 'bg-red-500' : 'bg-sky-400'}`}
            style={{
              width: `${capacity.total ? Math.min(100, (capacity.used / capacity.total) * 100) : 0}%`,
            }}
          />
        </div>
        {left < 0 && <p className="mt-1 text-xs text-red-400">Mancano {-left} punti.</p>}
        {capacity.unknown > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            {capacity.unknown === 1
              ? 'Una mod scritta a mano non è contata.'
              : `${capacity.unknown} mod scritte a mano non sono contate.`}
          </p>
        )}
      </div>

      {onReactorChange ? (
        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={reactor}
            onChange={(e) => onReactorChange(e.target.checked)}
            className="accent-accent-500"
          />
          {reactorName}
        </label>
      ) : (
        <p className="text-slate-300">
          {reactorName}: {reactor ? 'sì' : 'no'}
        </p>
      )}

      {rows.length > 0 && (
        <dl className="space-y-1 border-t border-base-700 pt-3">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-2">
              <dt className="text-slate-400">{r.label}</dt>
              <dd
                className={
                  r.trend === 'up'
                    ? 'text-emerald-400'
                    : r.trend === 'down'
                      ? 'text-red-400'
                      : 'text-slate-200'
                }
              >
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-[11px] leading-snug text-slate-500">
        {item
          ? `${item} al grado massimo.`
          : 'Oggetto non riconosciuto dal nome: vedi solo i bonus delle mod.'}{' '}
        Esclusi effetti a condizione, arcane, shard e Riven.
      </p>
    </div>
  );
}
