-- =========================================================================
-- 0019 — Eliminazione del proprio account
-- =========================================================================
-- Chi si elimina perde account, profilo, commenti, preferiti, segnalazioni fatte,
-- dispositivi per le notifiche e BOZZE. Build e loadout pubblicati e lo storico
-- restano senza autore (author_id / editor_id null): sito e app mostrano "utente rimosso".
-- Da eseguire tutta insieme, prima del codice del sito 1.3.0. Idempotente: si può rieseguire.
-- La migrazione in sé non elimina né modifica alcun dato.

begin;

-- ---------- 1) L'autore può mancare ----------
alter table public.builds alter column author_id drop not null;
alter table public.loadouts alter column author_id drop not null;
alter table public.build_history alter column editor_id drop not null;

-- ---------- 2) Togliere l'autore non è una modifica editoriale ----------
-- Come la 0014, ma ignora anche author_id: niente riga di storico e updated_at invariato.
create or replace function public.handle_build_update()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  old_json jsonb;
  new_json jsonb;
begin
  old_json := to_jsonb(old) - 'views_count' - 'updated_at' - 'saves_count' - 'author_id';
  new_json := to_jsonb(new) - 'views_count' - 'updated_at' - 'saves_count' - 'author_id';

  if old_json is distinct from new_json then
    new.updated_at = now();
    if auth.uid() is not null then
      insert into build_history (build_id, editor_id, diff_summary)
      values (new.id, auth.uid(), 'Build aggiornata');
    end if;
  else
    new.updated_at = old.updated_at;
  end if;

  return new;
end;
$function$;

-- Stessa regola per i loadout. Prima updated_at cambiava anche a ogni preferito.
-- Un salvataggio dal form senza modifiche ora non cambia la data, come già per le build.
create or replace function public.handle_loadout_update()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if (to_jsonb(old) - 'updated_at' - 'saves_count' - 'author_id')
     is distinct from (to_jsonb(new) - 'updated_at' - 'saves_count' - 'author_id') then
    new.updated_at = now();
  else
    new.updated_at = old.updated_at;
  end if;
  return new;
end;
$function$;

-- ---------- 3) Eliminazione vera e propria (interna: non chiamabile dai client) ----------
create or replace function public.erase_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  -- segnalazioni sui commenti e risposte annidate partono a cascata
  delete from comments where author_id = p_user_id;

  delete from loadouts where author_id = p_user_id and status = 'bozza';
  delete from builds where author_id = p_user_id and status = 'bozza';

  update loadouts set author_id = null where author_id = p_user_id;
  update builds set author_id = null where author_id = p_user_id;
  update build_history set editor_id = null where editor_id = p_user_id;

  -- a cascata: profilo, preferiti, segnalazioni fatte, notifiche, sessioni
  delete from auth.users where id = p_user_id;
end;
$function$;

revoke execute on function public.erase_account(uuid) from public, anon, authenticated, service_role;

-- ---------- 4) Eliminare il proprio account ----------
-- Nessun parametro: si può eliminare solo se stessi. Serve un accesso con password
-- fatto negli ultimi 10 minuti, così una sessione lasciata aperta non basta.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Devi accedere per eliminare il tuo account.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as m
    where m ->> 'method' = 'password'
      and to_timestamp((m ->> 'timestamp')::double precision) > now() - interval '10 minutes'
  ) then
    raise exception 'Per sicurezza inserisci di nuovo la password e riprova.';
  end if;

  -- blocca gli admin: due eliminazioni insieme non devono lasciare il clan senza admin
  perform 1 from profiles where role = 'admin' and status = 'approvato' order by id for update;
  if exists (select 1 from profiles where id = v_uid and role = 'admin' and status = 'approvato')
     and not exists (
       select 1 from profiles where role = 'admin' and status = 'approvato' and id <> v_uid
     ) then
    raise exception 'Sei l’unico admin: nomina un altro admin prima di eliminare il tuo account.';
  end if;

  perform erase_account(v_uid);
end;
$function$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- ---------- 5) Admin: eliminare un rifiutato anche se ha pubblicato ----------
-- Come la 0011, ma build e loadout pubblicati restano senza autore invece di bloccare
-- l'eliminazione. In più l'admin che elimina deve essere approvato.
create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_role user_role;
  v_status user_status;
begin
  if not (is_admin() and is_approved()) then
    raise exception 'Solo un admin può eliminare un account' using errcode = '42501';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Non puoi eliminare il tuo stesso account da qui.';
  end if;

  select role, status into v_role, v_status from profiles where id = p_user_id;
  if not found then
    raise exception 'Utente non trovato.';
  end if;
  if v_role = 'admin' then
    raise exception 'Un admin non può essere eliminato dall’app.';
  end if;
  if v_status <> 'rifiutato' then
    raise exception 'Si possono eliminare solo gli utenti rifiutati.';
  end if;

  perform erase_account(p_user_id);
end;
$function$;

revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

commit;

-- ---- ROLLBACK (solo se serve tornare indietro; gli account eliminati non tornano) ----
-- drop function if exists public.delete_own_account();
-- Rieseguire admin_delete_user dalla 0011 e handle_build_update dalla 0014, poi:
-- drop function if exists public.erase_account(uuid);
-- create or replace function public.handle_loadout_update() returns trigger
--   language plpgsql security definer as $$ begin new.updated_at = now(); return new; end; $$;
-- Solo se non ci sono righe senza autore:
-- alter table public.builds alter column author_id set not null;
-- alter table public.loadouts alter column author_id set not null;
-- alter table public.build_history alter column editor_id set not null;
