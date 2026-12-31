// Aggiorna il catalogo delle arcane dopo una patch del gioco: node scripts/aggiorna-arcane.mjs
// Scarica solo le immagini che mancano: per rifarne una, eliminarla prima da public/arcane.
import { mkdirSync, writeFileSync } from 'node:fs';
import { effectOf, fetchItems, inBatches, saveImage, slugOf } from './comune.mjs';

const DIR = 'public/arcane';

const byName = new Map();
for (const item of await fetchItems('Arcanes.json')) {
  // Senza immagine sulla wiki sono arcane mai uscite; i doppioni senza effetto sono voci interne del gioco.
  if (!item.wikiaThumbnail || !item.levelStats?.length) continue;
  byName.set(item.name, item);
}
const items = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));

mkdirSync(DIR, { recursive: true });
const missing = [];
await inBatches(items, async (item) => {
  const ok = await saveImage(item.wikiaThumbnail, `${DIR}/${slugOf(item.name)}.webp`, {
    width: 128,
    height: 128,
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
  if (!ok) missing.push(item.name);
});

const rows = items.map((i) => ({
  name: i.name,
  slug: slugOf(i.name),
  type: i.type.replace(/ Arcane$/, ''),
  effect: effectOf(i),
}));
writeFileSync('src/lib/arcanes.json', JSON.stringify(rows, null, 1) + '\n');
console.log(`${rows.length} arcane. Immagini non trovate: ${missing.join(', ') || 'nessuna'}`);
