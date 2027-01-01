// Parti comuni agli script che aggiornano i cataloghi del gioco (arcane e mod).
// Dati: github.com/WFCD/warframe-items. Immagini: wiki.warframe.com (CC BY-NC-SA).
import { existsSync } from 'node:fs';
import sharp from 'sharp';

export async function fetchItems(file) {
  const res = await fetch(`https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json/${file}`);
  if (!res.ok) throw new Error(`Catalogo ${file} non scaricato: ${res.status}`);
  return res.json();
}

export const slugOf = (name) =>
  name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Effetto al grado massimo, senza i codici colore del gioco e senza righe ripetute. */
export const effectOf = (item) => cleanText(item.levelStats?.at(-1)?.stats);

export function cleanText(blocks = []) {
  const lines = blocks
    .flatMap((s) => s.split(/\\n|\r?\n/))
    .map((s) => s.replace(/<PRE_ATTACK>/g, '[Attack]').replace(/<[A-Z_]+>/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return [...new Set(lines)].join('\n');
}

/** Scarica e riduce un'immagine, se manca. Restituisce false se la wiki non ce l'ha. */
export async function saveImage(url, file, resize) {
  if (existsSync(file)) return true;
  const res = await fetch(url.split('?')[0]);
  if (!res.ok) return false;
  await sharp(Buffer.from(await res.arrayBuffer())).resize(resize).webp({ quality: 80 }).toFile(file);
  return true;
}

/** Esegue `job` su tutti gli elementi, pochi alla volta per non pesare sulla wiki. */
export async function inBatches(items, job, size = 6) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(job));
}
