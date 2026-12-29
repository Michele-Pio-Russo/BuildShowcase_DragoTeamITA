-- =========================================================================
-- 0020 — Necramech, K-Drive e Railjack nei loadout
-- =========================================================================
-- Usa la tabella loadout_weapons che c'è già: si aggiungono solo tre valori ammessi per slot
-- (nonostante il nome, la tabella ora contiene anche i veicoli). Nessun dato viene toccato.
-- Idempotente. Eseguirla PRIMA di pubblicare il codice del sito 1.4.0.

begin;

alter table public.loadout_weapons drop constraint if exists loadout_weapons_slot_check;
alter table public.loadout_weapons add constraint loadout_weapons_slot_check
  check (slot in ('primaria', 'secondaria', 'melee', 'exalted', 'necramech', 'k_drive', 'railjack'));

commit;

-- ---- ROLLBACK (solo se serve tornare indietro; elimina i veicoli già inseriti) ----
-- delete from public.loadout_weapons where slot in ('necramech', 'k_drive', 'railjack');
-- alter table public.loadout_weapons drop constraint if exists loadout_weapons_slot_check;
-- alter table public.loadout_weapons add constraint loadout_weapons_slot_check
--   check (slot in ('primaria', 'secondaria', 'melee', 'exalted'));
