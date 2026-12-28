-- DEVLEARN Real-World Project Expansion (Batch 2: +5 projects per role)
-- Safe, non-destructive extension of the existing public.project_catalog table.
-- Preserves all existing project IDs, student progress, bookmarks, and submissions.

ALTER TABLE public.project_catalog
  ADD COLUMN IF NOT EXISTS project_group TEXT NOT NULL DEFAULT 'original_core'
    CHECK (project_group IN ('original_core', 'real_world_expansion')),
  ADD COLUMN IF NOT EXISTS expansion_batch INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS original_project BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS project_version INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS expansion_category TEXT,
  ADD COLUMN IF NOT EXISTS why_existing_insufficient TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS proposed_solution TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS practical_benefits TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS limitations_assumptions TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tech_requirements_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS step_guide_13 JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS flowchart_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_prompts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS portfolio_checklist TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS security_lab_notice TEXT NOT NULL DEFAULT '';

-- Backfill original records cleanly without altering IDs or overwriting custom values
UPDATE public.project_catalog
SET
  project_group = COALESCE(NULLIF(project_group, ''), 'original_core'),
  expansion_batch = COALESCE(expansion_batch, 1),
  original_project = COALESCE(original_project, TRUE),
  project_version = COALESCE(project_version, 1)
WHERE expansion_batch IS NULL OR project_group IS NULL;

-- Add helpful lookup indexes for filtering by batch, group, and expansion category
CREATE INDEX IF NOT EXISTS idx_project_catalog_group ON public.project_catalog(project_group);
CREATE INDEX IF NOT EXISTS idx_project_catalog_batch ON public.project_catalog(expansion_batch);
CREATE INDEX IF NOT EXISTS idx_project_catalog_expansion_cat ON public.project_catalog(expansion_category);
CREATE INDEX IF NOT EXISTS idx_project_catalog_role_group ON public.project_catalog(role_id, project_group);

-- Prevent duplicate normalized titles within the same career role at database level
CREATE UNIQUE INDEX IF NOT EXISTS idx_project_catalog_unique_role_title
  ON public.project_catalog (role_id, lower(regexp_replace(trim(title), '\s+', ' ', 'g')));

-- Existing RLS policies on public.project_catalog remain active and unchanged:
--   public_read_catalog (SELECT approved rows)
--   admin_manage_catalog (ALL for app_metadata.role = 'admin')
