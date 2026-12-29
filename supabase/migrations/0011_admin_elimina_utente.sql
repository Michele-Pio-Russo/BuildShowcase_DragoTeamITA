-- =========================================================================
-- 0011 — Eliminazione di un utente rifiutato (solo admin)
-- =========================================================================
-- Cancella davvero l'account (auth.users; il profilo e i preferiti partono a cascata),
-- così la persona potrà registrarsi di nuovo con la stessa email e lo stesso nome utente.
-- Regole: solo un admin; mai se stessi né un altro admin; solo utenti con stato 'rifiutato';
-- non se hanno pubblicato build o loadout, o compaiono nello storico modifiche
-- (quei dati puntano al profilo senza cancellazione a cascata).
-- I suoi commenti vengono eliminati (con le segnalazioni che li riguardano e le risposte
-- scritte da altri sotto quei commenti), così come le segnalazioni fatte da lui e i suoi preferiti.
-- Idempotente: si può rieseguire.

create or replace function admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role user_role;
  v_status user_status;
begin
  if not is_admin() then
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

  if exists (select 1 from builds where author_id = p_user_id)
     or exists (select 1 from loadouts where author_id = p_user_id)
     or exists (select 1 from build_history where editor_id = p_user_id) then
    raise exception 'Questo utente ha già pubblicato build o loadout e non può essere eliminato. Lascialo come rifiutato.';
  end if;

  -- commenti dell'utente (le segnalazioni su di essi e le risposte annidate partono a cascata)
  delete from comments where author_id = p_user_id;
  -- segnalazioni fatte dall'utente su commenti di altri
  delete from comment_reports where reporter_id = p_user_id;

  delete from auth.users where id = p_user_id;
end;
$$;

revoke execute on function admin_delete_user(uuid) from public;
revoke execute on function admin_delete_user(uuid) from anon;
grant execute on function admin_delete_user(uuid) to authenticated;

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- drop function if exists admin_delete_user(uuid);
