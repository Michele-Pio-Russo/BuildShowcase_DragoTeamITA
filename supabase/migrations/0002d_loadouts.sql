-- Nota di archivio: consegnata come 0005_loadouts.sql, già in produzione. Rinominata perché la 0003
-- modifica queste tabelle e deve venire dopo. NON idempotente: non rieseguirla sul database esistente.
-- ============================================================
-- Archon Shards sui Warframe
-- ============================================================
alter table builds add column if not exists archon_shards text;

-- ============================================================
-- LOADOUT: combinazione completa Warframe + armi + companion
-- Ogni "slot" può puntare a una build esistente nell'archivio
-- (link) oppure a un semplice nome inserito al volo (testo).
-- ============================================================

create table loadouts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author_id uuid not null references profiles(id),
  status build_status not null default 'bozza',
  image_url text,
  notes_md text default '',

  -- Warframe: o link a una build esistente, o dati inseriti al momento
  warframe_build_id uuid references builds(id) on delete set null,
  warframe_item_name text,
  warframe_forma text,
  warframe_polarity text,
  warframe_aura text,
  warframe_exilus text,
  warframe_arcane text,
  warframe_archon_shards text,
  warframe_focus_school text,

  -- Companion (+ relativa arma)
  companion_build_id uuid references builds(id) on delete set null,
  companion_item_name text,
  companion_weapon_build_id uuid references builds(id) on delete set null,
  companion_weapon_item_name text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index loadouts_status_idx on loadouts(status);
create index loadouts_author_idx on loadouts(author_id);

-- Armi consigliate (primarie/secondarie/melee), una o più per slot
create table loadout_weapons (
  id uuid primary key default gen_random_uuid(),
  loadout_id uuid not null references loadouts(id) on delete cascade,
  slot text not null check (slot in ('primaria', 'secondaria', 'melee')),
  build_id uuid references builds(id) on delete set null,
  item_name text,
  ordine int not null default 0
);

create index loadout_weapons_loadout_idx on loadout_weapons(loadout_id);

-- updated_at automatico
create or replace function handle_loadout_update()
returns trigger
language plpgsql
security definer
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_loadout_update
  before update on loadouts
  for each row
  execute function handle_loadout_update();

-- ---------- RLS ----------
alter table loadouts enable row level security;
alter table loadout_weapons enable row level security;

create policy "loadouts_select_published_or_own" on loadouts
  for select using (
    is_approved() and (
      status = 'pubblicata'
      or author_id = auth.uid()
      or is_editor_or_admin()
    )
  );

create policy "loadouts_insert_editor_admin" on loadouts
  for insert with check (is_editor_or_admin() and is_approved());

create policy "loadouts_update_editor_admin" on loadouts
  for update using (is_editor_or_admin() and is_approved());

create policy "loadouts_delete_admin_or_author" on loadouts
  for delete using (is_admin() or (is_editor_or_admin() and author_id = auth.uid()));

create policy "loadout_weapons_select" on loadout_weapons
  for select using (
    exists (
      select 1 from loadouts l
      where l.id = loadout_weapons.loadout_id
        and (l.status = 'pubblicata' or l.author_id = auth.uid() or is_editor_or_admin())
    ) and is_approved()
  );

create policy "loadout_weapons_write" on loadout_weapons
  for all using (is_editor_or_admin() and is_approved())
  with check (is_editor_or_admin() and is_approved());

-- Nota: le tabelle create qui ereditano automaticamente i permessi di base
-- (GRANT) grazie alle "alter default privileges" impostate in 0003_grants.sql.
