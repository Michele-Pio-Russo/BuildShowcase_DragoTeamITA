'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { openImage, removeAvatar, setAvatar } from '@/lib/avatar';
import Avatar from '@/components/ui/Avatar';
import AvatarCropper from '@/components/account/AvatarCropper';
import type { Profile } from '@/lib/types';

export default function AvatarForm({ profile }: { profile: Profile }) {
  const supabase = createClient();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [picked, setPicked] = useState<ImageBitmap | null>(null);
  const closeCropper = useCallback(() => setPicked(null), []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      // Anche gli errori del database hanno `message`, ma non sono sempre istanze di Error.
      const reason = (e as { message?: string } | null)?.message;
      setError(`Foto non aggiornata: ${reason || 'errore sconosciuto'}`);
    }
    router.refresh();
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar profile={profile} className="w-20 h-20 text-3xl" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) run(async () => setPicked(await openImage(file)));
            }}
          />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-secondary">
            {busy ? 'Salvataggio…' : profile.avatar_url ? 'Cambia foto' : 'Aggiungi foto'}
          </button>
          {profile.avatar_url && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => removeAvatar(supabase, profile.id))}
              className="btn-secondary"
            >
              Togli foto
            </button>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-500">
        La vedono i membri del clan. Dopo averla scelta puoi spostarla e ingrandirla.
      </p>
      {picked && (
        <AvatarCropper
          image={picked}
          onCancel={closeCropper}
          onSave={(blob) => {
            closeCropper();
            run(async () => setAvatar(supabase, profile.id, await blob));
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
