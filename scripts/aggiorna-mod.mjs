// Aggiorna il catalogo delle mod dopo una patch del gioco: node scripts/aggiorna-mod.mjs
// Scarica solo le immagini che mancano: per rifarne una, eliminarla prima da public/mod.
import { mkdirSync, writeFileSync } from 'node:fs';
import { effectOf, fetchItems, inBatches, saveImage, slugOf } from './comune.mjs';

const DIR = 'public/mod';

// Tipi del catalogo che servono al compositore -> gruppo usato in src/lib/mods.ts.
// Restano fuori Focus, Parazon, Plexus, Tektolyst e i nuclei di trasmutazione.
const GROUPS = {
  'Warframe Mod': 'warframe',
  'Peculiar Mod': 'warframe',
  'Primary Mod': 'primary',
  'Rifle Riven Mod': 'primary',
  'Shotgun Mod': 'shotgun',
  'Shotgun Riven Mod': 'shotgun',
  'Secondary Mod': 'secondary',
  'Pistol Riven Mod': 'secondary',
  'Kitgun Riven Mod': 'kitgun',
  'Melee Mod': 'melee',
  'Melee Riven Mod': 'melee',
  'Zaw Riven Mod': 'melee',
  'Stance Mod': 'stance',
  'Companion Mod': 'companion',
  'Posture Mod': 'claws',
  'Companion Weapon Riven Mod': 'claws',
  'Arch-Gun Mod': 'archgun',
  'Arch-Gun Riven Mod': 'archgun',
  'Arch-Melee Mod': 'archmelee',
  'Archwing Mod': 'archwing',
  'Necramech Mod': 'necramech',
  'K-Drive Mod': 'kdrive',
};

function groupOf(item) {
  if (item.compatName === 'AURA') return 'aura';
  if (item.type === 'Companion Mod' && item.compatName === 'Claws') return 'claws';
  return GROUPS[item.type];
}

// Dello stesso nome esistono varianti interne (Flawed, Beginner, Intermediate, Expert): si tiene quella normale.
const variant = (item) =>
  /Beginner/.test(item.uniqueName) ? 3 : /Intermediate/.test(item.uniqueName) ? 2 : /Expert/.test(item.uniqueName) ? 1 : 0;

const byName = new Map();
for (const item of await fetchItems('Mods.json')) {
  if (!groupOf(item)) continue;
  const old = byName.get(item.name);
  if (!old || variant(item) < variant(old)) byName.set(item.name, item);
}
const items = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));

mkdirSync(DIR, { recursive: true });
const missing = new Set();
await inBatches(items, async (item) => {
  const file = `${DIR}/${slugOf(item.name)}.webp`;
  const size = { height: 360, withoutEnlargement: true };
  // Ad alcune mod il catalogo non dà l'immagine: il nome del file sulla wiki è quello della mod.
  const guess = `https://wiki.warframe.com/images/${item.name.replace(/[^A-Za-z0-9]/g, '')}Mod.png`;
  const urls = [item.wikiaThumbnail, guess].filter((u) => u && !/Flawed/.test(u));
  for (const url of urls) if (await saveImage(url, file, size)) return;
  missing.add(item.name);
});

const rows = items.map((i) => ({
  name: i.name,
  slug: slugOf(i.name),
  group: groupOf(i),
  // «WARFRAME», «Rifle»… oppure l'oggetto a cui è riservata (es. «Frost»)
  compat: (i.compatName ?? '').trim(),
  polarity: i.polarity ?? null,
  maxRank: /Riven/.test(i.type) ? 8 : (i.fusionLimit ?? 0),
  ...(i.isUtility || i.isExilus ? { exilus: true } : {}),
  ...(missing.has(i.name) ? { noImage: true } : {}),
  effect: effectOf(i),
}));
writeFileSync('src/lib/mods.json', '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${rows.length} mod. Senza immagine (${missing.size}): ${[...missing].join(', ') || 'nessuna'}`);
