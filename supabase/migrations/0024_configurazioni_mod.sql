-- =========================================================================
-- 0024 — Configurazioni mod composte nel sito
-- =========================================================================
-- build_mods esiste dalla 0001 (nome, grado, slot, nota, ordine). Per comporre una build con le
-- singole mod mancano solo: a quale configurazione appartiene la riga (una build può averne più di
-- una, es. «Steel Path» ed «Eidolon»), il nome della configurazione e la polarità dello slot.
-- Permessi e RLS restano quelli di build_mods. Nessun dato viene toccato: le righe esistenti
-- diventano la configurazione 0. Idempotente. Eseguirla PRIMA di pubblicare il sito 1.10.0.

begin;

alter table public.build_mods add column if not exists config int not null default 0;
alter table public.build_mods add column if not exists config_name text;
alter table public.build_mods add column if not exists polarity text;

alter table public.build_mods drop constraint if exists build_mods_config_check;
alter table public.build_mods add constraint build_mods_config_check
  check (config between 0 and 19);

alter table public.build_mods drop constraint if exists build_mods_config_name_check;
alter table public.build_mods add constraint build_mods_config_name_check
  check (char_length(config_name) <= 100);

alter table public.build_mods drop constraint if exists build_mods_polarity_check;
alter table public.build_mods add constraint build_mods_polarity_check
  check (polarity in ('madurai', 'vazarin', 'naramon', 'zenurik', 'unairu', 'penjaga', 'umbra', 'universal'));

commit;

-- L'API vede subito le nuove colonne.
notify pgrst, 'reload schema';

-- ---- ROLLBACK (solo se serve tornare indietro; perde nomi delle configurazioni e polarità) ----
-- Prima riportare online il sito 1.9.0, poi:
-- alter table public.build_mods drop column if exists config, drop column if exists config_name,
--   drop column if exists polarity;
-- notify pgrst, 'reload schema';
