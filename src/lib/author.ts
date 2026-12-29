/** Nome da mostrare per un autore. L'id è null quando la persona ha eliminato il proprio account. */
export function authorName(authorId: string | null, profile?: { username: string } | null): string {
  if (authorId === null) return 'utente rimosso';
  return profile?.username ?? '—';
}
