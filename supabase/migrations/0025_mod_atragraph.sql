-- =========================================================================
-- 0025 — Variante di Follie (Atragraph) delle mod
-- =========================================================================
-- Aggiunge a build_mods la scelta della versione estetica «Atragraph» della mod.
-- Permessi e RLS restano quelli di build_mods. Nessun dato viene toccato.
-- Idempotente. Eseguirla PRIMA di pubblicare il sito 1.11.0.

begin;

alter table public.build_mods add column if not exists atragraph boolean not null default false;

commit;

-- L'API vede subito la nuova colonna.
notify pgrst, 'reload schema';

-- ---- ROLLBACK (solo se serve tornare indietro; perde la scelta della variante) ----
-- Prima riportare online il sito 1.10.0, poi:
-- alter table public.build_mods drop column if exists atragraph;
-- notify pgrst, 'reload schema';
