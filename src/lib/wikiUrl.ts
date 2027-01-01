/**
 * Pagina della wiki ufficiale per un nome. Passa dalla ricerca, che apre subito la pagina se il nome
 * corrisponde (anche con maiuscole diverse, es. «Bane Of Corpus») e altrimenti mostra i risultati.
 */
export const wikiUrl = (name: string) =>
  `https://wiki.warframe.com/index.php?search=${encodeURIComponent(name)}`;
