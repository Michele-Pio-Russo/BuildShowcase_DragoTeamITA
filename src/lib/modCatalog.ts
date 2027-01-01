import data from './mods.json';

// Pesa parecchio: nel browser va caricato solo quando serve (vedi ModComposer in BuildForm).
// mods.json è generato da scripts/aggiorna-mod.mjs: non modificarlo a mano.

export interface CatalogMod {
  name: string;
  slug: string;
  group: string;
  /** «WARFRAME», «Rifle»… oppure l'oggetto a cui la mod è riservata (es. «Frost»). */
  compat: string;
  polarity: string | null;
  maxRank: number;
  /** Costo al grado 0; negativo per aure, stili e posture, che la capacità la aggiungono. */
  drain: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary' | 'riven';
  /** Bonus senza condizioni al grado massimo (vedi modStats.ts). */
  stats?: [string, number][];
  /** Ha la «variante di Follie»: nome dell'immagine in public/atragraph. */
  atragraph?: string;
  /** Adatta allo slot Exilus. */
  exilus?: boolean;
  noImage?: boolean;
  /** Effetto al grado massimo, in inglese come nel gioco. */
  effect: string;
  /** Frase che sulla carta precede l'effetto. */
  intro?: string;
  /** Numeri dell'effetto che cambiano con il grado: [posizione, valore al grado 0, al grado 1…] (vedi modRank.ts). */
  ranks?: [number, ...string[]][];
  /** [mod nel set, bonus con una sola mod]. */
  set?: [number, string];
  /** Cornice diversa da quella normale. */
  frame?: 'galvanized' | 'archon' | 'amalgam' | 'peculiar' | 'tome';
  /** Sulla carta, in 360esimi dell'altezza: inizio del testo e centro del costo; poi il colore di fondo. */
  card?: [number, number, string];
}

export const MODS = data as unknown as CatalogMod[];

const BY_NAME = new Map(MODS.map((m) => [m.name.toLowerCase(), m]));

export function findMod(name: string): CatalogMod | undefined {
  return BY_NAME.get(name.trim().toLowerCase());
}

const PRIMARY = ['primary', 'shotgun', 'kitgun'];
const SECONDARY = ['secondary', 'kitgun'];
const GROUPS_BY_CATEGORY: Record<string, string[]> = {
  warframe: ['warframe'],
  arma_primaria: PRIMARY,
  arma_secondaria: SECONDARY,
  arma_melee: ['melee'],
  arma_exalted: [...PRIMARY, ...SECONDARY, 'melee'],
  companion: ['companion'],
  arma_companion: ['claws', ...PRIMARY, ...SECONDARY, 'melee'],
  archgun: ['archgun'],
  archmelee: ['archmelee'],
  archwing: ['archwing'],
  necramech: ['necramech'],
  k_drive: ['kdrive'],
};

/** Mod proposte per uno slot. Nell'Exilus vengono prima quelle adatte, ma le altre restano selezionabili. */
export function modsForSlot(categorySlug: string | undefined, slot: string): CatalogMod[] {
  if (slot.startsWith('Aura')) return MODS.filter((m) => m.group === 'aura');
  if (slot === 'Stile') return MODS.filter((m) => m.group === 'stance');
  const groups = GROUPS_BY_CATEGORY[categorySlug ?? ''] ?? [];
  const list = MODS.filter((m) => groups.includes(m.group));
  if (slot !== 'Exilus') return list;
  return [...list.filter((m) => m.exilus), ...list.filter((m) => !m.exilus)];
}
