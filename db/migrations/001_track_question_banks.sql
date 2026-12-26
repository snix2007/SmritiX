-- Idempotent migration for SmritiX track-scoped question banks and relational roster.
-- Safe to run multiple times: uses CREATE TABLE IF NOT EXISTS and ON CONFLICT DO NOTHING.
-- Does NOT drop, truncate, or overwrite any existing data.
-- Geniffy continues to manage student memory spaces, recall briefings, mastery corrections, and batch events.

CREATE TABLE IF NOT EXISTS exam_tracks (
  code TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_bn TEXT NOT NULL,
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  student_code TEXT UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
  batch_code TEXT NOT NULL,
  batch_name TEXT NOT NULL,
  exam_track_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS account_tracks (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  track_code TEXT NOT NULL REFERENCES exam_tracks(code) ON DELETE RESTRICT,
  PRIMARY KEY (account_id, track_code)
);

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  subject_bn TEXT NOT NULL,
  topic_en TEXT NOT NULL,
  topic_bn TEXT NOT NULL,
  exam_tag TEXT NOT NULL,
  accent_key TEXT NOT NULL CHECK (accent_key IN ('maths', 'physics', 'chemistry')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_banks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  track_code TEXT NOT NULL REFERENCES exam_tracks(code) ON DELETE RESTRICT,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  uploaded_by TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  source_type TEXT NOT NULL CHECK (source_type IN ('pdf', 'text')),
  source_filename TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')) DEFAULT 'draft',
  question_count INTEGER NOT NULL DEFAULT 0 CHECK (question_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  bank_id TEXT REFERENCES question_banks(id) ON DELETE CASCADE,
  track_code TEXT NOT NULL REFERENCES exam_tracks(code) ON DELETE RESTRICT,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  subject TEXT NOT NULL,
  subject_bn TEXT NOT NULL,
  topic TEXT NOT NULL,
  topic_bn TEXT NOT NULL,
  exam_tag TEXT NOT NULL,
  target_misconception_id TEXT NOT NULL,
  misconception_label_en TEXT NOT NULL,
  misconception_label_bn TEXT NOT NULL,
  prompt_en TEXT NOT NULL,
  prompt_bn TEXT NOT NULL,
  options_json JSONB NOT NULL,
  correct_option_id TEXT NOT NULL,
  correct_answer_text TEXT NOT NULL,
  explanation_en TEXT NOT NULL,
  explanation_bn TEXT NOT NULL,
  is_syllabus_fresh BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')) DEFAULT 'draft',
  review_flags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS syllabi (
  id TEXT PRIMARY KEY,
  batch_code TEXT NOT NULL,
  track_code TEXT NOT NULL REFERENCES exam_tracks(code) ON DELETE RESTRICT,
  filename TEXT NOT NULL,
  content_excerpt TEXT NOT NULL,
  uploaded_by TEXT REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_account_tracks_account ON account_tracks(account_id);
CREATE INDEX IF NOT EXISTS idx_account_tracks_track ON account_tracks(track_code);
CREATE INDEX IF NOT EXISTS idx_question_banks_track_status ON question_banks(track_code, status);
CREATE INDEX IF NOT EXISTS idx_questions_track_status_topic ON questions(track_code, status, topic_id);
CREATE INDEX IF NOT EXISTS idx_questions_bank ON questions(bank_id);
CREATE INDEX IF NOT EXISTS idx_syllabi_batch_track ON syllabi(batch_code, track_code);

-- Row-Level Security: deny direct anonymous/public access on all tables.
-- The application server accesses these tables using the server-side service key
-- and enforces session authentication, teacher roles, and track isolation.
ALTER TABLE exam_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE syllabi ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON exam_tracks, accounts, account_tracks, topics, question_banks, questions, syllabi FROM anon, authenticated;
