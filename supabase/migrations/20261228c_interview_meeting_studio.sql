-- DEVLEARN AI Interview Meeting Studio Schema (Non-destructive)
-- Reuses existing profiles/skills/projects/courses concepts via text/UUID references.
-- Run in Supabase SQL Editor. Safe to re-run (IF NOT EXISTS).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.interview_question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  role_slug TEXT,
  stage_key TEXT NOT NULL CHECK (stage_key IN ('intro','fundamentals','technical','project','behavioral','closing')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner','Intermediate','Advanced')),
  question_text TEXT NOT NULL,
  hint_text TEXT,
  evaluation_focus TEXT[] NOT NULL DEFAULT '{}',
  is_behavioral BOOLEAN NOT NULL DEFAULT false,
  is_company_style BOOLEAN NOT NULL DEFAULT false,
  company_pattern_label TEXT,
  language TEXT NOT NULL DEFAULT 'English',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id TEXT NOT NULL,
  role_slug TEXT NOT NULL,
  role_name TEXT NOT NULL,
  experience_level TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('English','Telugu','Hindi')),
  interview_style TEXT NOT NULL,
  interview_mode TEXT NOT NULL,
  target_duration_minutes INT NOT NULL CHECK (target_duration_minutes IN (20,30,45,60)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','ended_early')),
  current_stage_key TEXT NOT NULL DEFAULT 'intro',
  elapsed_seconds INT NOT NULL DEFAULT 0,
  use_student_projects BOOLEAN NOT NULL DEFAULT false,
  permitted_project_ids TEXT[] NOT NULL DEFAULT '{}',
  overall_score NUMERIC(5,2),
  scores_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.interview_turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  turn_number INT NOT NULL,
  stage_key TEXT NOT NULL,
  question_text TEXT NOT NULL,
  answer_transcript TEXT NOT NULL,
  input_mode TEXT NOT NULL CHECK (input_mode IN ('voice','text')),
  analysis_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  star_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, turn_number)
);

CREATE TABLE IF NOT EXISTS public.interview_feedback_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  overall_score NUMERIC(5,2) NOT NULL,
  technical_score NUMERIC(5,2) NOT NULL,
  communication_score NUMERIC(5,2) NOT NULL,
  problem_solving_score NUMERIC(5,2) NOT NULL,
  conceptual_score NUMERIC(5,2) NOT NULL,
  project_score NUMERIC(5,2) NOT NULL,
  behavioral_score NUMERIC(5,2) NOT NULL,
  scoring_methodology TEXT NOT NULL,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interview_sessions_owner ON public.interview_sessions(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_interview_turns_session ON public.interview_turns(session_id, turn_number ASC);
CREATE INDEX IF NOT EXISTS idx_interview_qbank_cat ON public.interview_question_bank(category, stage_key, difficulty);

ALTER TABLE public.interview_question_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_feedback_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS interview_qbank_read ON public.interview_question_bank;
CREATE POLICY interview_qbank_read ON public.interview_question_bank FOR SELECT USING (true);

DROP POLICY IF EXISTS interview_sessions_owner ON public.interview_sessions;
CREATE POLICY interview_sessions_owner ON public.interview_sessions
  FOR ALL USING (auth.uid()::text = owner_id) WITH CHECK (auth.uid()::text = owner_id);

DROP POLICY IF EXISTS interview_turns_owner ON public.interview_turns;
CREATE POLICY interview_turns_owner ON public.interview_turns
  FOR ALL USING (auth.uid()::text = owner_id) WITH CHECK (auth.uid()::text = owner_id);

DROP POLICY IF EXISTS interview_reports_owner ON public.interview_feedback_reports;
CREATE POLICY interview_reports_owner ON public.interview_feedback_reports
  FOR ALL USING (auth.uid()::text = owner_id) WITH CHECK (auth.uid()::text = owner_id);
