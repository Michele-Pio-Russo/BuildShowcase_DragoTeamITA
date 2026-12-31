import data from './equipment.json';
import { findMod, type CatalogMod } from './modCatalog';
import type { ModConfig, PlacedMod } from './mods';

/**
 * Capacità e statistiche di una configurazione, con le regole del gioco (wiki.warframe.com: Mod, Polarity, Aura_mod).
 * Pesa quanto il catalogo: nel browser va caricato solo insieme al compositore.
 * equipment.json è generato da scripts/aggiorna-oggetti.mjs: non modificarlo a mano.
 */

interface WarframeBase {
  name: string;
  /** Valori al grado 30. */
  health: number;
  shield: number;
  armor: number;
  energy: number;
  sprint: number;
}

interface WeaponBase {
  name: string;
  damage: Record<string, number>;
  critChance: number;
  critDamage: number;
  status: number;
  fireRate: number;
  melee?: boolean;
  reach?: number;
  multishot?: number;
  magazine?: number;
  reload?: number;
  bow?: boolean;
  maxLevel?: number;
}

const { warframes, weapons } = data as unknown as { warframes: WarframeBase[]; weapons: WeaponBase[] };

/** Il nome dell'oggetto è testo libero: vale anche «Saryn Prime (Spore)». Vince il nome più lungo contenuto nel testo. */
function findByName<T extends { name: string }>(list: T[], text: string): T | undefined {
  const clean = ` ${text.toLowerCase().replace(/[^a-z0-9&'-]+/g, ' ').trim()} `;
  return list
    .filter((x) => clean.includes(` ${x.name.toLowerCase()} `))
    .sort((a, b) => b.name.length - a.name.length)[0];
}

// ---------- Capacità ----------

export const rankOf = (placed: PlacedMod, mod: CatalogMod) => Math.min(placed.rank ?? mod.maxRank, mod.maxRank);

export interface SlotCost {
  value: number;
  /** Aure, stili e posture aggiungono capacità invece di usarla. */
  gives: boolean;
  /** true: polarità giusta; false: sbagliata; null: slot senza effetto sul costo. */
  match: boolean | null;
}

export function slotCost(mod: CatalogMod, rank: number, slotPolarity: string | null): SlotCost {
  const gives = mod.drain < 0;
  const plain = Math.abs(mod.drain) + rank;
  // L'Omni Forma vale per tutte le polarità tranne Umbra, che lì costa il prezzo pieno.
  const neutral = !slotPolarity || !mod.polarity || (slotPolarity === 'universal' && mod.polarity === 'umbra');
  if (neutral) return { value: plain, gives, match: null };
  const match = slotPolarity === 'universal' || mod.polarity === 'universal' || slotPolarity === mod.polarity;
  if (gives) return { value: match ? plain * 2 : Math.floor(plain * 0.8), gives, match };
  return { value: match ? Math.ceil(plain / 2) : Math.round(plain * 1.25), gives, match };
}

export interface Capacity {
  total: number;
  used: number;
  /** Mod scritte a mano, di cui non si conosce il costo. */
  unknown: number;
}

function capacityOf(config: ModConfig, level: number, reactor: boolean): Capacity {
  const out = { total: level * (reactor ? 2 : 1), used: 0, unknown: 0 };
  for (const placed of Object.values(config.mods)) {
    const mod = findMod(placed.name);
    if (!mod) {
      out.unknown++;
      continue;
    }
    const cost = slotCost(mod, rankOf(placed, mod), placed.polarity);
    if (cost.gives) out.total += cost.value;
    else out.used += cost.value;
  }
  return out;
}

// ---------- Statistiche ----------

export interface StatRow {
  label: string;
  value: string;
  /** Rispetto all'oggetto senza mod. */
  trend: 'up' | 'down' | null;
}

export interface ConfigSummary {
  capacity: Capacity;
  /** Nome riconosciuto nel catalogo; null = si mostrano solo i bonus delle mod. */
  item: string | null;
  rows: StatRow[];
}

const SET_MULTIPLIERS: Record<string, { set: string; steps: number[] }> = {
  'Umbral Vitality': { set: 'umbra', steps: [1, 1.3, 1.8] },
  'Umbral Fiber': { set: 'umbra', steps: [1, 1.3, 1.8] },
  'Umbral Intensify': { set: 'umbra', steps: [1, 1.25, 1.75] },
  'Sacrificial Pressure': { set: 'sacrifice', steps: [1, 1.25] },
  'Sacrificial Steel': { set: 'sacrifice', steps: [1, 1.25] },
};

const PHYSICAL = ['impact', 'puncture', 'slash'];
const ELEMENTS = ['heat', 'cold', 'electricity', 'toxin'];
const COMBINED: Record<string, string> = {
  'cold+heat': 'blast',
  'electricity+heat': 'radiation',
  'heat+toxin': 'gas',
  'cold+electricity': 'magnetic',
  'cold+toxin': 'viral',
  'electricity+toxin': 'corrosive',
};

const LABELS: Record<string, string> = {
  health: 'Salute',
  shield: 'Scudi',
  armor: 'Armatura',
  energy: 'Energia',
  sprint: 'Velocità di scatto',
  strength: 'Forza abilità',
  duration: 'Durata abilità',
  efficiency: 'Efficienza abilità',
  range: 'Portata abilità',
  damage: 'Danno',
  impact: 'Impatto',
  puncture: 'Perforazione',
  slash: 'Taglio',
  heat: 'Calore',
  cold: 'Freddo',
  electricity: 'Elettricità',
  toxin: 'Tossina',
  blast: 'Esplosione',
  radiation: 'Radiazioni',
  gas: 'Gas',
  magnetic: 'Magnetico',
  viral: 'Virale',
  corrosive: 'Corrosivo',
  void: 'Vuoto',
  tau: 'Tau',
  true: 'Puro',
  critChance: 'Probabilità critica',
  critDamage: 'Danno critico',
  status: 'Probabilità di stato',
  multishot: 'Multicolpo',
  fireRate: 'Cadenza di fuoco',
  fireRateBow: 'Cadenza di fuoco',
  magazine: 'Caricatore',
  reload: 'Ricarica',
  reach: 'Portata',
};

const number = (n: number, digits = 0) =>
  n.toLocaleString('it-IT', { maximumFractionDigits: digits, useGrouping: 'always' as unknown as boolean });

const isNumeric = (slot: string) => /^\d+$/.test(slot);

/** Somma dei bonus senza condizioni, e gli elementi nell'ordine degli slot (serve per combinarli). */
function sumBonuses(config: ModConfig) {
  const sum: Record<string, number> = {};
  const order: string[] = [];
  const slots = Object.keys(config.mods).sort(
    (a, b) => Number(isNumeric(a)) - Number(isNumeric(b)) || Number(a) - Number(b) || 0
  );
  const inSet = (set: string) =>
    new Set(Object.values(config.mods).map((m) => m.name).filter((n) => SET_MULTIPLIERS[n]?.set === set)).size;
  for (const slot of slots) {
    const placed = config.mods[slot];
    const mod = findMod(placed.name);
    if (!mod?.stats) continue;
    const scale = (rankOf(placed, mod) + 1) / (mod.maxRank + 1);
    const bonus = SET_MULTIPLIERS[mod.name];
    const multiplier = bonus ? bonus.steps[inSet(bonus.set) - 1] : 1;
    for (const [key, max] of mod.stats) {
      sum[key] = (sum[key] ?? 0) + max * scale * multiplier;
      if (ELEMENTS.includes(key) && !order.includes(key)) order.push(key);
    }
  }
  return { sum, order };
}

function weaponDamage(base: WeaponBase, sum: Record<string, number>, order: string[]): Record<string, number> {
  const boost = 1 + (sum.damage ?? 0) / 100;
  const baseTotal = Object.values(base.damage).reduce((a, b) => a + b, 0);
  const out: Record<string, number> = {};
  const add = (type: string, amount: number) => {
    if (amount > 0) out[type] = (out[type] ?? 0) + amount;
  };
  const elements: Record<string, number> = {};
  for (const [type, amount] of Object.entries(base.damage)) {
    if (PHYSICAL.includes(type)) add(type, amount * boost * (1 + (sum[type] ?? 0) / 100));
    else if (ELEMENTS.includes(type)) elements[type] = amount * boost;
    else add(type, amount * boost);
  }
  for (const type of ELEMENTS) if (sum[type]) elements[type] = (elements[type] ?? 0) + (baseTotal * boost * sum[type]) / 100;
  for (const type of Object.values(COMBINED)) if (sum[type]) add(type, (baseTotal * boost * sum[type]) / 100);
  // Gli elementi si combinano a coppie nell'ordine degli slot; quello di serie dell'arma viene per ultimo.
  const queue = [...order, ...ELEMENTS.filter((e) => elements[e] && !order.includes(e))].filter((e) => elements[e] > 0);
  for (let i = 0; i < queue.length; i += 2) {
    const [a, b] = [queue[i], queue[i + 1]];
    if (b) add(COMBINED[[a, b].sort().join('+')], elements[a] + elements[b]);
    else add(a, elements[a]);
  }
  return out;
}

export function summarize(
  config: ModConfig,
  { categorySlug, itemName, reactor }: { categorySlug: string | undefined; itemName: string; reactor: boolean }
): ConfigSummary {
  const { sum, order } = sumBonuses(config);
  const rows: StatRow[] = [];
  const row = (key: string, base: number, value: number, format: (n: number) => string, lowerIsBetter = false) => {
    const better = lowerIsBetter ? base - value : value - base;
    rows.push({
      label: LABELS[key],
      value: format(value),
      trend: Math.abs(better) < 1e-6 ? null : better > 0 ? 'up' : 'down',
    });
  };
  const percent = (n: number) => `${number(n)}%`;
  const plus = (key: string) => 1 + (sum[key] ?? 0) / 100;

  if (categorySlug === 'warframe') {
    const frame = findByName(warframes, itemName);
    if (frame) {
      for (const key of ['health', 'shield', 'armor', 'energy'] as const) {
        row(key, frame[key], frame[key] * plus(key), (n) => number(Math.floor(n + 1e-6)));
      }
      row('sprint', frame.sprint, frame.sprint * plus('sprint'), (n) => number(n, 2));
    } else {
      bonusRows(['health', 'shield', 'armor', 'energy', 'sprint']);
    }
    for (const key of ['strength', 'duration', 'efficiency', 'range']) {
      const value = 100 + (sum[key] ?? 0);
      // Nel gioco l'efficienza non supera il 175%.
      row(key, 100, key === 'efficiency' ? Math.min(value, 175) : value, percent);
    }
    return { capacity: capacityOf(config, 30, reactor), item: frame?.name ?? null, rows };
  }

  const isWeapon = /^arma_|^archgun$|^archmelee$/.test(categorySlug ?? '');
  const weapon = isWeapon ? findByName(weapons, itemName) : undefined;
  if (weapon) {
    const damage = weaponDamage(weapon, sum, order);
    const total = (d: Record<string, number>) => Object.values(d).reduce((a, b) => a + b, 0);
    row('damage', total(weapon.damage), total(damage), (n) => number(n, 1));
    for (const [type, amount] of Object.entries(damage)) row(type, weapon.damage[type] ?? 0, amount, (n) => number(n, 1));
    row('critChance', weapon.critChance, weapon.critChance * plus('critChance'), (n) => `${number(n * 100, 1)}%`);
    row('critDamage', weapon.critDamage, weapon.critDamage * plus('critDamage'), (n) => `${number(n, 2)}x`);
    row('status', weapon.status, weapon.status * plus('status'), (n) => `${number(n * 100, 1)}%`);
    if (weapon.multishot) row('multishot', weapon.multishot, weapon.multishot * plus('multishot'), (n) => number(n, 2));
    const speed = plus('fireRate') + ((sum.fireRateBow ?? 0) / 100) * (weapon.bow ? 2 : 1);
    row('fireRate', weapon.fireRate, weapon.fireRate * speed, (n) => number(n, 2));
    if (weapon.melee) rows[rows.length - 1].label = "Velocità d'attacco";
    if (weapon.magazine) row('magazine', weapon.magazine, Math.max(1, Math.round(weapon.magazine * plus('magazine'))), number);
    if (weapon.reload) row('reload', weapon.reload, weapon.reload / plus('reload'), (n) => `${number(n, 2)} s`, true);
    if (weapon.reach) row('reach', weapon.reach, weapon.reach + (sum.reach ?? 0), (n) => `${number(n, 2)} m`);
  } else {
    bonusRows(Object.keys(LABELS));
  }

  const level = categorySlug === 'necramech' ? 40 : (weapon?.maxLevel ?? 30);
  return { capacity: capacityOf(config, level, reactor), item: weapon?.name ?? null, rows };

  /** Oggetto non riconosciuto: si mostrano solo i bonus. */
  function bonusRows(keys: string[]) {
    for (const key of keys) {
      if (!sum[key]) continue;
      row(key, 0, sum[key], (n) => `${n > 0 ? '+' : ''}${number(n, 1)}${key === 'reach' ? ' m' : '%'}`);
    }
  }
}
