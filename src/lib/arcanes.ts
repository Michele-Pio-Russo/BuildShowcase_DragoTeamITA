import data from './arcanes.json';
import { createNameList } from './nameList';

export interface Arcane {
  name: string;
  slug: string;
  /** A cosa si applica: Warframe, Primary, Bow, Shotgun, Secondary, Melee, Zaw, Kitgun, Operator, Amp. */
  type: string;
  /** Effetto al grado massimo, in inglese come nel gioco. */
  effect: string;
}

// arcanes.json è generato da scripts/aggiorna-arcane.mjs: non modificarlo a mano.
export const ARCANES: Arcane[] = data;

const LIST = createNameList(ARCANES);

/** `onlyNames` è falso se nel testo c'è altro da leggere (note, «oppure», nomi abbreviati). */
export function findArcanes(text: string): { found: Arcane[]; onlyNames: boolean } {
  const { found, rest } = LIST.find(text);
  return { found, onlyNames: /^(?:[\s+,;&]|\be\b)*$/i.test(rest) };
}

export const removeArcane = LIST.remove;

const PRIMARY = ['Primary', 'Bow', 'Shotgun', 'Kitgun'];
const SECONDARY = ['Secondary', 'Kitgun'];
const MELEE = ['Melee', 'Zaw'];
const TYPES_BY_CATEGORY: Record<string, string[]> = {
  warframe: ['Warframe'],
  arma_primaria: PRIMARY,
  arma_secondaria: SECONDARY,
  arma_melee: MELEE,
  arma_exalted: [...PRIMARY, ...SECONDARY, ...MELEE],
};

/** Le arcane proposte nel form per un tipo di build. */
export function arcanesForCategory(slug: string | undefined): Arcane[] {
  const types = TYPES_BY_CATEGORY[slug ?? ''] ?? [];
  return ARCANES.filter((a) => types.includes(a.type));
}
