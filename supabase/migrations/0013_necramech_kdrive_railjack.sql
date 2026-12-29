-- =========================================================
-- Nuove categorie: Necramech, K-Drive, Railjack
-- + dati strutturati del Railjack (componenti, artiglieria, equipaggio)
-- =========================================================
-- Additiva e idempotente: nessun dato esistente viene toccato.
-- IMPORTANTE: eseguirla PRIMA di pubblicare il codice del sito che salva i dati del Railjack.

insert into categories (slug, label, ordine) values
  ('necramech', 'Necramech', 10),
  ('k_drive', 'K-Drive', 11),
  ('railjack', 'Railjack', 12)
on conflict (slug) do nothing;

-- Dati del Railjack in un'unica colonna jsonb, con questa forma:
-- {
--   "components": { "shield_array": "...", "engines": "...", "plating": "...", "reactor": "..." },
--   "armaments":  { "pilota": "...", "torrette": "...", "ordnance": "..." },
--   "crew": [ { "role": "pilota|gunner|ingegnere|difensore", "name": "...", "note": "..." } ]
-- }
-- Null per tutte le build che non sono Railjack. Le modifiche a questa colonna contano come
-- modifiche editoriali: il trigger handle_build_update le scrive nello storico.
alter table builds add column if not exists railjack jsonb;

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- alter table builds drop column if exists railjack;
-- delete from categories where slug in ('necramech', 'k_drive', 'railjack');   -- solo se non ci sono build collegate
