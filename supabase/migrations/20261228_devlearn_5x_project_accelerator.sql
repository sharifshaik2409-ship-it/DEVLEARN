-- DEVLEARN 5X Project Accelerator — Supabase PostgreSQL Schema
-- Safe to run on an existing DEVLEARN Supabase project (uses IF NOT EXISTS).
-- Run inside Supabase SQL Editor with an owner/admin role. Never expose service_role keys in frontend code.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Project Domains / Categories (Software Dev, Data & AI, Cloud, Security, Design & Business, Core Eng)
CREATE TABLE IF NOT EXISTS public.project_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Career Roles (33 built-in roles + admin-added roles)
CREATE TABLE IF NOT EXISTS public.career_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  domain_id UUID REFERENCES public.project_domains(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  recommended_languages TEXT[] NOT NULL DEFAULT '{}',
  industries TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Curated Project Catalog (strictly 5 unique tiered projects per role)
CREATE TABLE IF NOT EXISTS public.project_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced', 'Industry Level', 'Placement Pro')),
  project_type TEXT NOT NULL,
  title TEXT NOT NULL,
  overview TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  real_world_use_case TEXT NOT NULL,
  target_users TEXT NOT NULL,
  programming_languages TEXT[] NOT NULL DEFAULT '{}',
  apis_and_datasets TEXT[] NOT NULL DEFAULT '{}',
  estimated_time TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  industry_relevance TEXT NOT NULL,
  industries TEXT[] NOT NULL DEFAULT '{}',
  interview_relevance TEXT NOT NULL,
  resume_description TEXT NOT NULL,
  github_requirements TEXT[] NOT NULL DEFAULT '{}',
  visual_theme TEXT NOT NULL DEFAULT 'violet-cyan',
  review_status TEXT NOT NULL DEFAULT 'approved' CHECK (review_status IN ('draft', 'approved', 'archived')),
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Project Required Skills (linked to DEVLEARN courses/skills)
CREATE TABLE IF NOT EXISTS public.project_required_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  devlearn_course_path TEXT,
  is_core BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Project Tools (role-specific, official URL + pricing tier)
CREATE TABLE IF NOT EXISTS public.project_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Development',
  pricing TEXT NOT NULL CHECK (pricing IN ('Free', 'Freemium', 'Paid')),
  official_url TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Project Learning Resources (official documentation only)
CREATE TABLE IF NOT EXISTS public.project_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('docs', 'course', 'dataset', 'api', 'guide')),
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Project Development Steps (7 tailored stages per project)
CREATE TABLE IF NOT EXISTS public.project_development_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  stage_number INT NOT NULL CHECK (stage_number BETWEEN 1 AND 7),
  stage_key TEXT NOT NULL CHECK (stage_key IN ('understand', 'learn', 'plan', 'build', 'test', 'deploy', 'present')),
  title TEXT NOT NULL,
  instructions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, stage_number)
);

-- 8. Cached Student Recommendations (prevents duplicate/costly AI calls)
CREATE TABLE IF NOT EXISTS public.student_project_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  project_ids UUID[] NOT NULL,
  readiness_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  cache_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

-- 9. Student Enrolled / Active Projects
CREATE TABLE IF NOT EXISTS public.student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  current_stage_key TEXT NOT NULL DEFAULT 'understand',
  current_node_id TEXT NOT NULL DEFAULT 'start',
  readiness_pct INT NOT NULL DEFAULT 0 CHECK (readiness_pct BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, project_id)
);

-- 10. Student Flowchart & Stage Progress
CREATE TABLE IF NOT EXISTS public.student_project_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_project_id UUID NOT NULL REFERENCES public.student_projects(id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'current', 'completed', 'blocked')),
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_project_id, node_id)
);

-- 11. Student Project Submissions (GitHub & Live Deployment links)
CREATE TABLE IF NOT EXISTS public.student_project_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_project_id UUID NOT NULL REFERENCES public.student_projects(id) ON DELETE CASCADE,
  github_url TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  readme_notes TEXT NOT NULL DEFAULT '',
  demo_summary TEXT NOT NULL DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Project Assessments / Placement Readiness Checks
CREATE TABLE IF NOT EXISTS public.project_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  checklist_completed JSONB NOT NULL DEFAULT '[]'::jsonb,
  viva_score INT,
  feedback TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Project Bookmarks
CREATE TABLE IF NOT EXISTS public.project_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, project_id)
);

-- 14. AI Project Mentor Conversations
CREATE TABLE IF NOT EXISTS public.ai_project_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.project_catalog(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL DEFAULT 'understand',
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_career_roles_domain ON public.career_roles(domain_id);
CREATE INDEX IF NOT EXISTS idx_project_catalog_role ON public.project_catalog(role_id);
CREATE INDEX IF NOT EXISTS idx_project_catalog_level ON public.project_catalog(level);
CREATE INDEX IF NOT EXISTS idx_project_required_skills_project ON public.project_required_skills(project_id);
CREATE INDEX IF NOT EXISTS idx_project_tools_project ON public.project_tools(project_id);
CREATE INDEX IF NOT EXISTS idx_project_resources_project ON public.project_resources(project_id);
CREATE INDEX IF NOT EXISTS idx_student_projects_user ON public.student_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_student_project_progress_sp ON public.student_project_progress(student_project_id);
CREATE INDEX IF NOT EXISTS idx_project_bookmarks_user ON public.project_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_project_conversations_user_proj ON public.ai_project_conversations(user_id, project_id, created_at);

-- Updated-at triggers
DROP TRIGGER IF EXISTS trg_project_domains_updated ON public.project_domains;
CREATE TRIGGER trg_project_domains_updated BEFORE UPDATE ON public.project_domains FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_career_roles_updated ON public.career_roles;
CREATE TRIGGER trg_career_roles_updated BEFORE UPDATE ON public.career_roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_project_catalog_updated ON public.project_catalog;
CREATE TRIGGER trg_project_catalog_updated BEFORE UPDATE ON public.project_catalog FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_projects_updated ON public.student_projects;
CREATE TRIGGER trg_student_projects_updated BEFORE UPDATE ON public.student_projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_project_progress_updated ON public.student_project_progress;
CREATE TRIGGER trg_student_project_progress_updated BEFORE UPDATE ON public.student_project_progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_project_submissions_updated ON public.student_project_submissions;
CREATE TRIGGER trg_student_project_submissions_updated BEFORE UPDATE ON public.student_project_submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security (RLS) on every table
ALTER TABLE public.project_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_required_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_development_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_project_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_project_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_project_conversations ENABLE ROW LEVEL SECURITY;

-- Public read access for approved catalog metadata
CREATE POLICY "public_read_domains" ON public.project_domains FOR SELECT USING (is_active = TRUE);
CREATE POLICY "public_read_roles" ON public.career_roles FOR SELECT USING (is_active = TRUE);
CREATE POLICY "public_read_catalog" ON public.project_catalog FOR SELECT USING (review_status = 'approved');
CREATE POLICY "public_read_req_skills" ON public.project_required_skills FOR SELECT USING (TRUE);
CREATE POLICY "public_read_tools" ON public.project_tools FOR SELECT USING (TRUE);
CREATE POLICY "public_read_resources" ON public.project_resources FOR SELECT USING (TRUE);
CREATE POLICY "public_read_dev_steps" ON public.project_development_steps FOR SELECT USING (TRUE);

-- Admin write access (expects app_metadata.role = 'admin' JWT claim)
CREATE POLICY "admin_manage_domains" ON public.project_domains FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_roles" ON public.career_roles FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_catalog" ON public.project_catalog FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_req_skills" ON public.project_required_skills FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_tools" ON public.project_tools FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_resources" ON public.project_resources FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "admin_manage_dev_steps" ON public.project_development_steps FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Strictly private per-student policies
CREATE POLICY "own_recommendations" ON public.student_project_recommendations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_student_projects" ON public.student_projects FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_student_progress" ON public.student_project_progress FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_student_submissions" ON public.student_project_submissions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_project_assessments" ON public.project_assessments FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_project_bookmarks" ON public.project_bookmarks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_ai_conversations" ON public.ai_project_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
