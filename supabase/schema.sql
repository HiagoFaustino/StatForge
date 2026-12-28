-- ============================================================================
-- StatForge — Schema Postgres / Supabase (Marco 1 + Marco 2)
-- Compatível com Supabase Auth (auth.users), Row Level Security (RLS)
-- em 100% das tabelas de usuário.
--
-- REGRA DE DESACOPLAMENTO (Marco 2 + [P4]):
--   workout_sessions, workout_entries, exercise_prs e run_logs são 100%
--   INDEPENDENTES de goals, goal_completions, attributes, discipline_states
--   e xp_events. Servem exclusivamente para organização pessoal e evolução.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Função utilitária para manter updated_at sincronizado
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES (1:1 com auth.users + preferências Madrugada Amiga / Corrida)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  day_cutoff_hour SMALLINT NOT NULL DEFAULT 0 CHECK (day_cutoff_hour BETWEEN 0 AND 4),
  running_min_km NUMERIC(6, 2) NOT NULL DEFAULT 3.00 CHECK (running_min_km > 0 AND running_min_km <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_profiles_id_matches_user_id CHECK (id = user_id)
);

-- Upgrade idempotente para bases criadas no Marco 1
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS day_cutoff_hour SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS running_min_km NUMERIC(6, 2) NOT NULL DEFAULT 3.00;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 2. ATTRIBUTES (Força, Inteligência, Energia, Disciplina + Fase 3 custom)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.attributes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (char_length(trim(slug)) BETWEEN 2 AND 48),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  kind TEXT NOT NULL CHECK (kind IN ('primary', 'special')),
  color_hex TEXT NOT NULL CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  icon TEXT NOT NULL DEFAULT 'sparkles',
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_attributes_user_slug UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_attributes_user_sort
  ON public.attributes (user_id, sort_order);

DROP TRIGGER IF EXISTS trg_attributes_updated_at ON public.attributes;
CREATE TRIGGER trg_attributes_updated_at
  BEFORE UPDATE ON public.attributes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. GOALS (Metas diárias agendadas por dia da semana: 0=Dom .. 6=Sáb)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attribute_id UUID NOT NULL REFERENCES public.attributes(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 100),
  description TEXT,
  xp_reward INTEGER NOT NULL DEFAULT 25 CONSTRAINT chk_goals_xp_reward CHECK (xp_reward BETWEEN 5 AND 100),
  scheduled_days SMALLINT[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5]::SMALLINT[]
    CHECK (scheduled_days <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::SMALLINT[]),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Upgrade idempotente [P1]: clamp suave em metas legadas (> 100 XP) e CHECK 5..100 (sem alterar histórico)
UPDATE public.goals
  SET xp_reward = LEAST(xp_reward, 100)
  WHERE xp_reward > 100;
ALTER TABLE public.goals DROP CONSTRAINT IF EXISTS goals_xp_reward_check;
ALTER TABLE public.goals DROP CONSTRAINT IF EXISTS chk_goals_xp_reward;
ALTER TABLE public.goals
  ADD CONSTRAINT chk_goals_xp_reward CHECK (xp_reward BETWEEN 5 AND 100);

CREATE INDEX IF NOT EXISTS idx_goals_user_active
  ON public.goals (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_goals_user_attribute
  ON public.goals (user_id, attribute_id);

DROP TRIGGER IF EXISTS trg_goals_updated_at ON public.goals;
CREATE TRIGGER trg_goals_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. GOAL_COMPLETIONS (Check-ins diários idempotentes por meta + data)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.goal_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  attribute_id UUID NOT NULL REFERENCES public.attributes(id) ON DELETE CASCADE,
  completed_date DATE NOT NULL,
  base_xp INTEGER NOT NULL CHECK (base_xp >= 0),
  bonus_percent_applied SMALLINT NOT NULL DEFAULT 0 CHECK (bonus_percent_applied BETWEEN 0 AND 50),
  awarded_xp INTEGER NOT NULL CHECK (awarded_xp >= 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_goal_completions_user_goal_date UNIQUE (user_id, goal_id, completed_date)
);

CREATE INDEX IF NOT EXISTS idx_goal_completions_user_date
  ON public.goal_completions (user_id, completed_date DESC);

CREATE INDEX IF NOT EXISTS idx_goal_completions_goal_date
  ON public.goal_completions (goal_id, completed_date DESC);

-- ============================================================================
-- 5. DISCIPLINE_STATES (Streak, bônus %, Escudo de Disciplina e bônus semanal)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.discipline_states (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  best_streak INTEGER NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  bonus_percent SMALLINT NOT NULL DEFAULT 0 CHECK (bonus_percent BETWEEN 0 AND 50),
  streak_shields SMALLINT NOT NULL DEFAULT 0 CHECK (streak_shields BETWEEN 0 AND 2),
  last_weekly_balance_award_week TEXT,
  last_evaluated_date DATE,
  simulated_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_discipline_best_ge_current CHECK (best_streak >= current_streak)
);

ALTER TABLE public.discipline_states
  ADD COLUMN IF NOT EXISTS streak_shields SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_weekly_balance_award_week TEXT;

DROP TRIGGER IF EXISTS trg_discipline_states_updated_at ON public.discipline_states;
CREATE TRIGGER trg_discipline_states_updated_at
  BEFORE UPDATE ON public.discipline_states
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. DAILY_EVALUATIONS (Histórico diário: cumprido/falho/descanso/escudo + quedas 30%)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  evaluation_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'failed', 'rest', 'shielded')),
  scheduled_goals_count INTEGER NOT NULL DEFAULT 0 CHECK (scheduled_goals_count >= 0),
  completed_goals_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_goals_count >= 0),
  streak_before INTEGER NOT NULL DEFAULT 0 CHECK (streak_before >= 0),
  streak_after INTEGER NOT NULL DEFAULT 0 CHECK (streak_after >= 0),
  bonus_percent_after SMALLINT NOT NULL DEFAULT 0 CHECK (bonus_percent_after BETWEEN 0 AND 50),
  discipline_xp_delta INTEGER NOT NULL DEFAULT 0,
  shield_used BOOLEAN NOT NULL DEFAULT FALSE,
  attribute_penalties JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_evaluations_user_date UNIQUE (user_id, evaluation_date)
);

ALTER TABLE public.daily_evaluations
  ADD COLUMN IF NOT EXISTS shield_used BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS attribute_penalties JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_daily_evaluations_user_date
  ON public.daily_evaluations (user_id, evaluation_date DESC);

-- ============================================================================
-- 7. XP_EVENTS (Extrato auditável de XP — Academia e Corrida NÃO emitem eventos)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.xp_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attribute_id UUID NOT NULL REFERENCES public.attributes(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (
    source IN (
      'goal_completion',
      'goal_undo',
      'discipline_daily_success',
      'discipline_daily_penalty',
      'attribute_daily_penalty',
      'weekly_balance_bonus'
    )
  ),
  source_id UUID,
  base_xp INTEGER NOT NULL,
  bonus_percent SMALLINT NOT NULL DEFAULT 0 CHECK (bonus_percent BETWEEN 0 AND 50),
  delta_xp INTEGER NOT NULL,
  total_xp_after INTEGER NOT NULL CHECK (total_xp_after >= 0),
  level_before INTEGER NOT NULL CHECK (level_before >= 1),
  level_after INTEGER NOT NULL CHECK (level_after >= 1),
  event_date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_events_user_created
  ON public.xp_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_xp_events_user_date
  ON public.xp_events (user_id, event_date DESC);

CREATE INDEX IF NOT EXISTS idx_xp_events_user_attribute
  ON public.xp_events (user_id, attribute_id);

-- ============================================================================
-- 8. WORKOUT_SESSIONS (Marco 2 — Academia/Treino 100% DESVINCULADO de XP/Metas)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 80),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_date
  ON public.workout_sessions (user_id, session_date DESC);

DROP TRIGGER IF EXISTS trg_workout_sessions_updated_at ON public.workout_sessions;
CREATE TRIGGER trg_workout_sessions_updated_at
  BEFORE UPDATE ON public.workout_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 9. WORKOUT_ENTRIES (Exercícios da sessão: carga em kg OU peso corporal reps)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workout_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL CHECK (char_length(trim(exercise_name)) BETWEEN 2 AND 80),
  mode TEXT NOT NULL CHECK (mode IN ('weight', 'reps')),
  sets INTEGER NOT NULL CHECK (sets BETWEEN 1 AND 50),
  reps INTEGER NOT NULL CHECK (reps BETWEEN 1 AND 1000),
  weight_kg NUMERIC(6, 2),
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_workout_entries_mode_weight CHECK (
    (mode = 'weight' AND weight_kg IS NOT NULL AND weight_kg > 0 AND weight_kg <= 1000)
    OR
    (mode = 'reps' AND weight_kg IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_workout_entries_user_session
  ON public.workout_entries (user_id, session_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_workout_entries_user_exercise
  ON public.workout_entries (user_id, lower(exercise_name));

-- ============================================================================
-- 10. RUN_LOGS (Marco 2 — Corrida 100% DESVINCULADO de XP/Metas/Disciplina)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.run_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_date DATE NOT NULL,
  distance_km NUMERIC(6, 2) NOT NULL CHECK (distance_km > 0 AND distance_km <= 300),
  duration_minutes NUMERIC(6, 2) NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  pace_sec_per_km INTEGER NOT NULL CHECK (pace_sec_per_km > 0),
  min_target_km_snapshot NUMERIC(6, 2) NOT NULL CHECK (min_target_km_snapshot > 0),
  met_min_target BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_run_logs_user_date
  ON public.run_logs (user_id, run_date DESC);

DROP TRIGGER IF EXISTS trg_run_logs_updated_at ON public.run_logs;
CREATE TRIGGER trg_run_logs_updated_at
  BEFORE UPDATE ON public.run_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 11. EXERCISE_PRS ([P4] — Recordes Pessoais manuais 100% DESVINCULADOS de XP)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.exercise_prs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_key TEXT NOT NULL CHECK (char_length(trim(exercise_key)) BETWEEN 2 AND 80),
  exercise_name TEXT NOT NULL CHECK (char_length(trim(exercise_name)) BETWEEN 2 AND 80),
  mode TEXT NOT NULL CHECK (mode IN ('weight', 'reps')),
  pr_value NUMERIC(6, 2) NOT NULL CHECK (pr_value > 0 AND pr_value <= 1000),
  pr_reps INTEGER,
  achieved_date DATE,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_exercise_prs_user_key_mode UNIQUE (user_id, exercise_key, mode),
  CONSTRAINT chk_exercise_prs_mode_reps CHECK (
    (mode = 'weight' AND (pr_reps IS NULL OR pr_reps BETWEEN 1 AND 1000))
    OR
    (mode = 'reps' AND pr_reps IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_exercise_prs_user_updated
  ON public.exercise_prs (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_exercise_prs_updated_at ON public.exercise_prs;
CREATE TRIGGER trg_exercise_prs_updated_at
  BEFORE UPDATE ON public.exercise_prs
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Isolamento estrito auth.uid() = user_id (11 tabelas)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discipline_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.run_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_prs ENABLE ROW LEVEL SECURITY;

-- Explicit grants for Data API (RLS below enforces per-user ownership)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.attributes,
  public.goals,
  public.goal_completions,
  public.discipline_states,
  public.daily_evaluations,
  public.xp_events,
  public.workout_sessions,
  public.workout_entries,
  public.run_logs,
  public.exercise_prs
TO authenticated;

-- Profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Attributes
DROP POLICY IF EXISTS "attributes_select_own" ON public.attributes;
DROP POLICY IF EXISTS "attributes_insert_own" ON public.attributes;
DROP POLICY IF EXISTS "attributes_update_own" ON public.attributes;
DROP POLICY IF EXISTS "attributes_delete_own" ON public.attributes;
CREATE POLICY "attributes_select_own" ON public.attributes FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "attributes_insert_own" ON public.attributes FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "attributes_update_own" ON public.attributes FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "attributes_delete_own" ON public.attributes FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Goals
DROP POLICY IF EXISTS "goals_select_own" ON public.goals;
DROP POLICY IF EXISTS "goals_insert_own" ON public.goals;
DROP POLICY IF EXISTS "goals_update_own" ON public.goals;
DROP POLICY IF EXISTS "goals_delete_own" ON public.goals;
CREATE POLICY "goals_select_own" ON public.goals FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "goals_insert_own" ON public.goals FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "goals_update_own" ON public.goals FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "goals_delete_own" ON public.goals FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Goal Completions
DROP POLICY IF EXISTS "goal_completions_select_own" ON public.goal_completions;
DROP POLICY IF EXISTS "goal_completions_insert_own" ON public.goal_completions;
DROP POLICY IF EXISTS "goal_completions_update_own" ON public.goal_completions;
DROP POLICY IF EXISTS "goal_completions_delete_own" ON public.goal_completions;
CREATE POLICY "goal_completions_select_own" ON public.goal_completions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "goal_completions_insert_own" ON public.goal_completions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "goal_completions_update_own" ON public.goal_completions FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "goal_completions_delete_own" ON public.goal_completions FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Discipline States
DROP POLICY IF EXISTS "discipline_states_select_own" ON public.discipline_states;
DROP POLICY IF EXISTS "discipline_states_insert_own" ON public.discipline_states;
DROP POLICY IF EXISTS "discipline_states_update_own" ON public.discipline_states;
DROP POLICY IF EXISTS "discipline_states_delete_own" ON public.discipline_states;
CREATE POLICY "discipline_states_select_own" ON public.discipline_states FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "discipline_states_insert_own" ON public.discipline_states FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "discipline_states_update_own" ON public.discipline_states FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "discipline_states_delete_own" ON public.discipline_states FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Daily Evaluations
DROP POLICY IF EXISTS "daily_evaluations_select_own" ON public.daily_evaluations;
DROP POLICY IF EXISTS "daily_evaluations_insert_own" ON public.daily_evaluations;
DROP POLICY IF EXISTS "daily_evaluations_update_own" ON public.daily_evaluations;
DROP POLICY IF EXISTS "daily_evaluations_delete_own" ON public.daily_evaluations;
CREATE POLICY "daily_evaluations_select_own" ON public.daily_evaluations FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "daily_evaluations_insert_own" ON public.daily_evaluations FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "daily_evaluations_update_own" ON public.daily_evaluations FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "daily_evaluations_delete_own" ON public.daily_evaluations FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- XP Events
DROP POLICY IF EXISTS "xp_events_select_own" ON public.xp_events;
DROP POLICY IF EXISTS "xp_events_insert_own" ON public.xp_events;
DROP POLICY IF EXISTS "xp_events_update_own" ON public.xp_events;
DROP POLICY IF EXISTS "xp_events_delete_own" ON public.xp_events;
CREATE POLICY "xp_events_select_own" ON public.xp_events FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "xp_events_insert_own" ON public.xp_events FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "xp_events_update_own" ON public.xp_events FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "xp_events_delete_own" ON public.xp_events FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Workout Sessions (Marco 2 — independente)
DROP POLICY IF EXISTS "workout_sessions_select_own" ON public.workout_sessions;
DROP POLICY IF EXISTS "workout_sessions_insert_own" ON public.workout_sessions;
DROP POLICY IF EXISTS "workout_sessions_update_own" ON public.workout_sessions;
DROP POLICY IF EXISTS "workout_sessions_delete_own" ON public.workout_sessions;
CREATE POLICY "workout_sessions_select_own" ON public.workout_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "workout_sessions_insert_own" ON public.workout_sessions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "workout_sessions_update_own" ON public.workout_sessions FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "workout_sessions_delete_own" ON public.workout_sessions FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Workout Entries (Marco 2 — independente)
DROP POLICY IF EXISTS "workout_entries_select_own" ON public.workout_entries;
DROP POLICY IF EXISTS "workout_entries_insert_own" ON public.workout_entries;
DROP POLICY IF EXISTS "workout_entries_update_own" ON public.workout_entries;
DROP POLICY IF EXISTS "workout_entries_delete_own" ON public.workout_entries;
CREATE POLICY "workout_entries_select_own" ON public.workout_entries FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "workout_entries_insert_own" ON public.workout_entries FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "workout_entries_update_own" ON public.workout_entries FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "workout_entries_delete_own" ON public.workout_entries FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Run Logs (Marco 2 — independente)
DROP POLICY IF EXISTS "run_logs_select_own" ON public.run_logs;
DROP POLICY IF EXISTS "run_logs_insert_own" ON public.run_logs;
DROP POLICY IF EXISTS "run_logs_update_own" ON public.run_logs;
DROP POLICY IF EXISTS "run_logs_delete_own" ON public.run_logs;
CREATE POLICY "run_logs_select_own" ON public.run_logs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "run_logs_insert_own" ON public.run_logs FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "run_logs_update_own" ON public.run_logs FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "run_logs_delete_own" ON public.run_logs FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Exercise PRs ([P4] — independente)
DROP POLICY IF EXISTS "exercise_prs_select_own" ON public.exercise_prs;
DROP POLICY IF EXISTS "exercise_prs_insert_own" ON public.exercise_prs;
DROP POLICY IF EXISTS "exercise_prs_update_own" ON public.exercise_prs;
DROP POLICY IF EXISTS "exercise_prs_delete_own" ON public.exercise_prs;
CREATE POLICY "exercise_prs_select_own" ON public.exercise_prs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "exercise_prs_insert_own" ON public.exercise_prs FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "exercise_prs_update_own" ON public.exercise_prs FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "exercise_prs_delete_own" ON public.exercise_prs FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- ============================================================================
-- ONBOARDING AUTOMÁTICO NO SIGNUP (auth.users -> profiles + 4 atributos + disciplina)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
BEGIN
  v_display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'display_name'), ''),
    split_part(COALESCE(NEW.email, 'usuario@statforge.app'), '@', 1)
  );

  INSERT INTO public.profiles (id, user_id, email, display_name, day_cutoff_hour, running_min_km)
  VALUES (NEW.id, NEW.id, COALESCE(NEW.email, ''), v_display_name, 0, 3.00)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.attributes (user_id, slug, name, kind, color_hex, icon, total_xp, level, sort_order)
  VALUES
    (NEW.id, 'forca',        'Força',        'primary', '#FF4D5A', 'dumbbell', 0, 1, 1),
    (NEW.id, 'inteligencia', 'Inteligência', 'primary', '#22D3EE', 'brain',    0, 1, 2),
    (NEW.id, 'energia',      'Energia',      'primary', '#22C55E', 'zap',      0, 1, 3),
    (NEW.id, 'disciplina',   'Disciplina',   'special', '#FACC15', 'shield',   0, 1, 4)
  ON CONFLICT (user_id, slug) DO NOTHING;

  INSERT INTO public.discipline_states (user_id, current_streak, best_streak, bonus_percent, streak_shields)
  VALUES (NEW.id, 0, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
