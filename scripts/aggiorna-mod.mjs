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

// Righe dell'effetto che cambiano una statistica senza condizioni -> chiave usata in src/lib/modStats.ts.
// Il resto («On Kill…», «when Aiming…») resta solo nel testo della mod.
const STATS = {
  '% Health': 'health', '% Shield Capacity': 'shield', '% Armor': 'armor', '% Energy Max': 'energy', '% Sprint Speed': 'sprint',
  '% Ability Strength': 'strength', '% Ability Duration': 'duration', '% Ability Range': 'range', '% Ability Efficiency': 'efficiency',
  '% Damage': 'damage', '% Melee Damage': 'damage', '% Impact': 'impact', '% Puncture': 'puncture', '% Slash': 'slash',
  '% Heat': 'heat', '% Cold': 'cold', '% Electricity': 'electricity', '% Toxin': 'toxin',
  '% Blast': 'blast', '% Radiation': 'radiation', '% Gas': 'gas', '% Magnetic': 'magnetic', '% Viral': 'viral', '% Corrosive': 'corrosive',
  '% Critical Chance': 'critChance', '% Critical Chance (x2 for Heavy Attacks)': 'critChance', '% Critical Damage': 'critDamage',
  '% Status Chance': 'status', '% Multishot': 'multishot', '% Magazine Capacity': 'magazine', '% Reload Speed': 'reload',
  '% Fire Rate': 'fireRate', '% Fire Rate (x2 for Bows)': 'fireRateBow', '% Attack Speed': 'fireRate', 'm Range': 'reach', ' Range': 'reach',
};

/** [[statistica, valore al grado massimo]]: ai gradi inferiori il valore cresce in proporzione. */
function statsOf(item) {
  const out = [];
  for (const block of item.levelStats?.at(-1)?.stats ?? []) {
    for (const raw of block.split(/\\n|\r?\n/)) {
      const line = raw.replace(/<[A-Z_]+>/g, '').replace(/\s+/g, ' ').trim();
      if (line.endsWith(':')) break; // quel che segue vale solo a una condizione
      const m = line.match(/^([+-]\d+(?:\.\d+)?)(.*)$/);
      const key = m && STATS[m[2]];
      if (key) out.push([key, Number(m[1])]);
    }
  }
  return out;
}

// «Variante di Follie» (Atragraph): solo estetica, vale per queste mod e per le loro versioni.
// Fonte: https://wiki.warframe.com/w/Atragraph_Mods
const ATRAGRAPH = {
  Vitality: ['Vitality', 'Archon Vitality', 'Parasitic Vitality', 'Umbral Vitality'],
  Fury: ['Fury', 'Berserker Fury', 'Primed Fury'],
  OrganShatter: ['Organ Shatter', 'Amalgam Organ Shatter'],
  TargetCracker: ['Target Cracker', 'Primed Target Cracker'],
  Serration: ['Serration', 'Amalgam Serration', 'Higasa Serration', 'Spectral Serration'],
  "Hell'sChamber": ["Hell's Chamber", 'Galvanized Hell'],
  Hellfire: ['Hellfire'],
  BarrelDiffusion: ['Barrel Diffusion', 'Amalgam Barrel Diffusion', 'Galvanized Diffusion'],
  AnimalInstinct: ['Animal Instinct', 'Primed Animal Instinct'],
  Streamline: ['Streamline'],
  BloodForge: ['Blood Forge'],
  DreadWard: ['Dread Ward'],
  ReactiveStorm: ['Reactive Storm'],
  SavageSilence: ['Savage Silence'],
  SeekingShuriken: ['Seeking Shuriken'],
  SmokeShadow: ['Smoke Shadow'],
};
const atragraphOf = new Map(
  Object.entries(ATRAGRAPH).flatMap(([art, names]) => names.map((n) => [n, slugOf(art)]))
);

mkdirSync(DIR, { recursive: true });
mkdirSync('public/atragraph', { recursive: true });
await inBatches(Object.keys(ATRAGRAPH), async (art) => {
  const url = `https://wiki.warframe.com/images/Atragraph${encodeURIComponent(art).replace(/'/g, '%27')}_Opaque.png`;
  if (!(await saveImage(url, `public/atragraph/${slugOf(art)}.webp`, { width: 256 }))) console.log(`Manca ${url}`);
});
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
  // Costo al grado 0; negativo per aure e stili, che la capacità la aggiungono.
  drain: i.baseDrain ?? 0,
  rarity: /Riven/.test(i.type) ? 'riven' : (i.rarity ?? 'Common').toLowerCase(),
  ...(statsOf(i).length ? { stats: statsOf(i) } : {}),
  ...(atragraphOf.has(i.name) ? { atragraph: atragraphOf.get(i.name) } : {}),
  ...(i.isUtility || i.isExilus ? { exilus: true } : {}),
  ...(missing.has(i.name) ? { noImage: true } : {}),
  effect: effectOf(i),
}));
writeFileSync('src/lib/mods.json', '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
for (const n of atragraphOf.keys()) if (!byName.has(n)) console.log(`Atragraph non trovata nel catalogo: ${n}`);
console.log(`${rows.length} mod. Senza immagine (${missing.size}): ${[...missing].join(', ') || 'nessuna'}`);
