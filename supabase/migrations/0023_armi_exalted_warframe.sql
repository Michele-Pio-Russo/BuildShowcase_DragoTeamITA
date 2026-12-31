-- =========================================================================
-- 0023 — Armi Exalted collegate alle build Warframe
-- =========================================================================
-- Una build Warframe può indicare una o più build «Arma Exalted» (Titania ne ha due).
-- Tabella di collegamento, come build_tags: builds non cambia, quindi restano validi trigger,
-- storico, eliminazione account e query esistenti di sito e app.
-- Se una delle due build viene eliminata sparisce solo il collegamento.
-- Nessun dato viene toccato. Idempotente. Eseguirla PRIMA di pubblicare il sito 1.6.0.

begin;

create table if not exists public.build_exalted_links (
  build_id uuid not null,
  exalted_build_id uuid not null,
  ordine int not null default 0,
  constraint build_exalted_links_pkey primary key (build_id, exalted_build_id),
  -- Nomi espliciti: sito e app li citano nelle query (due riferimenti alla stessa tabella).
  constraint build_exalted_links_build_id_fkey
    foreign key (build_id) references public.builds(id) on delete cascade,
  constraint build_exalted_links_exalted_build_id_fkey
    foreign key (exalted_build_id) references public.builds(id) on delete cascade
);

create index if not exists build_exalted_links_exalted_idx
  on public.build_exalted_links(exalted_build_id);

alter table public.build_exalted_links enable row level security;

revoke all on public.build_exalted_links from anon, authenticated;
grant select, insert, update, delete on public.build_exalted_links to authenticated;

-- Si legge se si può leggere la build Warframe (come build_mods).
drop policy if exists "build_exalted_links_select" on public.build_exalted_links;
create policy "build_exalted_links_select" on public.build_exalted_links
  for select using (
    is_approved() and exists (
      select 1 from public.builds b
      where b.id = build_exalted_links.build_id
        and (b.status = 'pubblicata' or b.author_id = auth.uid() or is_editor_or_admin())
    )
  );

-- Scrivono editor e admin, e solo da una build Warframe verso una build Arma Exalted.
drop policy if exists "build_exalted_links_write" on public.build_exalted_links;
create policy "build_exalted_links_write" on public.build_exalted_links
  for all using (is_editor_or_admin() and is_approved())
  with check (
    is_editor_or_admin() and is_approved()
    and exists (
      select 1 from public.builds b join public.categories c on c.id = b.category_id
      where b.id = build_exalted_links.build_id and c.slug = 'warframe'
    )
    and exists (
      select 1 from public.builds b join public.categories c on c.id = b.category_id
      where b.id = build_exalted_links.exalted_build_id and c.slug = 'arma_exalted'
    )
  );

commit;

-- L'API vede subito la nuova tabella.
notify pgrst, 'reload schema';

-- ---- ROLLBACK (solo se serve tornare indietro; elimina i collegamenti inseriti) ----
-- Prima riportare online il sito 1.5.1 (e l'app precedente), poi:
-- drop table if exists public.build_exalted_links;
-- notify pgrst, 'reload schema';
