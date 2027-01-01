import type { UserRole } from '@/lib/types';

export const ROLE_LABELS: Record<UserRole, string> = { admin: 'Admin', editor: 'Editor', membro: 'Membro' };

// Servono solo a mostrare o nascondere i comandi: i permessi veri li applica la RLS.

type Role = UserRole | null | undefined;

export const isAdmin = (role: Role) => role === 'admin';

/** Editor e admin creano e modificano build e loadout. */
export const canEdit = (role: Role) => role === 'editor' || role === 'admin';

/** Un editor elimina solo ciò che ha pubblicato, un admin tutto. */
export const canDelete = (role: Role, authorId: string | null, userId: string | undefined) =>
  isAdmin(role) || (role === 'editor' && authorId === userId);
