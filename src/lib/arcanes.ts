import data from './arcanes.json';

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

const BY_NAME = new Map(ARCANES.map((a) => [a.name.toLowerCase(), a]));

// I nomi più lunghi per primi: «Arcane Ice Storm» non deve diventare «Arcane Ice».
const NAMES = [...ARCANES]
  .sort((a, b) => b.name.length - a.name.length)
  .map((a) => a.name)
  .join('|');

/**
 * Il database salva le arcane come testo libero (es. "Molt Augmented + Arcane Grace"), uguale nell'app.
 * Qui si riconoscono i nomi; `onlyNames` è vero se nel testo non c'è altro da leggere.
 */
export function findArcanes(text: string): { found: Arcane[]; onlyNames: boolean } {
  const pattern = new RegExp(`\\b(?:${NAMES})\\b`, 'gi');
  const found = new Set<Arcane>();
  const rest = text.replace(pattern, (m) => {
    found.add(BY_NAME.get(m.toLowerCase())!);
    return ' ';
  });
  return { found: [...found], onlyNames: /^(?:[\s+,;&]|\be\b)*$/i.test(rest) };
}

/** Toglie un'arcana dal testo insieme al separatore vicino («+», «e», «oppure»…); il resto non cambia. */
export function removeArcane(text: string, arcane: Arcane): string {
  const pattern = new RegExp(`\\b(?:${NAMES})\\b`, 'gi');
  const sep = '(?:[+,;&/]|\\b(?:e|o|oppure)\\b)';
  return text
    .replace(pattern, (m) => (BY_NAME.get(m.toLowerCase()) === arcane ? '\0' : m))
    .replace(new RegExp(`\\s*${sep}\\s*\0`, 'gi'), '')
    .replace(new RegExp(`\0\\s*${sep}\\s*`, 'gi'), '')
    .replace(/\0/g, '')
    .trim();
}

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
