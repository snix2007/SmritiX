-- Additive, idempotent migration to enable email & password sign-up / sign-in
-- on the existing public.accounts table.
-- Safe to run multiple times; does NOT drop, truncate, or modify any existing rows.

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Optional helper index for fast case-insensitive email lookup during sign-in
CREATE INDEX IF NOT EXISTS idx_accounts_email_lower
  ON public.accounts (LOWER(email));

-- Ensure the server role retains full access while keeping public/anon blocked
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.accounts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.account_tracks TO service_role;
REVOKE ALL ON TABLE public.accounts, public.account_tracks FROM anon, authenticated;
