'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { createClient } from '@/lib/supabase/client';

type ReportStatus = 'aperta' | 'archiviata';
type MiniUser = { username: string };

interface Report {
  id: string;
  comment_id: string;
  reason: string | null;
  status: ReportStatus;
  created_at: string;
  reporter: MiniUser | null;
  comment: {
    content: string;
    author: MiniUser | null;
    build: { id: string; title: string } | null;
    loadout: { id: string; title: string } | null;
  } | null;
}

// I vincoli dopo "!" sono obbligatori: senza, PostgREST segnala un embed ambiguo.
const REPORT_SELECT = `
  id, comment_id, reason, status, created_at,
  reporter:profiles!comment_reports_reporter_id_fkey(username),
  comment:comments!comment_reports_comment_id_fkey(
    content,
    author:profiles!comments_author_id_fkey(username),
    build:builds!comments_build_id_fkey(id, title),
    loadout:loadouts!comments_loadout_id_fkey(id, title)
  )
`;

const date = (iso: string) => new Date(iso).toLocaleDateString('it-IT');

export default function AdminReportsClient() {
  const supabase = createClient();
  const [reports, setReports] = useState<Report[]>([]);
  const [tab, setTab] = useState<ReportStatus>('aperta');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from('comment_reports')
      .select(REPORT_SELECT)
      .order('created_at', { ascending: false })
      .limit(300);
    if (error) setError('Impossibile caricare le segnalazioni: ' + error.message);
    else setReports(data as unknown as Report[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // Un'azione bloccata dalla RLS risponde senza errore ma con 0 righe: per questo si usa select('id').
  async function run(
    action: () => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>
  ) {
    setBusy(true);
    setError(null);
    const { data, error } = await action();
    if (error) setError('Operazione non riuscita: ' + error.message);
    else if (!data?.length) setError('Operazione non riuscita: nessuna riga modificata.');
    await load();
    setBusy(false);
  }

  function setStatus(ids: string[], status: ReportStatus) {
    run(() => supabase.from('comment_reports').update({ status }).in('id', ids).select('id'));
  }

  function deleteReports(ids: string[]) {
    if (!confirm('Eliminare queste segnalazioni? Il commento resta.')) return;
    run(() => supabase.from('comment_reports').delete().in('id', ids).select('id'));
  }

  function deleteComment(commentId: string) {
    if (!confirm('Eliminare il commento segnalato? Non si può annullare.')) return;
    run(() => supabase.from('comments').delete().eq('id', commentId).select('id'));
  }

  if (loading) return <p className="text-sm text-slate-500">Caricamento…</p>;

  // Una scheda per commento, con tutte le segnalazioni dello stato scelto.
  const groups = new Map<string, Report[]>();
  for (const r of reports) {
    if (r.status !== tab) continue;
    groups.set(r.comment_id, [...(groups.get(r.comment_id) ?? []), r]);
  }

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {(['aperta', 'archiviata'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={clsx('!px-3 !py-1.5 text-xs', tab === s ? 'btn-primary' : 'btn-secondary')}
          >
            {s === 'aperta' ? 'Aperte' : 'Archiviate'} (
            {new Set(reports.filter((r) => r.status === s).map((r) => r.comment_id)).size})
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}

      {groups.size === 0 ? (
        <p className="text-sm text-slate-500">
          {tab === 'aperta' ? 'Nessuna segnalazione aperta.' : 'Nessuna segnalazione archiviata.'}
        </p>
      ) : (
        <div className="space-y-3">
          {Array.from(groups, ([commentId, rows]) => {
            const comment = rows[0].comment;
            const ids = rows.map((r) => r.id);
            const target = comment?.build
              ? { href: `/build/${comment.build.id}`, title: comment.build.title }
              : comment?.loadout
                ? { href: `/loadout/${comment.loadout.id}`, title: comment.loadout.title }
                : null;

            return (
              <article key={commentId} className="card p-4">
                <p className="text-xs text-slate-500 mb-1">
                  Commento di {comment?.author?.username ?? '—'}
                  {target && (
                    <>
                      {' su '}
                      <Link href={target.href} className="text-accent-400 hover:text-accent-300">
                        {target.title}
                      </Link>
                    </>
                  )}
                </p>
                <p className="text-sm text-slate-200 whitespace-pre-wrap break-words mb-3">
                  {comment?.content ?? 'Commento non disponibile.'}
                </p>

                <ul className="border-t border-base-700 pt-2 mb-3 space-y-1 text-xs text-slate-400">
                  {rows.map((r) => (
                    <li key={r.id} className="break-words">
                      {r.reporter?.username ?? '—'} · {date(r.created_at)}
                      {r.reason && <>: {r.reason}</>}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={busy}
                    onClick={() => setStatus(ids, tab === 'aperta' ? 'archiviata' : 'aperta')}
                    className="btn-secondary !px-3 !py-1.5 text-xs disabled:opacity-50"
                  >
                    {tab === 'aperta' ? 'Archivia' : 'Riapri'}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => deleteReports(ids)}
                    className="btn-secondary !px-3 !py-1.5 text-xs disabled:opacity-50"
                  >
                    Elimina segnalazioni
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => deleteComment(commentId)}
                    className="text-xs text-slate-500 hover:text-red-400 px-2 disabled:opacity-50"
                  >
                    Elimina commento
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
