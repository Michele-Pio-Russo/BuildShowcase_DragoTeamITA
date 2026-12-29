-- Versione intermedia di handle_build_update (sostituita dalla versione della 0010).
-- Scrive nello storico solo se cambia qualcosa di editoriale; SECURITY DEFINER perché
-- l'insert su build_history viene altrimenti bloccato dalla RLS.
create or replace function handle_build_update()
returns trigger
security definer
set search_path = public
as $$
declare
  old_json jsonb;
  new_json jsonb;
begin
  new.updated_at = now();

  old_json := to_jsonb(old) - 'views_count' - 'updated_at' - 'saves_count';
  new_json := to_jsonb(new) - 'views_count' - 'updated_at' - 'saves_count';

  if old_json is distinct from new_json then
    insert into build_history (build_id, editor_id, diff_summary)
    values (new.id, auth.uid(), 'Build aggiornata');
  end if;

  return new;
end;
$$ language plpgsql;
