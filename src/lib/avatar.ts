import type { SupabaseClient } from '@supabase/supabase-js';

// Bucket «avatars» (migrazione 0026): un solo file per persona, sostituito a ogni cambio.
const BUCKET = 'avatars';
const MAX_SIDE = 256;
const pathOf = (userId: string) => `${userId}/avatar`;

/** Rimpicciolisce senza ritagliare. Ridisegnandola si perdono anche i dati nascosti della foto, come la posizione. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('questo formato non si può leggere, usa JPG, PNG o WebP');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  // Dove WebP non è supportato il browser produce un PNG.
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
  if (!blob) throw new Error('immagine non leggibile');
  return blob;
}

async function saveUrl(supabase: SupabaseClient, userId: string, url: string | null) {
  // select('id'): un'azione bloccata dalla RLS risponde senza errore con 0 righe
  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: url })
    .eq('id', userId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('profilo non modificato');
}

export async function setAvatar(supabase: SupabaseClient, userId: string, file: File) {
  const blob = await shrink(file);
  const storage = supabase.storage.from(BUCKET);
  const { error } = await storage.upload(pathOf(userId), blob, { contentType: blob.type, upsert: true });
  if (error) throw error;
  // Il file ha sempre lo stesso nome: il numero fa scaricare la foto nuova invece di quella in cache.
  await saveUrl(supabase, userId, `${storage.getPublicUrl(pathOf(userId)).data.publicUrl}?v=${Date.now()}`);
}

export async function removeAvatar(supabase: SupabaseClient, userId: string) {
  await saveUrl(supabase, userId, null);
  await deleteAvatarFile(supabase, userId);
}

/** Solo il file: l'indirizzo pubblico smette di funzionare. */
export async function deleteAvatarFile(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase.storage.from(BUCKET).remove([pathOf(userId)]);
  if (error) throw error;
}
