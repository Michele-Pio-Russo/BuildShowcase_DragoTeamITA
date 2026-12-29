-- =========================================================================
-- 0012 — Notifiche push
-- Invio direttamente dal database (trigger -> pg_net -> servizio push di Expo):
-- nessuna Edge Function da pubblicare. Nessuna chiave segreta nel codice dell'app.
-- Additiva e idempotente: nessun dato esistente viene toccato.
-- Regole: nuova build pubblicata -> tutti gli approvati (tranne l'autore);
--         nuova registrazione in attesa e nuova segnalazione -> solo admin.
--         Nessuna push per commenti o account approvato.
-- Ogni trigger è protetto: se l'invio fallisce, build/registrazioni/segnalazioni
-- vengono salvate lo stesso (l'errore diventa solo un WARNING nei log).
-- =========================================================================

create extension if not exists pg_net with schema extensions;

-- ---------- 1) Token dei dispositivi ----------
create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  token text not null unique,
  platform text not null default 'android',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_tokens_user_idx on push_tokens (user_id);

alter table push_tokens enable row level security;

-- Ognuno può solo leggere i propri token. Scrittura solo tramite le funzioni qui sotto.
drop policy if exists "push_tokens_select_own" on push_tokens;
create policy "push_tokens_select_own" on push_tokens
  for select using (user_id = auth.uid());

-- Registro "già avvisati": una build genera una sola notifica, anche se viene
-- rimessa in bozza e ripubblicata.
create table if not exists build_push_sent (
  build_id uuid primary key references builds(id) on delete cascade,
  sent_at timestamptz not null default now()
);
alter table build_push_sent enable row level security;  -- nessuna policy: lo usa solo il trigger

-- ---------- 2) Registrazione / rimozione del token (chiamate dall'app) ----------
-- SECURITY DEFINER: se lo stesso telefono passa da un account a un altro, il token
-- cambia proprietario senza scontrarsi con la RLS.
create or replace function register_push_token(p_token text, p_platform text default 'android')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  if p_token !~ '^(Exponent|Expo)PushToken\[.+\]$' then
    raise exception 'Token push non valido';
  end if;

  insert into push_tokens (user_id, token, platform)
  values (auth.uid(), p_token, coalesce(p_platform, 'android'))
  on conflict (token) do update
    set user_id = auth.uid(), platform = excluded.platform, updated_at = now();
end;
$$;

create or replace function unregister_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from push_tokens where token = p_token and user_id = auth.uid();
end;
$$;

revoke execute on function register_push_token(text, text) from public;
revoke execute on function register_push_token(text, text) from anon;
grant execute on function register_push_token(text, text) to authenticated;
revoke execute on function unregister_push_token(text) from public;
revoke execute on function unregister_push_token(text) from anon;
grant execute on function unregister_push_token(text) to authenticated;

-- ---------- 3) Invio (interno: non chiamabile dall'app) ----------
-- Spedisce a Expo a gruppi da 100 messaggi (limite del servizio). Solo utenti approvati.
create or replace function send_push(
  p_user_ids uuid[],
  p_title text,
  p_body text,
  p_data jsonb default '{}'::jsonb,
  p_channel text default 'novita'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch jsonb;
begin
  if p_user_ids is null or coalesce(array_length(p_user_ids, 1), 0) = 0 then
    return;
  end if;

  for v_batch in
    select jsonb_agg(jsonb_build_object(
             'to', s.token,
             'title', p_title,
             'body', p_body,
             'data', p_data,
             'sound', 'default',
             'channelId', p_channel,
             'priority', 'high'
           ))
    from (
      select t.token,
             (row_number() over (order by t.id) - 1) / 100 as grp
      from push_tokens t
      join profiles p on p.id = t.user_id
      where t.user_id = any (p_user_ids)
        and p.status = 'approvato'
    ) s
    group by s.grp
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_batch,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
  end loop;
exception when others then
  raise warning 'send_push: %', sqlerrm;
end;
$$;

revoke execute on function send_push(uuid[], text, text, jsonb, text) from public;
revoke execute on function send_push(uuid[], text, text, jsonb, text) from anon;
revoke execute on function send_push(uuid[], text, text, jsonb, text) from authenticated;

-- ---------- 4) Nuova build pubblicata -> tutti gli approvati ----------
create or replace function notify_new_build()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
  v_label text;
  v_cat text;
  v_author text;
  v_rows int;
begin
  if new.status <> 'pubblicata' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'pubblicata' then
    return new;
  end if;

  insert into build_push_sent (build_id) values (new.id) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return new;
  end if;

  select slug, label into v_slug, v_label from categories where id = new.category_id;
  v_cat := case v_slug
    when 'warframe' then 'Warframe'
    when 'arma_primaria' then 'Arma primaria'
    when 'arma_secondaria' then 'Arma secondaria'
    when 'arma_melee' then 'Arma melee'
    when 'arma_exalted' then 'Arma Exalted'
    when 'companion' then 'Companion'
    when 'arma_companion' then 'Arma del companion'
    when 'archgun' then 'Archgun'
    when 'archmelee' then 'Archmelee'
    when 'archwing' then 'Archwing'
    else coalesce(v_label, '')
  end;
  select username into v_author from profiles where id = new.author_id;

  perform send_push(
    array(select id from profiles where status = 'approvato' and id <> new.author_id),
    'Nuova build: ' || new.title,
    v_cat || ' · ' || new.item_name || ' · di ' || coalesce(v_author, '—'),
    jsonb_build_object('type', 'build', 'id', new.id),
    'novita'
  );
  return new;
exception when others then
  raise warning 'notify_new_build: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_push_new_build on builds;
create trigger trg_push_new_build
  after insert or update of status on builds
  for each row execute function notify_new_build();

-- ---------- 5) Nuova registrazione in attesa -> admin ----------
create or replace function notify_new_pending_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform send_push(
    array(select id from profiles where role = 'admin' and status = 'approvato' and id <> new.id),
    'Nuova richiesta di accesso',
    new.username || ' è in attesa di approvazione',
    jsonb_build_object('type', 'utenti'),
    'admin'
  );
  return new;
exception when others then
  raise warning 'notify_new_pending_user: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_push_new_pending on profiles;
create trigger trg_push_new_pending
  after insert on profiles
  for each row
  when (new.status = 'pending')
  execute function notify_new_pending_user();

-- ---------- 6) Nuova segnalazione di commento -> admin ----------
-- Se il commento ha già una segnalazione aperta, non si rimanda la notifica (niente spam).
create or replace function notify_new_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_snippet text;
begin
  if exists (
    select 1 from comment_reports r
    where r.comment_id = new.comment_id and r.id <> new.id and r.status = 'aperta'
  ) then
    return new;
  end if;

  select left(regexp_replace(c.content, '\s+', ' ', 'g'), 90)
    into v_snippet
    from comments c where c.id = new.comment_id;

  perform send_push(
    array(select id from profiles where role = 'admin' and status = 'approvato' and id <> new.reporter_id),
    'Commento segnalato',
    coalesce('“' || v_snippet || '”', 'Un commento è stato segnalato'),
    jsonb_build_object('type', 'segnalazioni'),
    'admin'
  );
  return new;
exception when others then
  raise warning 'notify_new_report: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_push_new_report on comment_reports;
create trigger trg_push_new_report
  after insert on comment_reports
  for each row execute function notify_new_report();

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- drop trigger if exists trg_push_new_build on builds;
-- drop trigger if exists trg_push_new_pending on profiles;
-- drop trigger if exists trg_push_new_report on comment_reports;
-- drop function if exists notify_new_build(), notify_new_pending_user(), notify_new_report();
-- drop function if exists send_push(uuid[], text, text, jsonb, text);
-- drop function if exists register_push_token(text, text), unregister_push_token(text);
-- drop table if exists build_push_sent, push_tokens;
