import type { SupabaseClient } from '@supabase/supabase-js';

// Bucket «avatars» (migrazione 0026): un solo file per persona, sostituito a ogni cambio.
const BUCKET = 'avatars';
export const AVATAR_SIDE = 512;
// limite del bucket (migrazione 0026)
const MAX_BYTES = 524288;
const pathOf = (userId: string) => `${userId}/avatar`;

/** Come sta la foto nel riquadro: ingrandimento e distanza del suo centro da quello del riquadro. */
export interface Crop {
  scale: number;
  x: number;
  y: number;
}

export function openImage(file: File) {
  return createImageBitmap(file).catch(() => {
    throw new Error('questo formato non si può leggere, usa JPG, PNG o WebP');
  });
}

/** Una foto più grande del riquadro lo copre sempre; una più piccola resta tutta dentro. */
export function clampCrop(image: ImageBitmap, { scale, x, y }: Crop): Crop {
  const limit = (side: number, v: number) => {
    const m = Math.abs(side * scale - AVATAR_SIDE) / 2;
    return Math.min(m, Math.max(-m, v));
  };
  return { scale, x: limit(image.width, x), y: limit(image.height, y) };
}

export function drawCrop(canvas: HTMLCanvasElement, image: ImageBitmap, { scale, x, y }: Crop) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
  ctx.imageSmoothingQuality = 'high';
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.drawImage(image, (AVATAR_SIDE - w) / 2 + x, (AVATAR_SIDE - h) / 2 + y, w, h);
}

/** Il file si crea dal riquadro ridisegnato, quindi senza i dati nascosti della foto, come la posizione. */
export async function toAvatarBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  let blob = await encode('image/webp');
  // Dove WebP non è supportato il browser produce un PNG, che può superare il limite.
  if (blob && blob.size > MAX_BYTES) blob = await encode('image/jpeg');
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

export async function setAvatar(supabase: SupabaseClient, userId: string, blob: Blob) {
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
