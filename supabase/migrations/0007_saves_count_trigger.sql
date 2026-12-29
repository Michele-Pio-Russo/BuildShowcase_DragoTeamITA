-- =========================================================
-- saves_count mantenuto da un trigger, non più dal client
-- =========================================================
-- Prima, il sito provava ad aggiornare builds.saves_count/loadouts.saves_count
-- direttamente dal browser. Ma la policy di UPDATE su builds richiede
-- is_editor_or_admin(), quindi per un membro normale quell'update veniva
-- bloccato in silenzio dalla RLS (nessun errore, il numero semplicemente
-- non cambiava). Un trigger SECURITY DEFINER bypassa questo problema:
-- gira con i permessi del proprietario della funzione, non dell'utente
-- che ha cliccato "Salva".

create or replace function handle_favorite_change()
returns trigger
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.build_id is not null then
      update builds set saves_count = saves_count + 1 where id = new.build_id;
    elsif new.loadout_id is not null then
      update loadouts set saves_count = saves_count + 1 where id = new.loadout_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.build_id is not null then
      update builds set saves_count = greatest(0, saves_count - 1) where id = old.build_id;
    elsif old.loadout_id is not null then
      update loadouts set saves_count = greatest(0, saves_count - 1) where id = old.loadout_id;
    end if;
    return old;
  end if;
  return null;
end;
$$ language plpgsql;

drop trigger if exists trg_favorite_change on favorites;
create trigger trg_favorite_change
after insert or delete on favorites
for each row execute function handle_favorite_change();

-- Ricalcolo dei contatori esistenti, per correggere quelli già sballati
-- a causa del bug (i preferiti già salvati dai membri che non avevano
-- mai incrementato correttamente il contatore)
update builds b set saves_count = (
  select count(*) from favorites f where f.build_id = b.id
);
update loadouts l set saves_count = (
  select count(*) from favorites f where f.loadout_id = l.id
);
