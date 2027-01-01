'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/** Pulsante "Elimina" con conferma, per build e loadout. Chi può eliminare lo decide la RLS. */
export default function DeleteButton({
  table,
  id,
  title,
  returnTo,
}: {
  table: 'builds' | 'loadouts';
  id: string;
  title: string;
  returnTo: string;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const { error: deleteError } = await supabase.from(table).delete().eq('id', id);

    if (deleteError) {
      setError(`Errore durante l'eliminazione: ${deleteError.message}`);
      setLoading(false);
      return;
    }

    router.push(returnTo);
    router.refresh();
  }

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-red-400">Eliminare &quot;{title}&quot;?</span>
        <button
          onClick={handleDelete}
          disabled={loading}
          className="btn-secondary !bg-red-900/60 !border-red-700 hover:!bg-red-800/60"
        >
          {loading ? 'Eliminazione…' : 'Conferma'}
        </button>
        <button
          onClick={() => setConfirming(false)}
          disabled={loading}
          className="btn-secondary"
        >
          Annulla
        </button>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="btn-secondary !text-red-400 hover:!bg-red-900/30"
    >
      Elimina
    </button>
  );
}
