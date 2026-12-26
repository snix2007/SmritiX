-- Optional additive SQL migration to enable instant live updates from Supabase Realtime
-- into the application server's SSE stream (/api/live/events).
-- Safe to run multiple times; does not modify tables, columns, or data.

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'exam_tracks',
    'accounts',
    'account_tracks',
    'topics',
    'question_banks',
    'questions',
    'syllabi'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
