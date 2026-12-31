import type { BuildMod } from './types';

/**
 * Configurazioni mod composte con le singole mod (tabella build_mods).
 * Il catalogo è a parte (modCatalog.ts) perché è pesante: qui non va importato.
 */

export const POLARITY_LABELS: Record<string, string> = {
  madurai: 'Madurai',
  vazarin: 'Vazarin',
  naramon: 'Naramon',
  zenurik: 'Zenurik',
  unairu: 'Unairu',
  penjaga: 'Penjaga',
  umbra: 'Umbra',
  universal: 'Universale',
};

/** Limiti uguali a quelli del database (migrazione 0024). */
export const MAX_CONFIGS = 20;
export const MAX_CONFIG_NAME = 100;

export interface PlacedMod {
  name: string;
  rank: number | null;
  /** Polarità dello slot, non della mod. */
  polarity: string | null;
  note: string;
  /** «Variante di Follie» (Atragraph), solo estetica. */
  atragraph: boolean;
}

export interface ModConfig {
  key: string;
  name: string;
  /** Slot -> mod. Gli slot sono quelli di getModSlots; il nome finisce così com'è nel database. */
  mods: Record<string, PlacedMod>;
}

export interface ModSlots {
  special: string[];
  count: number;
}

/** Slot di ogni tipo di build (vedi anche buildFields.ts). null = si caricano solo immagini (Railjack). */
export function getModSlots(categorySlug: string | undefined, itemName: string): ModSlots | null {
  switch (categorySlug) {
    case 'warframe':
      // Solo Jade ha due aure.
      return { special: /\bjade\b/i.test(itemName) ? ['Aura', 'Aura 2', 'Exilus'] : ['Aura', 'Exilus'], count: 8 };
    case 'arma_melee':
      return { special: ['Stile', 'Exilus'], count: 8 };
    case 'arma_primaria':
    case 'arma_secondaria':
    case 'arma_exalted':
      return { special: ['Exilus'], count: 8 };
    case 'companion':
      return { special: [], count: 10 };
    case 'necramech':
      return { special: [], count: 12 };
    case 'arma_companion':
    case 'archgun':
    case 'archmelee':
    case 'archwing':
    case 'k_drive':
      return { special: [], count: 8 };
    default:
      return null;
  }
}

/** Slot da mostrare: quelli del tipo, più gli altri già occupati (nulla di salvato resta nascosto). */
export function visibleSlots(slots: ModSlots, config: ModConfig): { special: string[]; normal: string[] } {
  const normal = Array.from({ length: slots.count }, (_, i) => String(i + 1));
  const known = new Set([...slots.special, ...normal]);
  const extra = Object.keys(config.mods).filter((s) => !known.has(s));
  return {
    special: [...slots.special, ...extra.filter((s) => !/^\d+$/.test(s))],
    normal: [...normal, ...extra.filter((s) => /^\d+$/.test(s)).sort((a, b) => Number(a) - Number(b))],
  };
}

export function emptyConfig(): ModConfig {
  return { key: crypto.randomUUID(), name: '', mods: {} };
}

/** Righe del database -> configurazioni. Le righe senza slot, o con uno slot doppio, vanno nel primo numero libero. */
export function rowsToConfigs(rows: BuildMod[]): ModConfig[] {
  const byConfig = new Map<number, ModConfig>();
  const homeless: { config: ModConfig; mod: PlacedMod }[] = [];
  for (const r of [...rows].sort((a, b) => (a.config ?? 0) - (b.config ?? 0) || a.ordine - b.ordine)) {
    const n = r.config ?? 0;
    if (!byConfig.has(n)) byConfig.set(n, { ...emptyConfig(), name: r.config_name ?? '' });
    const config = byConfig.get(n)!;
    const mod = { name: r.mod_name, rank: r.rank, polarity: r.polarity ?? null, note: r.note ?? '', atragraph: r.atragraph ?? false };
    if (r.slot && !config.mods[r.slot]) config.mods[r.slot] = mod;
    else homeless.push({ config, mod });
  }
  for (const { config, mod } of homeless) {
    let n = 1;
    while (config.mods[String(n)]) n++;
    config.mods[String(n)] = mod;
  }
  return [...byConfig.values()];
}

const slotOrder = (slot: string) =>
  /^\d+$/.test(slot) ? Number(slot) : (['Aura', 'Aura 2', 'Stile', 'Exilus'].indexOf(slot) + 1 || 50) - 100;

/** Configurazioni -> righe da salvare, saltando quelle vuote. */
export function configsToRows(configs: ModConfig[], buildId: string): Omit<BuildMod, 'id'>[] {
  let ordine = 0;
  return configs
    .filter((c) => Object.keys(c.mods).length > 0)
    .flatMap((c, config) =>
      Object.entries(c.mods)
        .sort(([a], [b]) => slotOrder(a) - slotOrder(b))
        .map(([slot, m]) => ({
          build_id: buildId,
          mod_name: m.name,
          rank: m.rank,
          slot,
          note: m.note.trim() || null,
          ordine: ordine++,
          config,
          config_name: c.name.trim() || null,
          polarity: m.polarity,
          atragraph: m.atragraph,
        }))
    );
}
