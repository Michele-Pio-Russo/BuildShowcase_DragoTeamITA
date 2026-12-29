-- =========================================================================
-- 0021 — I poteri di admin ed editor valgono solo per gli account approvati
-- =========================================================================
-- Prima si controllava solo il ruolo: un admin o editor rifiutato (o in attesa) conservava
-- i poteri chiamando direttamente l'API, e un admin poteva anche riapprovarsi da solo.
-- Policy, trigger e funzioni che usano questi controlli si aggiornano da soli.
-- Idempotente: nessun dato viene toccato. Non serve modificare sito o app.

begin;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path to 'public'
as $function$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin' and status = 'approvato'
  );
$function$;

create or replace function public.is_editor_or_admin()
returns boolean
language sql
security definer
set search_path to 'public'
as $function$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('editor', 'admin') and status = 'approvato'
  );
$function$;

commit;

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- Rieseguire is_admin() e is_editor_or_admin() dalla 0001 (create or replace).
