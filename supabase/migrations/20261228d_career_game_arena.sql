-- DEVLEARN Career Game Arena Schema (Non-destructive)
-- Run in Supabase SQL Editor. Safe to re-run (IF NOT EXISTS).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.arena_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  engine_type TEXT NOT NULL,
  description TEXT NOT NULL,
  skills_taught TEXT[] NOT NULL DEFAULT '{}',
  base_xp INT NOT NULL DEFAULT 60,
  base_coins INT NOT NULL DEFAULT 25,
  is_published BOOLEAN NOT NULL DEFAULT true,
  is_cyber_simulation BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.arena_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_slug TEXT NOT NULL REFERENCES public.arena_games(slug) ON DELETE CASCADE,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner','Intermediate','Advanced')),
  prompt_title TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  xp_reward INT NOT NULL DEFAULT 40,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.arena_player_profiles (
  owner_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'Learner',
  avatar_key TEXT NOT NULL DEFAULT 'cyber-fox',
  xp INT NOT NULL DEFAULT 0,
  level INT NOT NULL DEFAULT 1,
  coins INT NOT NULL DEFAULT 0,
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,
  last_played_date TEXT,
  badges TEXT[] NOT NULL DEFAULT '{}',
  domain_xp_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.arena_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_token TEXT UNIQUE NOT NULL,
  owner_id TEXT NOT NULL,
  game_slug TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  mode TEXT NOT NULL,
  submitted_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  score_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  xp_awarded INT NOT NULL DEFAULT 0,
  coins_awarded INT NOT NULL DEFAULT 0,
  duration_seconds INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.arena_daily_challenges (
  challenge_date TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  bonus_xp INT NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_arena_attempts_owner ON public.arena_attempts(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_arena_profiles_xp ON public.arena_player_profiles(xp DESC);

ALTER TABLE public.arena_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arena_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arena_player_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arena_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arena_daily_challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS arena_games_read ON public.arena_games;
CREATE POLICY arena_games_read ON public.arena_games FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS arena_challenges_read ON public.arena_challenges;
CREATE POLICY arena_challenges_read ON public.arena_challenges FOR SELECT USING (true);

DROP POLICY IF EXISTS arena_profiles_read ON public.arena_player_profiles;
CREATE POLICY arena_profiles_read ON public.arena_player_profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS arena_attempts_owner_read ON public.arena_attempts;
CREATE POLICY arena_attempts_owner_read ON public.arena_attempts
  FOR SELECT USING (auth.uid()::text = owner_id);

DROP POLICY IF EXISTS arena_daily_read ON public.arena_daily_challenges;
CREATE POLICY arena_daily_read ON public.arena_daily_challenges FOR SELECT USING (true);
