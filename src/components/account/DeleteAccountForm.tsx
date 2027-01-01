'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { deleteAvatarFile } from '@/lib/avatar';

export default function DeleteAccountForm({ email }: { email: string }) {
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setPassword('');
    setUnderstood(false);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Il database accetta l'eliminazione solo subito dopo un accesso con password.
    const { data: login, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) {
      setError(
        loginError.code === 'invalid_credentials'
          ? 'Password non corretta.'
          : 'Non riesco a verificare la password. Riprova tra poco.'
      );
      setLoading(false);
      return;
    }

    const { error: deleteError } = await supabase.rpc('delete_own_account');
    if (deleteError) {
      // P0001: messaggi scritti da noi nella funzione del database
      setError(
        deleteError.code === 'P0001'
          ? deleteError.message
          : "Non è stato possibile eliminare l'account. Riprova o scrivi a dragoteamita@gmail.com."
      );
      setLoading(false);
      return;
    }

    // Il database non può eliminare i file: la foto si toglie qui, con l'accesso ancora valido.
    await deleteAvatarFile(supabase, login.user.id).catch(() => {});

    // L'account non esiste più: resta solo da togliere la sessione da questo browser.
    await supabase.auth.signOut({ scope: 'local' });
    window.location.assign('/login');
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-secondary !text-red-400 hover:!bg-red-900/30"
      >
        Elimina il mio account
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}
      <div>
        <label htmlFor="password" className="block text-sm text-slate-300 mb-1">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          className="input-base"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <label className="flex items-start gap-2 text-sm text-slate-300">
        <input
          type="checkbox"
          required
          className="mt-1"
          checked={understood}
          onChange={(e) => setUnderstood(e.target.checked)}
        />
        Ho capito che l&apos;eliminazione è definitiva e non si può annullare.
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={loading || !understood || !password}
          className="btn-secondary !bg-red-900/60 !border-red-700 hover:!bg-red-800/60 disabled:opacity-50"
        >
          {loading ? 'Eliminazione…' : 'Elimina definitivamente'}
        </button>
        <button type="button" onClick={close} disabled={loading} className="btn-secondary">
          Annulla
        </button>
      </div>
    </form>
  );
}
