-- =========================================================================
-- 0022 — Regole di scrittura più precise
-- =========================================================================
-- Allinea il database a ciò che sito e app già fanno: autore, contatori, limiti dei
-- testi, immagini e dispositivi per le notifiche.
-- Da eseguire tutta insieme. Idempotente: si può rieseguire.
-- Non elimina né modifica alcun dato esistente; i limiti valgono solo per ciò che cambia.

begin;

-- ---------- 1) Build e loadout: chi crea è l'autore ----------
drop policy if exists "builds_insert_editor_admin" on public.builds;
create policy "builds_insert_editor_admin" on public.builds
  for insert with check (is_editor_or_admin() and is_approved() and author_id = auth.uid());

drop policy if exists "loadouts_insert_editor_admin" on public.loadouts;
create policy "loadouts_insert_editor_admin" on public.loadouts
  for insert with check (is_editor_or_admin() and is_approved() and author_id = auth.uid());

-- Autore, data di creazione e contatori li gestisce solo il database. Gli editor continuano
-- a poter modificare le build altrui. SECURITY INVOKER di proposito: current_user distingue
-- le richieste dei client da increment_views, preferiti ed eliminazione account.
create or replace function public.guard_content_write()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.saves_count := 0;
    if tg_table_name = 'builds' then new.views_count := 0; end if;
  else
    new.id := old.id;
    new.author_id := old.author_id;
    new.created_at := old.created_at;
    new.saves_count := old.saves_count;
    if tg_table_name = 'builds' then new.views_count := old.views_count; end if;
  end if;

  if char_length(new.title) > 200 and (tg_op = 'INSERT' or new.title is distinct from old.title) then
    raise exception 'Il titolo può avere al massimo 200 caratteri.' using errcode = '22001';
  end if;
  if length(to_jsonb(new)::text) > 200000
     and (tg_op = 'INSERT' or length(to_jsonb(new)::text) > length(to_jsonb(old)::text)) then
    raise exception 'Il testo è troppo lungo.' using errcode = '22001';
  end if;
  return new;
end;
$function$;

-- Il nome li fa partire prima di trg_build_update / trg_loadout_update (ordine alfabetico).
drop trigger if exists trg_a_guard_write on public.builds;
create trigger trg_a_guard_write before insert or update on public.builds
  for each row execute function public.guard_content_write();

drop trigger if exists trg_a_guard_write on public.loadouts;
create trigger trg_a_guard_write before insert or update on public.loadouts
  for each row execute function public.guard_content_write();

-- ---------- 2) Commenti, segnalazioni e tag ----------
drop policy if exists "comments_update_delete_own_or_admin" on public.comments;
create policy "comments_update_delete_own_or_admin" on public.comments
  for update using (is_approved() and (author_id = auth.uid() or is_admin()))
  with check (is_approved() and (author_id = auth.uid() or is_admin()));

-- Di un commento si può cambiare solo il testo.
revoke update on public.comments from anon, authenticated;
grant update (content) on public.comments to authenticated;

create or replace function public.guard_text_length()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
declare
  v_field text := tg_argv[0];
  v_max int := tg_argv[1]::int;
begin
  if current_user in ('anon', 'authenticated')
     and char_length(to_jsonb(new) ->> v_field) > v_max
     and (tg_op = 'INSERT' or (to_jsonb(new) ->> v_field) is distinct from (to_jsonb(old) ->> v_field)) then
    raise exception 'Testo troppo lungo (massimo % caratteri).', v_max using errcode = '22001';
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_a_text_length on public.comments;
create trigger trg_a_text_length before insert or update on public.comments
  for each row execute function public.guard_text_length('content', '2000');

drop trigger if exists trg_a_text_length on public.comment_reports;
create trigger trg_a_text_length before insert or update on public.comment_reports
  for each row execute function public.guard_text_length('reason', '500');

drop trigger if exists trg_a_text_length on public.tags;
create trigger trg_a_text_length before insert on public.tags
  for each row execute function public.guard_text_length('nome', '80');

-- ---------- 3) Preferiti e storico ----------
-- Togliere i propri preferiti resta sempre possibile.
drop policy if exists "favorites_owner" on public.favorites;
create policy "favorites_owner" on public.favorites
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and is_approved());
revoke update on public.favorites from anon, authenticated;

-- Lo storico lo mostrano solo a editor e admin sia il sito sia l'app.
drop policy if exists "build_history_select" on public.build_history;
create policy "build_history_select" on public.build_history
  for select using (is_editor_or_admin());

-- ---------- 4) Nome utente e avatar ----------
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if tg_op = 'INSERT' then
    -- alla registrazione si accorcia, per non far fallire l'iscrizione
    new.username := left(btrim(new.username), 40);
    return new;
  end if;
  if current_user in ('anon', 'authenticated') then
    if new.username is distinct from old.username
       and (btrim(new.username) = '' or char_length(new.username) > 40) then
      raise exception 'Il nome utente deve avere da 1 a 40 caratteri.' using errcode = '22001';
    end if;
    if new.avatar_url is distinct from old.avatar_url
       and (new.avatar_url !~ '^https://' or char_length(new.avatar_url) > 500) then
      raise exception 'Indirizzo dell''avatar non valido.' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_a_guard_profile on public.profiles;
create trigger trg_a_guard_profile before insert or update on public.profiles
  for each row execute function public.guard_profile_fields();

-- ---------- 5) Dispositivi per le notifiche ----------
-- Restano ammessi gli account in attesa (ricevono l'avviso di approvazione), non i rifiutati.
-- Al massimo 10 dispositivi per account: oltre, si toglie quello fermo da più tempo.
create or replace function public.register_push_token(p_token text, p_platform text default 'android')
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not exists (select 1 from profiles where id = auth.uid() and status <> 'rifiutato') then
    return;
  end if;
  if p_token is null or char_length(p_token) > 200 or p_token !~ '^(Exponent|Expo)PushToken\[.+\]$' then
    raise exception 'Token push non valido';
  end if;

  insert into push_tokens (user_id, token, platform)
  values (auth.uid(), p_token, left(coalesce(p_platform, 'android'), 20))
  on conflict (token) do update
    set user_id = auth.uid(), platform = excluded.platform, updated_at = now();

  delete from push_tokens where id in (
    select id from push_tokens
    where user_id = auth.uid() and token <> p_token
    order by updated_at desc offset 9
  );
end;
$function$;

-- Solo i servizi di notifica dei browser: Google, Mozilla, Microsoft, Apple.
create or replace function public.register_web_push(p_endpoint text, p_p256dh text, p_auth text, p_platform text default 'web')
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not exists (select 1 from profiles where id = auth.uid() and status <> 'rifiutato') then
    return;
  end if;
  if p_endpoint is null or char_length(p_endpoint) > 2000
     or p_endpoint !~ '^https://((fcm|android)\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/' then
    raise exception 'Endpoint non valido';
  end if;
  if char_length(p_p256dh) > 200 or char_length(p_auth) > 100 then
    raise exception 'Chiavi non valide';
  end if;

  insert into web_push_subscriptions (user_id, endpoint, p256dh, auth, platform)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(coalesce(p_platform, 'web'), 20))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
        platform = excluded.platform, updated_at = now();

  delete from web_push_subscriptions where id in (
    select id from web_push_subscriptions
    where user_id = auth.uid() and endpoint <> p_endpoint
    order by updated_at desc offset 9
  );
end;
$function$;

-- ---------- 6) Immagini ----------
-- Solo formati fotografici, massimo 20 MB. I file già caricati non cambiano e gli indirizzi
-- pubblici continuano a funzionare (il bucket resta pubblico).
update storage.buckets
   set file_size_limit = 20971520,
       allowed_mime_types = array['image/jpeg', 'image/jpg', 'image/png', 'image/webp',
                                  'image/gif', 'image/heic', 'image/heif', 'image/avif']
 where id = 'build-images';

-- La policy di lettura serve solo a elencare i file: agli editor.
drop policy if exists "build_images_public_read" on storage.objects;
drop policy if exists "build_images_editor_read" on storage.objects;
create policy "build_images_editor_read" on storage.objects
  for select using (bucket_id = 'build-images' and public.is_editor_or_admin());

-- Sostituire o eliminare un file: solo chi l'ha caricato o un admin.
drop policy if exists "build_images_editor_update_delete" on storage.objects;
create policy "build_images_editor_update_delete" on storage.objects
  for update using (bucket_id = 'build-images' and public.is_editor_or_admin()
                    and (owner_id = auth.uid()::text or public.is_admin()));

drop policy if exists "build_images_editor_delete" on storage.objects;
create policy "build_images_editor_delete" on storage.objects
  for delete using (bucket_id = 'build-images' and public.is_editor_or_admin()
                    and (owner_id = auth.uid()::text or public.is_admin()));

-- ---------- 7) search_path esplicito ----------
alter function public.handle_new_user() set search_path to 'public';

commit;

-- =========================================================================
-- ROLLBACK (solo se serve; ripristina lo stato precedente)
-- =========================================================================
-- begin;
-- drop trigger if exists trg_a_guard_write on public.builds;
-- drop trigger if exists trg_a_guard_write on public.loadouts;
-- drop trigger if exists trg_a_text_length on public.comments;
-- drop trigger if exists trg_a_text_length on public.comment_reports;
-- drop trigger if exists trg_a_text_length on public.tags;
-- drop trigger if exists trg_a_guard_profile on public.profiles;
-- drop function if exists public.guard_content_write();
-- drop function if exists public.guard_text_length();
-- drop function if exists public.guard_profile_fields();
-- grant update on public.comments, public.favorites to anon, authenticated;
-- update storage.buckets set file_size_limit = null, allowed_mime_types = null where id = 'build-images';
-- commit;
-- Policy: rieseguire i "create policy" di 0001 (builds_insert, comments_update, favorites_owner,
-- build_history_select), 0002_storage (build_images_*) e 0002d (loadouts_insert), dopo il drop.
-- Funzioni: rieseguire register_push_token della 0012 e register_web_push della 0015.
