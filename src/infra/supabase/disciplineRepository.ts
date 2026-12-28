import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DailyEvaluation,
  DateKey,
  DisciplineRepository,
  DisciplineState,
} from '../../core';
import {
  mapDailyEvaluation,
  mapDisciplineState,
  type DailyEvaluationRow,
  type DisciplineStateRow,
} from './mappers';

export class SupabaseDisciplineRepository implements DisciplineRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getState(userId: string): Promise<DisciplineState> {
    const { data, error } = await this.client
      .from('discipline_states')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle<DisciplineStateRow>();
    if (error) throw new Error(error.message);
    if (data) return mapDisciplineState(data);

    const { data: created, error: createError } = await this.client
      .from('discipline_states')
      .insert({
        user_id: userId,
        current_streak: 0,
        best_streak: 0,
        bonus_percent: 0,
        streak_shields: 0,
      })
      .select('*')
      .single<DisciplineStateRow>();
    if (createError) throw new Error(createError.message);
    return mapDisciplineState(created);
  }

  async saveState(
    userId: string,
    state: Omit<DisciplineState, 'userId' | 'updatedAt'>,
  ): Promise<DisciplineState> {
    const { data, error } = await this.client
      .from('discipline_states')
      .upsert(
        {
          user_id: userId,
          current_streak: Math.max(0, state.currentStreak),
          best_streak: Math.max(state.currentStreak, state.bestStreak),
          bonus_percent: Math.min(50, Math.max(0, state.bonusPercent)),
          streak_shields: Math.min(2, Math.max(0, state.streakShields)),
          last_weekly_balance_award_week: state.lastWeeklyBalanceAwardWeek,
          last_evaluated_date: state.lastEvaluatedDate,
          simulated_date: state.simulatedDate,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single<DisciplineStateRow>();
    if (error) throw new Error(error.message);
    return mapDisciplineState(data);
  }

  async getEvaluationByDate(userId: string, dateKey: DateKey): Promise<DailyEvaluation | null> {
    const { data, error } = await this.client
      .from('daily_evaluations')
      .select('*')
      .eq('user_id', userId)
      .eq('evaluation_date', dateKey)
      .maybeSingle<DailyEvaluationRow>();
    if (error) throw new Error(error.message);
    return data ? mapDailyEvaluation(data) : null;
  }

  async listEvaluations(userId: string, limit?: number): Promise<DailyEvaluation[]> {
    let query = this.client
      .from('daily_evaluations')
      .select('*')
      .eq('user_id', userId)
      .order('evaluation_date', { ascending: false });

    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as DailyEvaluationRow[]).map(mapDailyEvaluation);
  }

  async createEvaluation(
    userId: string,
    input: Omit<DailyEvaluation, 'id' | 'userId' | 'evaluatedAt'>,
  ): Promise<DailyEvaluation> {
    const { data, error } = await this.client
      .from('daily_evaluations')
      .insert({
        user_id: userId,
        evaluation_date: input.evaluationDate,
        status: input.status,
        scheduled_goals_count: input.scheduledGoalsCount,
        completed_goals_count: input.completedGoalsCount,
        streak_before: input.streakBefore,
        streak_after: input.streakAfter,
        bonus_percent_after: input.bonusPercentAfter,
        discipline_xp_delta: input.disciplineXpDelta,
        shield_used: input.shieldUsed,
        attribute_penalties: input.attributePenalties,
      })
      .select('*')
      .single<DailyEvaluationRow>();
    if (error) throw new Error(error.message);
    return mapDailyEvaluation(data);
  }

  async purgeFutureEvaluations(userId: string, afterDateKey: DateKey): Promise<number> {
    const { data, error } = await this.client
      .from('daily_evaluations')
      .delete()
      .eq('user_id', userId)
      .gt('evaluation_date', afterDateKey)
      .select('id');
    if (error) throw new Error(error.message);
    return data?.length ?? 0;
  }
}
