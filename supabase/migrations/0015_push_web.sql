-- Nota di archivio: consegnata nell'app come 0013_push_web.sql, già in produzione.
-- Rinumerata 0015 perché 0013 è usato da necramech_kdrive_railjack.
-- =========================================================================
-- 0013 — Notifiche web (iPhone web app, browser PC) + avvisi in tempo reale per il .exe
-- Additiva e idempotente. Android NON cambia: l'invio a Expo resta identico,
-- si aggiunge solo una chiamata alla Edge Function "send-web-push".
-- =========================================================================

-- ---------- 1) Sottoscrizioni web ----------
create table if not exists web_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  platform text not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists web_push_subs_user_idx on web_push_subscriptions (user_id);
alter table web_push_subscriptions enable row level security;  -- nessuna policy: scrittura solo via funzioni, lettura solo dalla Edge Function

create or replace function register_web_push(p_endpoint text, p_p256dh text, p_auth text, p_platform text default 'web')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  if p_endpoint !~ '^https://' then raise exception 'Endpoint non valido'; end if;
  insert into web_push_subscriptions (user_id, endpoint, p256dh, auth, platform)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_platform, 'web'))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
        platform = excluded.platform, updated_at = now();
end;
$$;

create or replace function unregister_web_push(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from web_push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end;
$$;

revoke execute on function register_web_push(text, text, text, text) from public, anon;
grant execute on function register_web_push(text, text, text, text) to authenticated;
revoke execute on function unregister_web_push(text) from public, anon;
grant execute on function unregister_web_push(text) to authenticated;

-- ---------- 2) Configurazione privata (indirizzo della funzione + segreto condiviso) ----------
create table if not exists push_config (
  key text primary key,
  value text not null
);
alter table push_config enable row level security;  -- nessuna policy: la leggono solo le funzioni del database

-- ---------- 3) send_push: Expo come prima + Web Push ----------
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
  v_url text;
  v_secret text;
begin
  if p_user_ids is null or coalesce(array_length(p_user_ids, 1), 0) = 0 then
    return;
  end if;

  -- Android (Expo): invariato
  begin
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
    raise warning 'send_push (expo): %', sqlerrm;
  end;

  -- Web (iPhone web app, browser): solo se ci sono sottoscrizioni e la funzione è configurata
  begin
    select value into v_url from push_config where key = 'web_push_url';
    select value into v_secret from push_config where key = 'web_push_secret';
    if v_url is not null and v_secret is not null
       and exists (select 1 from web_push_subscriptions w where w.user_id = any (p_user_ids)) then
      perform net.http_post(
        url := v_url,
        body := jsonb_build_object('user_ids', to_jsonb(p_user_ids), 'title', p_title, 'body', p_body, 'data', p_data),
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret)
      );
    end if;
  exception when others then
    raise warning 'send_push (web): %', sqlerrm;
  end;
end;
$$;

revoke execute on function send_push(uuid[], text, text, jsonb, text) from public, anon, authenticated;

-- ---------- 4) Tempo reale per il programma Windows ----------
-- La nuova build si riconosce dalla riga che il trigger scrive in build_push_sent (una sola volta per build).
drop policy if exists "build_push_sent_select_approved" on build_push_sent;
create policy "build_push_sent_select_approved" on build_push_sent
  for select using (is_approved());

do $$
declare t text;
begin
  foreach t in array array['build_push_sent', 'profiles', 'comment_reports'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---- ROLLBACK (solo se serve) ----
-- drop policy if exists "build_push_sent_select_approved" on build_push_sent;
-- alter publication supabase_realtime drop table public.build_push_sent, public.profiles, public.comment_reports;
-- drop function if exists register_web_push(text, text, text, text), unregister_web_push(text);
-- drop table if exists web_push_subscriptions, push_config;
-- (poi rieseguire la send_push della migrazione 0012)
