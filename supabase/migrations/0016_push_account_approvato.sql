-- Nota di archivio: consegnata nell'app come 0014_push_account_approvato.sql, già in produzione.
-- Rinumerata 0016 perché 0014 è usato da handle_build_update_robusto. La "0013" citata sotto è la 0015.
-- 0014 — Notifica "account approvato" all'utente (usa send_push della 0013: Android + web).
-- Additiva e idempotente. Se l'invio fallisce, l'approvazione viene salvata lo stesso.
create or replace function notify_account_approved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approvato' and old.status is distinct from 'approvato' then
    perform send_push(
      array[new.id],
      'Account approvato',
      'Benvenuto nel clan! Ora puoi consultare tutte le build.',
      jsonb_build_object('type', 'account'),
      'novita'
    );
  end if;
  return new;
exception when others then
  raise warning 'notify_account_approved: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_push_account_approved on profiles;
create trigger trg_push_account_approved
  after update of status on profiles
  for each row execute function notify_account_approved();

-- ROLLBACK:
-- drop trigger if exists trg_push_account_approved on profiles;
-- drop function if exists notify_account_approved();
