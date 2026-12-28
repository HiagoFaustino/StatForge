import type {
  Attribute,
  AttributeKind,
  AttributePenaltyDetail,
  DailyEvaluation,
  DailyEvaluationStatus,
  DayCutoffHour,
  DayOfWeek,
  DisciplineState,
  ExerciseMode,
  ExercisePersonalRecord,
  Goal,
  GoalCompletion,
  RunLog,
  UserProfile,
  WorkoutEntry,
  WorkoutSession,
  XpEvent,
  XpEventSource,
} from '../../core';

export interface ProfileRow {
  id: string;
  user_id: string;
  email: string;
  display_name: string;
  day_cutoff_hour?: number;
  running_min_km?: number | string;
  created_at: string;
  updated_at: string;
}

export interface AttributeRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  kind: AttributeKind;
  color_hex: string;
  icon: string;
  total_xp: number;
  level: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GoalRow {
  id: string;
  user_id: string;
  attribute_id: string;
  title: string;
  description: string | null;
  xp_reward: number;
  scheduled_days: number[];
  start_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GoalCompletionRow {
  id: string;
  user_id: string;
  goal_id: string;
  attribute_id: string;
  completed_date: string;
  base_xp: number;
  bonus_percent_applied: number;
  awarded_xp: number;
  completed_at: string;
}

export interface DisciplineStateRow {
  user_id: string;
  current_streak: number;
  best_streak: number;
  bonus_percent: number;
  streak_shields?: number;
  last_weekly_balance_award_week?: string | null;
  last_evaluated_date: string | null;
  simulated_date: string | null;
  updated_at: string;
}

export interface DailyEvaluationRow {
  id: string;
  user_id: string;
  evaluation_date: string;
  status: DailyEvaluationStatus;
  scheduled_goals_count: number;
  completed_goals_count: number;
  streak_before: number;
  streak_after: number;
  bonus_percent_after: number;
  discipline_xp_delta: number;
  shield_used?: boolean;
  attribute_penalties?: AttributePenaltyDetail[] | null;
  evaluated_at: string;
}

export interface XpEventRow {
  id: string;
  user_id: string;
  attribute_id: string;
  source: XpEventSource;
  source_id: string | null;
  base_xp: number;
  bonus_percent: number;
  delta_xp: number;
  total_xp_after: number;
  level_before: number;
  level_after: number;
  event_date: string;
  note: string | null;
  created_at: string;
}

export interface WorkoutSessionRow {
  id: string;
  user_id: string;
  session_date: string;
  title: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkoutEntryRow {
  id: string;
  user_id: string;
  session_id: string;
  exercise_name: string;
  mode: ExerciseMode;
  sets: number;
  reps: number;
  weight_kg: number | string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
}

export interface RunLogRow {
  id: string;
  user_id: string;
  run_date: string;
  distance_km: number | string;
  duration_minutes: number | string;
  pace_sec_per_km: number;
  min_target_km_snapshot: number | string;
  met_min_target: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function mapProfile(row: ProfileRow): UserProfile {
  const rawCutoff = Number(row.day_cutoff_hour ?? 0);
  const dayCutoffHour: DayCutoffHour =
    rawCutoff === 1 || rawCutoff === 2 || rawCutoff === 3 || rawCutoff === 4 ? rawCutoff : 0;
  const rawMin = Number(row.running_min_km ?? 3.0);
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    isDemo: false,
    dayCutoffHour,
    runningMinKm: Number.isFinite(rawMin) && rawMin > 0 ? rawMin : 3.0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAttribute(row: AttributeRow): Attribute {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    name: row.name,
    kind: row.kind,
    colorHex: row.color_hex,
    icon: row.icon,
    totalXp: row.total_xp,
    level: row.level,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    userId: row.user_id,
    attributeId: row.attribute_id,
    title: row.title,
    description: row.description,
    xpReward: row.xp_reward,
    scheduledDays: (row.scheduled_days ?? []).map((d) => Number(d) as DayOfWeek),
    startDate: row.start_date,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapGoalCompletion(row: GoalCompletionRow): GoalCompletion {
  return {
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    attributeId: row.attribute_id,
    completedDate: row.completed_date,
    baseXp: row.base_xp,
    bonusPercentApplied: row.bonus_percent_applied,
    awardedXp: row.awarded_xp,
    completedAt: row.completed_at,
  };
}

export function mapDisciplineState(row: DisciplineStateRow): DisciplineState {
  return {
    userId: row.user_id,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
    bonusPercent: row.bonus_percent,
    streakShields: Math.min(2, Math.max(0, Number(row.streak_shields ?? 0))),
    lastWeeklyBalanceAwardWeek: row.last_weekly_balance_award_week ?? null,
    lastEvaluatedDate: row.last_evaluated_date,
    simulatedDate: row.simulated_date,
    updatedAt: row.updated_at,
  };
}

export function mapDailyEvaluation(row: DailyEvaluationRow): DailyEvaluation {
  return {
    id: row.id,
    userId: row.user_id,
    evaluationDate: row.evaluation_date,
    status: row.status,
    scheduledGoalsCount: row.scheduled_goals_count,
    completedGoalsCount: row.completed_goals_count,
    streakBefore: row.streak_before,
    streakAfter: row.streak_after,
    bonusPercentAfter: row.bonus_percent_after,
    disciplineXpDelta: row.discipline_xp_delta,
    shieldUsed: Boolean(row.shield_used),
    attributePenalties: Array.isArray(row.attribute_penalties)
      ? row.attribute_penalties
      : [],
    evaluatedAt: row.evaluated_at,
  };
}

export function mapXpEvent(row: XpEventRow): XpEvent {
  return {
    id: row.id,
    userId: row.user_id,
    attributeId: row.attribute_id,
    source: row.source,
    sourceId: row.source_id,
    baseXp: row.base_xp,
    bonusPercent: row.bonus_percent,
    deltaXp: row.delta_xp,
    totalXpAfter: row.total_xp_after,
    levelBefore: row.level_before,
    levelAfter: row.level_after,
    eventDate: row.event_date,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function mapWorkoutSession(row: WorkoutSessionRow): WorkoutSession {
  return {
    id: row.id,
    userId: row.user_id,
    sessionDate: row.session_date,
    title: row.title,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapWorkoutEntry(row: WorkoutEntryRow): WorkoutEntry {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    exerciseName: row.exercise_name,
    mode: row.mode,
    sets: row.sets,
    reps: row.reps,
    weightKg: row.weight_kg !== null ? Number(row.weight_kg) : null,
    notes: row.notes,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export interface ExercisePRRow {
  id: string;
  user_id: string;
  exercise_key: string;
  exercise_name: string;
  mode: ExerciseMode;
  pr_value: number | string;
  pr_reps: number | null;
  achieved_date: string | null;
  notes: string | null;
  updated_at: string;
}

export function mapExercisePR(row: ExercisePRRow): ExercisePersonalRecord {
  return {
    id: row.id,
    userId: row.user_id,
    exerciseKey: row.exercise_key,
    exerciseName: row.exercise_name,
    mode: row.mode,
    prValue: Number(row.pr_value),
    prReps: row.pr_reps,
    achievedDate: row.achieved_date,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

export function mapRunLog(row: RunLogRow): RunLog {
  return {
    id: row.id,
    userId: row.user_id,
    runDate: row.run_date,
    distanceKm: Number(row.distance_km),
    durationMinutes: Number(row.duration_minutes),
    paceSecPerKm: row.pace_sec_per_km,
    minTargetKmSnapshot: Number(row.min_target_km_snapshot),
    metMinTarget: row.met_min_target,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
