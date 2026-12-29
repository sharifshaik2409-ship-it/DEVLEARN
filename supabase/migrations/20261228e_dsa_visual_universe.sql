-- DEVLEARN — ULTIMATE DSA VISUAL LEARNING UNIVERSE (Phase 1 Schema)
-- Incremental migration: zero changes to existing tables or data.
-- Execute in Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. DSA Curriculum Topics (27 modules)
CREATE TABLE IF NOT EXISTS public.dsa_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  module_number int NOT NULL CHECK (module_number BETWEEN 1 AND 50),
  title text NOT NULL,
  category text NOT NULL,
  difficulty_tier text NOT NULL CHECK (difficulty_tier IN ('Beginner', 'Intermediate', 'Advanced', 'Competitive')),
  summary text NOT NULL,
  target_problem_count int NOT NULL DEFAULT 0,
  subtopics jsonb NOT NULL DEFAULT '[]'::jsonb,
  visualizer_family text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Topic Prerequisite Dependencies
CREATE TABLE IF NOT EXISTS public.dsa_topic_dependencies (
  topic_slug text NOT NULL REFERENCES public.dsa_topics(slug) ON DELETE CASCADE,
  prerequisite_slug text NOT NULL REFERENCES public.dsa_topics(slug) ON DELETE CASCADE,
  PRIMARY KEY (topic_slug, prerequisite_slug),
  CHECK (topic_slug <> prerequisite_slug)
);

-- 3. DSA Patterns
CREATE TABLE IF NOT EXISTS public.dsa_patterns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  when_to_use text NOT NULL,
  clues jsonb NOT NULL DEFAULT '[]'::jsonb,
  template_notes text NOT NULL DEFAULT '',
  related_topic_slugs jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. DSA Problems (target 600 unique)
CREATE TABLE IF NOT EXISTS public.dsa_problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  topic_slug text NOT NULL REFERENCES public.dsa_topics(slug) ON DELETE CASCADE,
  subtopic text NOT NULL DEFAULT '',
  title text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  level_tag text NOT NULL DEFAULT 'Interview',
  statement text NOT NULL,
  input_format text NOT NULL DEFAULT '',
  output_format text NOT NULL DEFAULT '',
  constraints jsonb NOT NULL DEFAULT '[]'::jsonb,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  hints jsonb NOT NULL DEFAULT '[]'::jsonb,
  approaches jsonb NOT NULL DEFAULT '[]'::jsonb,
  expected_complexity jsonb NOT NULL DEFAULT '{}'::jsonb,
  visualizer_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  prerequisites jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Problem Test Cases (hidden tests NEVER readable directly by client)
CREATE TABLE IF NOT EXISTS public.dsa_test_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id uuid NOT NULL REFERENCES public.dsa_problems(id) ON DELETE CASCADE,
  input_data text NOT NULL,
  expected_output text NOT NULL,
  is_hidden boolean NOT NULL DEFAULT false,
  explanation text NOT NULL DEFAULT ''
);

-- 6. Student Topic Progress
CREATE TABLE IF NOT EXISTS public.dsa_student_topic_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  topic_slug text NOT NULL REFERENCES public.dsa_topics(slug) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('not_started', 'in_progress', 'completed')) DEFAULT 'not_started',
  completed_subtopics jsonb NOT NULL DEFAULT '[]'::jsonb,
  practice_minutes int NOT NULL DEFAULT 0,
  last_visited_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_slug)
);

-- 7. Student Problem Attempts / Submissions
CREATE TABLE IF NOT EXISTS public.dsa_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  problem_id uuid NOT NULL REFERENCES public.dsa_problems(id) ON DELETE CASCADE,
  language text NOT NULL,
  status text NOT NULL CHECK (status IN ('Accepted', 'Wrong Answer', 'Runtime Error', 'Time Limit', 'Draft')),
  passed_tests int NOT NULL DEFAULT 0,
  total_tests int NOT NULL DEFAULT 0,
  hints_used int NOT NULL DEFAULT 0,
  runtime_ms int,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Student Bookmarks
CREATE TABLE IF NOT EXISTS public.dsa_bookmarks (
  user_id text NOT NULL,
  problem_id uuid NOT NULL REFERENCES public.dsa_problems(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, problem_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_dsa_problems_topic ON public.dsa_problems(topic_slug, difficulty);
CREATE INDEX IF NOT EXISTS idx_dsa_submissions_user ON public.dsa_submissions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dsa_progress_user ON public.dsa_student_topic_progress(user_id);

-- Row Level Security (RLS)
ALTER TABLE public.dsa_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_topic_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_student_topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_bookmarks ENABLE ROW LEVEL SECURITY;

-- Public read only for published curriculum & non-hidden test cases
CREATE POLICY "dsa_topics_read" ON public.dsa_topics FOR SELECT USING (is_published = true);
CREATE POLICY "dsa_deps_read" ON public.dsa_topic_dependencies FOR SELECT USING (true);
CREATE POLICY "dsa_patterns_read" ON public.dsa_patterns FOR SELECT USING (true);
CREATE POLICY "dsa_problems_read" ON public.dsa_problems FOR SELECT USING (is_published = true);
CREATE POLICY "dsa_sample_tests_read" ON public.dsa_test_cases FOR SELECT USING (is_hidden = false);

-- Student-owned RLS
CREATE POLICY "dsa_progress_own" ON public.dsa_student_topic_progress
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "dsa_submissions_own" ON public.dsa_submissions
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "dsa_bookmarks_own" ON public.dsa_bookmarks
  FOR ALL USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
