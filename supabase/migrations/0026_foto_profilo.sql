-- =========================================================================
-- 0026 — Foto profilo
-- =========================================================================
-- La colonna profiles.avatar_url esiste dalla 0001 ma nessuno la usava: nel bucket delle build
-- caricano solo editor e admin. Qui c'è un bucket a parte, con UN file per persona:
--   avatars/<id utente>/avatar   (sostituito a ogni cambio; l'indirizzo finisce con ?v=<numero>)
-- Additiva e idempotente: nessun dato viene toccato. Va applicata prima del sito 1.13.0.

begin;

-- ---------- 1) Bucket: indirizzi pubblici come per le build, solo foto già ridotte ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------- 2) Chi può scrivere ----------
-- Carica e sostituisce solo la propria foto, da approvato.
drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects
  for insert with check (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar'
                         and public.is_approved());

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects
  for update using (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar'
                    and public.is_approved())
  with check (bucket_id = 'avatars' and name = auth.uid()::text || '/avatar'
              and public.is_approved());

-- Togliere la propria resta sempre possibile; un admin può togliere quella di chiunque.
-- La lettura serve all'API per sostituire ed eliminare: le foto si vedono dall'indirizzo pubblico.
drop policy if exists "avatars_select_own_or_admin" on storage.objects;
create policy "avatars_select_own_or_admin" on storage.objects
  for select using (bucket_id = 'avatars'
                    and (name = auth.uid()::text || '/avatar' or public.is_admin()));

drop policy if exists "avatars_delete_own_or_admin" on storage.objects;
create policy "avatars_delete_own_or_admin" on storage.objects
  for delete using (bucket_id = 'avatars'
                    and (name = auth.uid()::text || '/avatar' or public.is_admin()));

-- ---------- 3) Nel profilo solo la propria foto ----------
-- Come nella 0022, ma prima bastava un indirizzo https qualsiasi: un'immagine su un altro sito
-- avrebbe fatto conoscere a quel sito l'indirizzo IP di chi legge.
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
       and new.avatar_url !~ ('^https://aiszufekeeotmyaaaiuj\.supabase\.co/storage/v1/object/public/avatars/'
                              || new.id::text || '/avatar(\?v=[0-9]{1,15})?$') then
      raise exception 'Indirizzo dell''avatar non valido.' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$function$;

commit;

-- ---------- ROLLBACK (solo se serve tornare indietro) ----------
-- begin;
-- drop policy if exists "avatars_insert_own" on storage.objects;
-- drop policy if exists "avatars_update_own" on storage.objects;
-- drop policy if exists "avatars_select_own_or_admin" on storage.objects;
-- drop policy if exists "avatars_delete_own_or_admin" on storage.objects;
-- update public.profiles set avatar_url = null where avatar_url is not null;
-- commit;
-- Rieseguire guard_profile_fields() dalla 0022 (create or replace).
-- Il bucket «avatars» si svuota e si elimina dalla pagina Storage di Supabase (non via SQL).
