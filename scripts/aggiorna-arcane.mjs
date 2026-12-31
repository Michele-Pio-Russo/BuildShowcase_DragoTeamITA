// Aggiorna il catalogo delle arcane dopo una patch del gioco: node scripts/aggiorna-arcane.mjs
// Dati: github.com/WFCD/warframe-items. Immagini: wiki.warframe.com (CC BY-NC-SA), ridotte in public/arcane.
// Scarica solo le immagini che mancano: per rifarne una, eliminarla prima.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const DATA = 'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json/Arcanes.json';
const DIR = 'public/arcane';

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Effetto al grado massimo, senza i codici colore del gioco e senza righe ripetute. */
function effect(item) {
  const lines = (item.levelStats?.at(-1)?.stats ?? [])
    .flatMap((s) => s.split(/\\n|\r?\n/))
    .map((s) => s.replace(/<PRE_ATTACK>/g, '[Attack]').replace(/<[A-Z_]+>/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return [...new Set(lines)].join('\n');
}

const res = await fetch(DATA);
if (!res.ok) throw new Error(`Catalogo non scaricato: ${res.status}`);

const byName = new Map();
for (const item of await res.json()) {
  // Senza immagine sulla wiki sono arcane mai uscite; i doppioni senza effetto sono voci interne del gioco.
  if (!item.wikiaThumbnail || !item.levelStats?.length) continue;
  byName.set(item.name, item);
}
const items = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));

mkdirSync(DIR, { recursive: true });
const missing = [];
for (const item of items) {
  const file = `${DIR}/${slug(item.name)}.webp`;
  if (existsSync(file)) continue;
  const img = await fetch(item.wikiaThumbnail.split('?')[0]);
  if (!img.ok) {
    missing.push(`${item.name} (${img.status})`);
    continue;
  }
  await sharp(Buffer.from(await img.arrayBuffer()))
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 85 })
    .toFile(file);
  await new Promise((r) => setTimeout(r, 200));
}

const rows = items.map((i) => ({
  name: i.name,
  slug: slug(i.name),
  type: i.type.replace(/ Arcane$/, ''),
  effect: effect(i),
}));
writeFileSync('src/lib/arcanes.json', JSON.stringify(rows, null, 1) + '\n');
console.log(`${rows.length} arcane. Immagini non trovate: ${missing.join(', ') || 'nessuna'}`);
