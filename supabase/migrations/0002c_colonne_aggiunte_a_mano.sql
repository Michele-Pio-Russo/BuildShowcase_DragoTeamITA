-- Documentazione di colonne già presenti sul database di produzione.
alter table builds add column if not exists archon_shards text;
alter table builds add column if not exists mods_image_url text;
