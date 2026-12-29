-- =========================================================================
-- 0018 — I profili approvati li legge solo chi è approvato
-- Idempotente: cambia solo la condizione della policy, nessun dato viene toccato.
-- =========================================================================
-- Prima bastava che il profilo LETTO fosse approvato, senza controllare chi leggeva:
-- i profili approvati erano visibili anche senza login o con un account in attesa.
-- Restano invariati: ognuno legge il proprio profilo, gli admin li leggono tutti.

alter policy "profiles_select_own_or_approved" on public.profiles
  using (
    id = auth.uid()
    or is_admin()
    or (status = 'approvato' and is_approved())
  );

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- alter policy "profiles_select_own_or_approved" on public.profiles
--   using (id = auth.uid() or is_admin() or status = 'approvato');
