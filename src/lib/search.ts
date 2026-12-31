/**
 * Il testo cercato finisce dentro un filtro .or(...) di PostgREST: virgole, parentesi, percentuali,
 * asterischi e barre inverse lo romperebbero e la ricerca non troverebbe nulla. Diventano spazi.
 */
export function sanitizeSearch(input: string): string {
  return input.replace(/[,()%*\\]/g, ' ').replace(/\s+/g, ' ').trim();
}
