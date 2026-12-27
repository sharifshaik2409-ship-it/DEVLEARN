-- DEVLEARN Next-Generation Migration (Additive Only)
-- Safe to run on top of existing schema.sql & engineering_hub_migration.sql.
-- Does NOT drop or alter any existing tables.

-- ============================================================
-- A. CAREER INTELLIGENCE & PROOF-OF-SKILL TABLES (13)
-- ============================================================

create table if not exists public.skill_assessments (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  skill_id text not null,
  skill_name text not null,
  career_id text not null,
  self_reported_level text not null default 'Beginner' check (self_reported_level in ('Beginner','Intermediate','Advanced')),
  verified_status text not null default 'self_reported' check (verified_status in ('self_reported','ai_assisted','verified')),
  score numeric(5,2),
  assessed_at timestamptz not null default now()
);

create table if not exists public.assessment_questions (
  id text primary key,
  skill_id text not null,
  difficulty text not null check (difficulty in ('Beginner','Intermediate','Advanced')),
  prompt text not null,
  options jsonb not null,
  correct_option_index int not null check (correct_option_index between 0 and 3),
  explanation text not null default '',
  active boolean not null default true
);

create table if not exists public.practical_assignments (
  id text primary key,
  skill_id text not null,
  career_id text not null,
  title text not null,
  learning_objectives text[] not null default '{}',
  tasks text[] not null default '{}',
  mini_project text not null,
  rubric jsonb not null default '[]',
  estimated_hours numeric(4,1) not null default 3.0,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id text primary key,
  assignment_id text not null references public.practical_assignments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  github_url text not null default '',
  live_url text not null default '',
  notes text not null default '',
  file_name text not null default '',
  status text not null default 'submitted' check (status in ('draft','submitted','evaluated','verified')),
  submitted_at timestamptz not null default now()
);

create table if not exists public.project_evaluations (
  id text primary key,
  submission_id text not null references public.assignment_submissions(id) on delete cascade,
  evaluator_type text not null default 'ai_assisted' check (evaluator_type in ('ai_assisted','automated_rubric','independent_verified')),
  score numeric(5,2) not null,
  rubric_breakdown jsonb not null default '[]',
  feedback text not null,
  disclaimer text not null default 'AI-assisted evaluation — not independently verified certification.',
  evaluated_at timestamptz not null default now()
);

create table if not exists public.career_gap_reports (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  target_career_id text not null,
  education text not null default '',
  experience text not null default '',
  existing_skills text[] not null default '{}',
  missing_skills text[] not null default '{}',
  recommended_skills text[] not null default '{}',
  priorities jsonb not null default '[]',
  proficiency_note text not null default 'Self-reported skills are unverified until proven via assessments or submissions.',
  created_at timestamptz not null default now()
);

create table if not exists public.personalized_study_plans (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  target_career_id text not null,
  current_level text not null default 'Beginner',
  daily_hours numeric(4,1) not null default 2.0,
  preferred_language text not null default 'English',
  target_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_plan_tasks (
  id text primary key,
  plan_id text not null references public.personalized_study_plans(id) on delete cascade,
  week_number int not null,
  scheduled_date date not null,
  title text not null,
  skill_id text not null default '',
  estimated_minutes int not null default 60,
  completed boolean not null default false,
  rescheduled_count int not null default 0,
  completed_at timestamptz
);

create table if not exists public.job_opportunities (
  id text primary key,
  organization text not null,
  title text not null,
  opportunity_type text not null default 'Private' check (opportunity_type in ('Private','Government','PSU','Startup')),
  eligibility text not null,
  location text not null,
  salary_note text not null default 'Verify on official portal',
  deadline_note text not null default 'Check official portal for active dates',
  official_url text not null,
  source_name text not null,
  last_verified_date date not null default current_date
);

create table if not exists public.internship_opportunities (
  id text primary key,
  organization text not null,
  title text not null,
  eligibility text not null,
  location text not null,
  stipend_note text not null default 'Verify on official portal',
  deadline_note text not null default 'Check official portal for active dates',
  official_url text not null,
  source_name text not null,
  last_verified_date date not null default current_date
);

create table if not exists public.opportunity_skill_mappings (
  id text primary key,
  opportunity_id text not null,
  opportunity_kind text not null check (opportunity_kind in ('job','internship')),
  skill_name text not null
);

create table if not exists public.student_career_passports (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  handle text unique not null,
  full_name text not null,
  headline text not null default '',
  career_goals text not null default '',
  github_url text not null default '',
  linkedin_url text not null default '',
  resume_summary text not null default '',
  privacy_settings jsonb not null default '{"showGoals":true,"showSkills":true,"showProjects":true,"showCertificates":true,"showResume":false,"isPublic":true}',
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_projects (
  id text primary key,
  passport_id text not null references public.student_career_passports(id) on delete cascade,
  title text not null,
  description text not null,
  tech_stack text[] not null default '{}',
  github_url text not null default '',
  live_url text not null default '',
  verification_status text not null default 'self_submitted' check (verification_status in ('self_submitted','ai_assisted','verified')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- B. DEVLEARN ASSESSMENT CENTER TABLES (12)
-- ============================================================

create table if not exists public.exam_categories (
  id text primary key,
  slug text unique not null,
  name text not null,
  description text not null default ''
);

create table if not exists public.exam_courses (
  id text primary key,
  category_id text not null references public.exam_categories(id) on delete restrict,
  slug text unique not null,
  name text not null,
  domain_name text not null,
  is_active boolean not null default true,
  round_1_questions int not null default 20,
  round_2_questions int not null default 25,
  round_3_questions int not null default 50,
  round_1_pass_marks int not null default 12,
  round_2_pass_marks int not null default 20,
  round_3_pass_marks int not null default 30,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_question_banks (
  id text primary key,
  course_id text not null references public.exam_courses(id) on delete cascade,
  name text not null,
  round_number int not null check (round_number in (1,2,3)),
  version int not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_questions (
  id text primary key,
  bank_id text references public.exam_question_banks(id) on delete cascade,
  course_id text not null references public.exam_courses(id) on delete cascade,
  round_number int not null check (round_number in (1,2,3)),
  topic text not null,
  difficulty text not null check (difficulty in ('Beginner','Intermediate','Advanced')),
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A','B','C','D')),
  explanation text not null default '',
  marks int not null default 1,
  approval_status text not null default 'approved' check (approval_status in ('draft','approved','rejected')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_attempts (
  id text primary key,
  user_id text not null,
  course_id text not null references public.exam_courses(id) on delete restrict,
  exam_category text not null,
  current_round int not null check (current_round in (1,2,3)),
  status text not null default 'in_progress' check (status in ('in_progress','submitted','suspended','abandoned')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  total_score int not null default 0,
  violation_count int not null default 0
);

create table if not exists public.exam_answers (
  id text primary key,
  attempt_id text not null references public.exam_attempts(id) on delete cascade,
  question_id text not null references public.exam_questions(id) on delete restrict,
  selected_option text check (selected_option in ('A','B','C','D')),
  is_correct boolean,
  marked_for_review boolean not null default false,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create table if not exists public.exam_round_results (
  id text primary key,
  attempt_id text unique not null references public.exam_attempts(id) on delete cascade,
  user_id text not null,
  course_id text not null references public.exam_courses(id) on delete restrict,
  round_number int not null check (round_number in (1,2,3)),
  total_questions int not null,
  correct_count int not null,
  incorrect_count int not null,
  percentage numeric(5,2) not null,
  passed boolean not null,
  retake_eligible_at timestamptz,
  completed_at timestamptz not null default now()
);

create table if not exists public.exam_violations (
  id text primary key,
  attempt_id text not null references public.exam_attempts(id) on delete cascade,
  user_id text not null,
  violation_type text not null,
  occurred_at timestamptz not null default now(),
  details text not null default ''
);

create table if not exists public.exam_suspensions (
  id text primary key,
  user_id text not null,
  attempt_id text not null references public.exam_attempts(id) on delete cascade,
  reason text not null,
  suspended_at timestamptz not null default now(),
  suspension_until timestamptz not null,
  is_active boolean not null default true,
  lifted_by text,
  lifted_at timestamptz,
  admin_reason text
);

create table if not exists public.exam_admin_actions (
  id text primary key,
  admin_id text not null,
  action_type text not null,
  target_id text not null,
  reason text not null default '',
  occurred_at timestamptz not null default now()
);

create table if not exists public.exam_certificates (
  id text primary key,
  certificate_number text unique not null,
  certificate_type text not null default 'full' check (certificate_type in ('round_1','round_2','round_3','full')),
  user_id text not null,
  course_id text not null references public.exam_courses(id) on delete restrict,
  certificate_name text not null,
  domain_name text not null,
  completion_date date not null default current_date,
  round_1_score text,
  round_2_score text,
  round_3_score text,
  verification_status text not null default 'valid' check (verification_status in ('valid','revoked')),
  authorized_signature text not null default 'Sharif Shaik',
  created_at timestamptz not null default now()
);

create table if not exists public.certificate_verifications (
  id text primary key,
  certificate_id text not null references public.exam_certificates(id) on delete cascade,
  verified_at timestamptz not null default now(),
  status text not null
);

-- Learning time tracking for Admin Dashboard
create table if not exists public.user_learning_sessions (
  id text primary key,
  user_id text not null,
  user_email text not null default '',
  display_name text not null default '',
  minutes_spent int not null default 0,
  last_route text not null default '/',
  skills_completed int not null default 0,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- C. INDEXES & ROW LEVEL SECURITY
-- ============================================================

create index if not exists idx_exam_questions_course_round on public.exam_questions(course_id, round_number);
create index if not exists idx_exam_attempts_user_course on public.exam_attempts(user_id, course_id);
create index if not exists idx_exam_results_user_course on public.exam_round_results(user_id, course_id, round_number);
create index if not exists idx_exam_suspensions_active on public.exam_suspensions(user_id, is_active);
create index if not exists idx_exam_certificates_number on public.exam_certificates(certificate_number);
create index if not exists idx_gap_reports_user on public.career_gap_reports(user_id);
create index if not exists idx_study_tasks_plan on public.study_plan_tasks(plan_id, scheduled_date);
create index if not exists idx_passport_handle on public.student_career_passports(handle);

alter table public.skill_assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.practical_assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.project_evaluations enable row level security;
alter table public.career_gap_reports enable row level security;
alter table public.personalized_study_plans enable row level security;
alter table public.study_plan_tasks enable row level security;
alter table public.job_opportunities enable row level security;
alter table public.internship_opportunities enable row level security;
alter table public.opportunity_skill_mappings enable row level security;
alter table public.student_career_passports enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.exam_categories enable row level security;
alter table public.exam_courses enable row level security;
alter table public.exam_question_banks enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_answers enable row level security;
alter table public.exam_round_results enable row level security;
alter table public.exam_violations enable row level security;
alter table public.exam_suspensions enable row level security;
alter table public.exam_admin_actions enable row level security;
alter table public.exam_certificates enable row level security;
alter table public.certificate_verifications enable row level security;
alter table public.user_learning_sessions enable row level security;

-- Public read-only catalog & verification policies (correct answers stay protected via server API!)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'exam_categories' and policyname = 'Public read exam_categories') then
    create policy "Public read exam_categories" on public.exam_categories for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'exam_courses' and policyname = 'Public read exam_courses') then
    create policy "Public read exam_courses" on public.exam_courses for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'practical_assignments' and policyname = 'Public read practical_assignments') then
    create policy "Public read practical_assignments" on public.practical_assignments for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'job_opportunities' and policyname = 'Public read job_opportunities') then
    create policy "Public read job_opportunities" on public.job_opportunities for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'internship_opportunities' and policyname = 'Public read internship_opportunities') then
    create policy "Public read internship_opportunities" on public.internship_opportunities for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'opportunity_skill_mappings' and policyname = 'Public read opportunity_skill_mappings') then
    create policy "Public read opportunity_skill_mappings" on public.opportunity_skill_mappings for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'exam_certificates' and policyname = 'Public verify exam_certificates') then
    create policy "Public verify exam_certificates" on public.exam_certificates for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'student_career_passports' and policyname = 'Public read public passports') then
    create policy "Public read public passports" on public.student_career_passports for select using ((privacy_settings->>'isPublic')::boolean = true or auth.uid() = user_id);
  end if;
end $$;

-- Seed Exam Categories
insert into public.exam_categories (id, slug, name, description)
values
  ('domain', 'domain', 'Career and Technical Domain Examinations', 'Structured 3-round assessments across 42 career and technical domains.'),
  ('language', 'language', 'Programming Language Examinations', 'Dedicated 3-round syntax, concepts, and problem-solving exams for 13 programming languages.')
on conflict (id) do nothing;
