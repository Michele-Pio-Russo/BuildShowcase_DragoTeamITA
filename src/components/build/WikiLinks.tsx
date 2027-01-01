import { wikiGroups } from '@/lib/wiki';
import type { Build, BuildMod } from '@/lib/types';

/** Riferimenti alla wiki ufficiale per tutto ciò che la build usa, creati da soli dai nomi. */
export default function WikiLinks({ build, mods }: { build: Build; mods: BuildMod[] }) {
  const groups = wikiGroups(build, mods);
  if (groups.length === 0) return null;

  return (
    <section className="mb-6">
      <h2 className="text-lg font-medium text-slate-100 mb-2">Sulla wiki</h2>
      <dl className="card p-4 space-y-3 text-sm">
        {groups.map((g) => (
          <div key={g.label} className="sm:flex sm:gap-3">
            <dt className="text-xs text-slate-500 sm:w-28 shrink-0 sm:pt-0.5">{g.label}</dt>
            <dd className="flex flex-wrap gap-x-4 gap-y-1.5 min-w-0">
              {g.links.map((l) => (
                <a
                  key={l.name}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-400 hover:text-accent-300 break-words min-w-0"
                >
                  {l.name}
                </a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
