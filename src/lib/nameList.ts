/**
 * Arcane e Focus School sono salvate come testo libero (es. "Molt Augmented + Arcane Grace",
 * "Madurai / Zenurik"), uguale nell'app: qui si riconoscono e si tolgono i nomi noti dentro quel testo.
 */
export interface NameList<T> {
  /** Voci riconosciute, nell'ordine in cui compaiono; `rest` è il testo rimasto senza i nomi. */
  find: (text: string) => { found: T[]; rest: string };
  /** Toglie una voce insieme al separatore vicino («+», «e», «oppure»…); il resto non cambia. */
  remove: (text: string, item: T) => string;
}

export function createNameList<T extends { name: string }>(items: T[]): NameList<T> {
  const byName = new Map(items.map((i) => [i.name.toLowerCase(), i]));
  // I nomi più lunghi per primi: «Arcane Ice Storm» non deve diventare «Arcane Ice».
  const names = items
    .map((i) => i.name)
    .sort((a, b) => b.length - a.length)
    .join('|');
  const pattern = new RegExp(`\\b(?:${names})\\b`, 'gi');
  const sep = '(?:[-+,;&/]|\\b(?:e|o|oppure)\\b)';

  return {
    find(text) {
      const found = new Set<T>();
      const rest = text.replace(pattern, (m) => {
        found.add(byName.get(m.toLowerCase())!);
        return ' ';
      });
      return { found: [...found], rest };
    },
    remove(text, item) {
      return text
        .replace(pattern, (m) => (byName.get(m.toLowerCase()) === item ? '\0' : m))
        .replace(new RegExp(`\\s*${sep}\\s*\0`, 'gi'), '')
        .replace(new RegExp(`\0\\s*${sep}\\s*`, 'gi'), '')
        .replace(/\0/g, '')
        .trim();
    },
  };
}
