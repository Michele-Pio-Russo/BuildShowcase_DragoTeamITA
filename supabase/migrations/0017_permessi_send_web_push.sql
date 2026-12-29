-- 0017 — Permessi minimi per la Edge Function send-web-push (service_role)
-- Già in produzione dal 29 dicembre 2026. Idempotente.
grant select, delete on public.web_push_subscriptions to service_role;
grant select (id, status) on public.profiles to service_role;

-- ---- ROLLBACK (solo se serve tornare indietro) ----
-- revoke select, delete on public.web_push_subscriptions from service_role;
-- revoke select (id, status) on public.profiles from service_role;
