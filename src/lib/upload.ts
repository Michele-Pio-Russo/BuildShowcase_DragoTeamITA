import type { SupabaseClient } from '@supabase/supabase-js';

/** Carica un'immagine nel bucket pubblico "build-images" e restituisce il suo indirizzo. Se fallisce lancia l'errore. */
export async function uploadImage(supabase: SupabaseClient, file: File, prefix = ''): Promise<string> {
  const path = `${prefix}${crypto.randomUUID()}.${file.name.split('.').pop()}`;
  const { error } = await supabase.storage.from('build-images').upload(path, file);
  if (error) throw error;
  return supabase.storage.from('build-images').getPublicUrl(path).data.publicUrl;
}

/** Messaggio per un caricamento fallito: si carica prima di scrivere sul database, quindi non si è perso nulla. */
export const uploadErrorMessage = (e: unknown) =>
  `Immagine non caricata, quindi non è stato salvato nulla: ${e instanceof Error ? e.message : 'errore sconosciuto'}`;
