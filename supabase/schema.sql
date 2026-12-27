-- DEVPATH Supabase Schema (PostgreSQL + Row Level Security)
-- Run this in your Supabase project's SQL Editor to mirror user data in Supabase.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_video_language text not null default 'English' check (preferred_video_language in ('English', 'Hindi', 'Telugu')),
  selected_careers text[] not null default '{}',
  plan_tier text not null default 'free' check (plan_tier in ('free', 'premium')),
  updated_at timestamptz not null default now()
);

create table if not exists public.roadmap_progress (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  career_id text not null,
  skill_id text not null,
  skill_title text not null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_videos (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel_title text not null,
  video_url text not null,
  thumbnail_url text not null default '',
  career_id text not null default '',
  skill_id text not null default '',
  language text not null default 'English',
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.resumes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  target_role text not null default '',
  template_id text not null default 'ats-classic',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.roadmap_progress enable row level security;
alter table public.saved_videos enable row level security;
alter table public.resumes enable row level security;

create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users upsert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Users manage own progress" on public.roadmap_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own videos" on public.saved_videos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own resumes" on public.resumes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
