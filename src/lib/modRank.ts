import type { CatalogMod } from './modCatalog';

// Separato da modCatalog.ts, che porterebbe l'intero catalogo nella pagina della build.

// Stessa espressione di scripts/aggiorna-mod.mjs, che numera così i valori di `ranks`.
const NUMBER = /\d+(?:,\d{3})*(?:\.\d+)?/g;

/** Effetto della mod a un grado preciso; senza grado, o al massimo, quello del catalogo. */
export function effectAtRank(mod: CatalogMod, rank?: number): string {
  if (rank === undefined || rank >= mod.maxRank || !mod.ranks) return mod.effect;
  const values = new Map(mod.ranks.map(([index, ...byRank]) => [index, byRank[rank]]));
  let index = 0;
  return mod.effect.replace(NUMBER, (n) => values.get(index++) ?? n);
}
