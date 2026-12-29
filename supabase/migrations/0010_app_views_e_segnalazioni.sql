-- =========================================================================
-- 0010 — Visualizzazioni affidabili + segnalazione commenti
-- Tutte le istruzioni sono additive e idempotenti: nessun dato esistente viene toccato.
-- =========================================================================

-- ---------- 1) handle_build_update: updated_at cambia solo per modifiche editoriali ----------
-- Prima, anche un semplice +1 su views_count o saves_count spostava "Aggiornata" a oggi.
-- Ora, se cambiano solo i contatori, updated_at resta quello di prima.
-- (Storico invariato rispetto a 0008: si scrive solo se cambia qualcosa di editoriale.)
create or replace function handle_build_update()
returns trigger
security definer
set search_path = public
as $$
declare
  old_json jsonb;
  new_json jsonb;
begin
  old_json := to_jsonb(old) - 'views_count' - 'updated_at' - 'saves_count';
  new_json := to_jsonb(new) - 'views_count' - 'updated_at' - 'saves_count';

  if old_json is distinct from new_json then
    new.updated_at = now();
    insert into build_history (build_id, editor_id, diff_summary)
    values (new.id, auth.uid(), 'Build aggiornata');
  else
    new.updated_at = old.updated_at;
  end if;

  return new;
end;
$$ language plpgsql;

-- ---------- 2) increment_views: contatore visualizzazioni per tutti gli approvati ----------
-- Il sito prova a incrementare views_count dal client, ma la RLS lo permette solo a editor/admin.
-- Questa funzione gira con i permessi del proprietario (SECURITY DEFINER) e controlla da sola
-- che l'utente sia approvato e che la build sia visibile per lui.
create or replace function increment_views(p_build_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_approved() then
    return;
  end if;

  update builds
     set views_count = views_count + 1
   where id = p_build_id
     and (status = 'pubblicata' or author_id = auth.uid() or is_editor_or_admin());
end;
$$;

revoke execute on function increment_views(uuid) from public;
revoke execute on function increment_views(uuid) from anon;
grant execute on function increment_views(uuid) to authenticated;

-- ---------- 3) comment_reports: segnalazione dei commenti ----------
create table if not exists comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references comments(id) on delete cascade,
  reporter_id uuid not null references profiles(id) on delete cascade,
  reason text,
  status text not null default 'aperta' check (status in ('aperta', 'archiviata')),
  created_at timestamptz not null default now(),
  unique (comment_id, reporter_id)
);

create index if not exists comment_reports_status_idx on comment_reports (status, created_at desc);

alter table comment_reports enable row level security;

-- Chiunque sia approvato può segnalare (una volta per commento), a nome proprio.
drop policy if exists "comment_reports_insert" on comment_reports;
create policy "comment_reports_insert" on comment_reports
  for insert with check (reporter_id = auth.uid() and is_approved());

-- Solo gli admin vedono, archiviano o eliminano le segnalazioni.
drop policy if exists "comment_reports_admin_select" on comment_reports;
create policy "comment_reports_admin_select" on comment_reports
  for select using (is_admin());

drop policy if exists "comment_reports_admin_update" on comment_reports;
create policy "comment_reports_admin_update" on comment_reports
  for update using (is_admin()) with check (is_admin());

drop policy if exists "comment_reports_admin_delete" on comment_reports;
create policy "comment_reports_admin_delete" on comment_reports
  for delete using (is_admin());

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- drop table if exists comment_reports;
-- drop function if exists increment_views(uuid);
-- Per handle_build_update: rieseguire la versione di 0008_fix_storico_modifiche.sql
