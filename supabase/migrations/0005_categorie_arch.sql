-- =========================================================
-- Nuove categorie: Archgun, Archmelee, Archwing
-- =========================================================

insert into categories (slug, label, ordine) values
  ('archgun', 'Archgun', 7),
  ('archmelee', 'Archmelee', 8),
  ('archwing', 'Archwing', 9)
on conflict (slug) do nothing;
