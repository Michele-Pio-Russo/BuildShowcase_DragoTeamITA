'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Avatar from '@/components/ui/Avatar';
import type { Comment } from '@/lib/types';

type Props = ({ buildId: string; loadoutId?: never } | { buildId?: never; loadoutId: string }) & {
  /** Un admin può eliminare i commenti di tutti (lo verifica la RLS). */
  isAdmin: boolean;
};

export default function CommentSection(props: Props) {
  const supabase = createClient();
  const column = 'buildId' in props && props.buildId ? 'build_id' : 'loadout_id';
  const targetId = ('buildId' in props ? props.buildId : props.loadoutId) as string;

  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  async function load() {
    const { data, error: loadError } = await supabase
      .from('comments')
      .select('*, author:profiles!comments_author_id_fkey(*)')
      .eq(column, targetId)
      .order('created_at', { ascending: true });
    // Se la rilettura fallisce restano i commenti già a schermo.
    if (!loadError) setComments((data as Comment[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, [targetId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || !currentUserId) return;
    setPosting(true);
    setError(null);
    const { error: insertError } = await supabase.from('comments').insert({
      [column]: targetId,
      author_id: currentUserId,
      content: content.trim(),
    });
    if (insertError) {
      setError('Commento non inviato. Riprova.');
    } else {
      setContent('');
      await load();
    }
    setPosting(false);
  }

  async function handleDelete({ id, author_id, author }: Comment) {
    if (author_id !== currentUserId && !confirm(`Eliminare il commento di ${author?.username ?? 'un altro utente'}?`)) return;
    setError(null);
    // select('id'): un'azione bloccata dalla RLS risponde senza errore con 0 righe
    const { data, error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', id)
      .select('id');
    if (deleteError || !data?.length) setError('Commento non eliminato. Ricarica la pagina e riprova.');
    await load();
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-medium text-slate-100 mb-3">
        Commenti {comments.length > 0 && `(${comments.length})`}
      </h2>

      <form onSubmit={handleSubmit} className="mb-5 flex gap-2">
        <input
          className="input-base"
          placeholder="Scrivi un commento, una domanda o un suggerimento…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={1000}
        />
        <button type="submit" disabled={posting || !content.trim()} className="btn-primary shrink-0">
          Invia
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-red-400 mb-4">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Caricamento commenti…</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-500">Nessun commento ancora. Sii il primo!</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="card px-4 py-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="flex items-center gap-2 min-w-0 text-sm font-medium text-slate-200">
                  <Avatar profile={c.author} className="w-7 h-7 text-xs" />
                  <span className="truncate">{c.author?.username}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {new Date(c.created_at).toLocaleDateString('it-IT')}
                  </span>
                  {(props.isAdmin || c.author_id === currentUserId) && (
                    <button
                      onClick={() => handleDelete(c)}
                      className="text-xs text-slate-500 hover:text-red-400"
                    >
                      Elimina
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
