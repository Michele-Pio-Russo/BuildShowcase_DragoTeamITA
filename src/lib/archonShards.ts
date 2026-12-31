// Stesso formato e stesse regole dell'app (src/lib/archonShards.ts in dta-app): se cambiano, vanno cambiati in entrambi.

export type ShardColor = 'Crimson' | 'Amber' | 'Azure' | 'Topaz' | 'Violet' | 'Emerald';

export interface ShardRow {
  id: string;
  /** Voce non riconosciuta (scritta a mano o da una versione precedente): si conserva così com'è. */
  raw?: string;
  color: ShardColor;
  effect: string;
  customEffect: string;
  tauforged: boolean;
  quantity: string;
}

export const SHARD_COLORS: ShardColor[] = ['Crimson', 'Amber', 'Azure', 'Topaz', 'Violet', 'Emerald'];
export const CUSTOM_EFFECT = 'Personalizzato…';

// Effetti reali per colore, dalla wiki ufficiale di Warframe (wiki.warframe.com).
// Il valore tra parentesi è il bonus della variante Tauforged.
export const SHARD_EFFECTS: Record<ShardColor, string[]> = {
  Crimson: [
    'Melee Critical Damage +25% (+37.5%)',
    'Primary Status Chance +25% (+37.5%)',
    'Secondary Critical Chance +25% (+37.5%)',
    'Ability Strength +10% (+15%)',
    'Ability Duration +10% (+15%)',
  ],
  Amber: [
    'Max Energy filled on Spawn +30% (+45%)',
    'Effectiveness on Health Orbs +100% (+150%)',
    'Effectiveness on Energy Orbs +50% (+75%)',
    'Casting Speed +25% (+37.5%)',
    'Parkour Velocity +15% (+22.5%)',
  ],
  Azure: [
    'Max Health +150 (+225)',
    'Shield Capacity +150 (+225)',
    'Max Energy +50 (+75)',
    'Armor +150 (+225)',
    'Health Regeneration +5/s (+7.5/s)',
  ],
  Topaz: [
    'Health per kill con danno Blast (max 300 / 450)',
    'Rigenera Scudo su kill con danno Blast (+5 / +7.5)',
    'Secondary Critical Chance per kill con status Heat (max +50% / +75%)',
    'Ability Damage +10% (+15%) su nemici con status Radiation',
  ],
  Violet: [
    'Ability Damage +10% (+15%) su nemici con status Electricity',
    'Primary Electricity Damage +30% (+45%), + bonus per shard Crimson/Azure/Violet equipaggiate',
    'Melee Critical Damage +25% (+37.5%), raddoppia con Energia Max > 500',
    'Health Orb danno Energia, Energy Orb danno Health (+20% / +30%)',
  ],
  Emerald: [
    'Danno da status Toxin +30% (+45%)',
    'Recupera Health per tick di status Toxin (+2 / +3)',
    'Ability Damage +10% (+15%) su nemici con status Corrosion',
    'Stack massimi di Corrosion +2 (+3)',
  ],
};

export function emptyShard(): ShardRow {
  return {
    id: crypto.randomUUID(),
    color: 'Crimson',
    effect: SHARD_EFFECTS.Crimson[0],
    customEffect: '',
    tauforged: false,
    quantity: '1',
  };
}

/** Testo salvato nel database: "2x Tauforged Crimson — effetto; Azure — effetto". */
export function buildShardSummary(rows: ShardRow[]): string {
  return rows
    .map((r) => {
      if (r.raw !== undefined) return r.raw;
      const effect = r.effect === CUSTOM_EFFECT ? r.customEffect.trim() : r.effect;
      if (!effect) return null;
      const tf = r.tauforged ? 'Tauforged ' : '';
      const qty = r.quantity && r.quantity !== '1' ? `${r.quantity}x ` : '';
      return `${qty}${tf}${r.color} — ${effect}`;
    })
    .filter(Boolean)
    .join('; ');
}

const ENTRY = /^(?:(\d+)x )?(Tauforged )?(Crimson|Amber|Azure|Topaz|Violet|Emerald) — (.+)$/;

/** Rilegge il testo salvato, così modificando una build le shard già scelte non si perdono. */
export function parseShards(value: string): ShardRow[] {
  return value
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const m = ENTRY.exec(entry);
      if (!m) return { ...emptyShard(), raw: entry };
      const color = m[3] as ShardColor;
      const known = SHARD_EFFECTS[color].includes(m[4]);
      return {
        id: crypto.randomUUID(),
        color,
        effect: known ? m[4] : CUSTOM_EFFECT,
        customEffect: known ? '' : m[4],
        tauforged: !!m[2],
        quantity: m[1] ?? '1',
      };
    });
}
