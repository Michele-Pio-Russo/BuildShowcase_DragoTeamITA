-- =========================================================
-- Categoria "Arma Exalted" (Exalted Blade, Regulators, Talons, ecc.)
-- =========================================================

insert into categories (slug, label, ordine) values
  ('arma_exalted', 'Arma Exalted', 4)
on conflict (slug) do nothing;

-- Consente 'exalted' come valore valido per lo slot arma nei loadout
-- (se la colonna slot ha già un vincolo CHECK con nome di default,
-- questo lo sostituisce con uno che include anche 'exalted';
-- se non esiste nessun vincolo, semplicemente lo aggiunge)
alter table loadout_weapons drop constraint if exists loadout_weapons_slot_check;
alter table loadout_weapons add constraint loadout_weapons_slot_check
  check (slot in ('primaria', 'secondaria', 'melee', 'exalted'));
