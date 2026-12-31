import { createNameList } from './nameList';

export interface FocusSchool {
  name: string;
  slug: string;
}

export const FOCUS_SCHOOLS: FocusSchool[] = ['Madurai', 'Vazarin', 'Naramon', 'Unairu', 'Zenurik'].map(
  (name) => ({ name, slug: name.toLowerCase() })
);

const LIST = createNameList(FOCUS_SCHOOLS);

/** `onlyNames`: nel testo ci sono solo scuole e separatori (se ne usa una alla volta: più scuole = alternative). */
export function findFocusSchools(text: string): { found: FocusSchool[]; onlyNames: boolean } {
  const { found, rest } = LIST.find(text);
  return { found, onlyNames: /^(?:[-\s+,;&/]|\b(?:e|o|oppure)\b)*$/i.test(rest) };
}

/** Aggiunge la scuola al testo, o la toglie se c'è già. */
export function toggleFocusSchool(text: string, school: FocusSchool): string {
  if (LIST.find(text).found.includes(school)) return LIST.remove(text, school);
  return text.trim() ? `${text.trim()} / ${school.name}` : school.name;
}
