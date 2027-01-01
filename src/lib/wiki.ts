import { findArcanes } from './arcanes';
import { findFocusSchools } from './focusSchools';
import { ARMAMENT_KEYS, COMPONENT_KEYS, cleanRailjackData } from './railjack';
import type { Build, BuildMod } from './types';
import { wikiUrl } from './wikiUrl';

export interface WikiGroup {
  label: string;
  links: { name: string; url: string }[];
}

/** «Corrosive Projection / Steel Charge» → due nomi. */
const split = (text: string | null | undefined) =>
  (text ?? '')
    .split(/[/,;+\n]|\s(?:o|oppure)\s/i)
    .map((s) => s.trim())
    .filter(Boolean);

/** Tutto ciò che la build nomina, con la sua pagina della wiki. Ogni nome compare una volta sola. */
export function wikiGroups(build: Build, mods: BuildMod[]): WikiGroup[] {
  const arcanes = findArcanes(build.arcane ?? '').found.map((a) => a.name);
  const railjack = cleanRailjackData(build.railjack);
  const seen = new Set<string>();

  const groups: [string, string[]][] = [
    // «Vectis Prime Incarnon» (o «Incarnoff») non è una pagina della wiki: vale il nome dell'arma
    ['Oggetto', [build.item_name.replace(/\s+\(?incarn(on|off)\)?\s*$/i, '').trim()]],
    ['Mod', [...split(build.aura), ...split(build.exilus), ...split(build.stile), ...mods.map((m) => m.mod_name)]],
    ['Arcane', arcanes.length > 0 ? arcanes : split(build.arcane)],
    ['Focus School', findFocusSchools(build.focus_school ?? '').found.map((s) => s.name)],
    ['Archon Shards', build.archon_shards ? ['Archon Shard'] : []],
    [
      'Railjack',
      [
        ...COMPONENT_KEYS.flatMap((k) => split(railjack?.components?.[k])),
        ...ARMAMENT_KEYS.flatMap((k) => split(railjack?.armaments?.[k])),
      ],
    ],
  ];

  return groups
    .map(([label, names]) => ({
      label,
      links: names
        .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()))
        .map((name) => ({ name, url: wikiUrl(name) })),
    }))
    .filter((g) => g.links.length > 0);
}
