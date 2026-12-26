-- Additive, idempotent migration to store a mandatory security question
-- and hashed security answer for password recovery without OTP/email.
-- Safe to run multiple times; does NOT drop, truncate, or modify any existing rows.

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS security_question TEXT,
  ADD COLUMN IF NOT EXISTS security_answer_hash TEXT;

-- Ensure server role retains access while public/anon stay blocked
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.accounts TO service_role;
REVOKE ALL ON TABLE public.accounts FROM anon, authenticated;
