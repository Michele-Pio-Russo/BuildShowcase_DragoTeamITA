import Link from 'next/link';
import type { Build } from '@/lib/types';

/** Elemento di un loadout: collegamento alla build, oppure solo il nome se non ce n'è una. */
export default function LinkedBuild({
  build,
  name,
  loadoutId,
}: {
  build: Build | null | undefined;
  name: string | null;
  loadoutId: string;
}) {
  if (!build) {
    return (
      <div className="card p-4">
        <p className="text-sm text-slate-100">{name}</p>
      </div>
    );
  }
  return (
    <Link
      href={`/build/${build.id}?fromLoadout=${loadoutId}`}
      className="card px-4 py-3 flex items-center justify-between hover:border-accent-500/40 transition-colors"
    >
      <div>
        <p className="text-sm text-slate-100">{build.title}</p>
        <p className="text-xs text-slate-500">{build.item_name}</p>
      </div>
      <span className="text-xs text-accent-400">Vedi build →</span>
    </Link>
  );
}
