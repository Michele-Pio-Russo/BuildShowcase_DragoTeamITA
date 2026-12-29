import { CHANGELOG } from '@/lib/changelog';

export default function ChangelogPage() {
  return (
    <div id="changelog" className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8">
      <h1 className="text-2xl font-semibold text-slate-100 mb-6">Novità</h1>
      <div className="space-y-4">
        {CHANGELOG.map((release) => (
          <section key={release.version} className="card p-4">
            <h2 className="text-lg font-medium text-slate-100">Versione {release.version}</h2>
            <p className="text-xs text-slate-500 mb-3">
              {new Date(release.date).toLocaleDateString('it-IT', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">
              {release.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
