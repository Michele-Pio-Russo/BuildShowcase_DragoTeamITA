-- =========================================================
-- Policy di eliminazione per i loadout (se non già presente)
-- =========================================================

drop policy if exists "loadouts_delete_admin_or_author" on loadouts;

create policy "loadouts_delete_admin_or_author" on loadouts
  for delete using (is_admin() or (is_editor_or_admin() and author_id = auth.uid()));
