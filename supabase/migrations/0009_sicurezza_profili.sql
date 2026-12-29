-- Nota di archivio: consegnata come 06_FIX_SICUREZZA_PROFILI.sql, è la versione in produzione.
-- Il file 0009 nella cartella dell'app è una variante diversa: non eseguirla in aggiunta a questa.
-- =====================================================================
-- Fix di sicurezza: impedire a un utente di cambiarsi ruolo o stato
-- =====================================================================
-- Problema: la policy "profiles_update_own_basic_fields" permette a ogni utente
-- di aggiornare la PROPRIA riga di profiles, senza limitare le colonne.
-- Quindi chiunque potrebbe, con una chiamata diretta all'API, impostare il proprio
-- role = 'admin' e status = 'approvato'. Con l'app mobile (che ha la anon key) il
-- rischio è lo stesso del sito, ma conviene chiuderlo prima di pubblicare.
--
-- Soluzione: un trigger che blocca la modifica di role e status se chi la fa non è admin.
-- auth.uid() è null quando si lavora dall'SQL Editor di Supabase, quindi le modifiche
-- manuali dal database continuano a funzionare.
--
-- Dopo averlo eseguito, prova da admin dal sito: cambiare un ruolo o approvare un utente
-- deve funzionare come prima.
-- =====================================================================

create or replace function protect_profile_privileged_fields()
returns trigger
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Solo un amministratore può modificare ruolo e stato di un account';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_protect_profile_privileged_fields on profiles;
create trigger trg_protect_profile_privileged_fields
  before update on profiles
  for each row execute function protect_profile_privileged_fields();
