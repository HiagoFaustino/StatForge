import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateGoalInput,
  DateKey,
  Goal,
  GoalCompletion,
  GoalRepository,
  UpdateGoalInput,
} from '../../core';
import {
  mapGoal,
  mapGoalCompletion,
  type GoalCompletionRow,
  type GoalRow,
} from './mappers';

export class SupabaseGoalRepository implements GoalRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listGoals(userId: string, options?: { includeInactive?: boolean }): Promise<Goal[]> {
    let query = this.client
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (!options?.includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as GoalRow[]).map(mapGoal);
  }

  async getGoalById(userId: string, goalId: string): Promise<Goal | null> {
    const { data, error } = await this.client
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .eq('id', goalId)
      .maybeSingle<GoalRow>();
    if (error) throw new Error(error.message);
    return data ? mapGoal(data) : null;
  }

  async createGoal(userId: string, input: CreateGoalInput): Promise<Goal> {
    const { data, error } = await this.client
      .from('goals')
      .insert({
        user_id: userId,
        attribute_id: input.attributeId,
        title: input.title,
        description: input.description ?? null,
        xp_reward: input.xpReward,
        scheduled_days: input.scheduledDays,
        start_date: input.startDate,
        is_active: true,
      })
      .select('*')
      .single<GoalRow>();
    if (error) throw new Error(error.message);
    return mapGoal(data);
  }

  async updateGoal(userId: string, goalId: string, input: UpdateGoalInput): Promise<Goal> {
    const patch: Record<string, unknown> = {};
    if (input.attributeId !== undefined) patch.attribute_id = input.attributeId;
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.xpReward !== undefined) patch.xp_reward = input.xpReward;
    if (input.scheduledDays !== undefined) patch.scheduled_days = input.scheduledDays;
    if (input.isActive !== undefined) patch.is_active = input.isActive;

    const { data, error } = await this.client
      .from('goals')
      .update(patch)
      .eq('user_id', userId)
      .eq('id', goalId)
      .select('*')
      .single<GoalRow>();
    if (error) throw new Error(error.message);
    return mapGoal(data);
  }

  async deleteGoal(userId: string, goalId: string): Promise<void> {
    const { error } = await this.client
      .from('goals')
      .delete()
      .eq('user_id', userId)
      .eq('id', goalId);
    if (error) throw new Error(error.message);
  }

  async listCompletionsByDate(userId: string, dateKey: DateKey): Promise<GoalCompletion[]> {
    const { data, error } = await this.client
      .from('goal_completions')
      .select('*')
      .eq('user_id', userId)
      .eq('completed_date', dateKey);
    if (error) throw new Error(error.message);
    return (data as GoalCompletionRow[]).map(mapGoalCompletion);
  }

  async listCompletionsInRange(
    userId: string,
    fromDate: DateKey,
    toDate: DateKey,
  ): Promise<GoalCompletion[]> {
    const { data, error } = await this.client
      .from('goal_completions')
      .select('*')
      .eq('user_id', userId)
      .gte('completed_date', fromDate)
      .lte('completed_date', toDate);
    if (error) throw new Error(error.message);
    return (data as GoalCompletionRow[]).map(mapGoalCompletion);
  }

  async createCompletion(
    userId: string,
    input: Omit<GoalCompletion, 'id' | 'userId' | 'completedAt'>,
  ): Promise<GoalCompletion> {
    const { data, error } = await this.client
      .from('goal_completions')
      .insert({
        user_id: userId,
        goal_id: input.goalId,
        attribute_id: input.attributeId,
        completed_date: input.completedDate,
        base_xp: input.baseXp,
        bonus_percent_applied: input.bonusPercentApplied,
        awarded_xp: input.awardedXp,
      })
      .select('*')
      .single<GoalCompletionRow>();
    if (error) throw new Error(error.message);
    return mapGoalCompletion(data);
  }

  async deleteCompletion(
    userId: string,
    goalId: string,
    dateKey: DateKey,
  ): Promise<GoalCompletion | null> {
    const { data, error } = await this.client
      .from('goal_completions')
      .delete()
      .eq('user_id', userId)
      .eq('goal_id', goalId)
      .eq('completed_date', dateKey)
      .select('*')
      .maybeSingle<GoalCompletionRow>();
    if (error) throw new Error(error.message);
    return data ? mapGoalCompletion(data) : null;
  }

  async purgeFutureCompletions(userId: string, afterDateKey: DateKey): Promise<number> {
    const { data, error } = await this.client
      .from('goal_completions')
      .delete()
      .eq('user_id', userId)
      .gt('completed_date', afterDateKey)
      .select('id');
    if (error) throw new Error(error.message);
    return data?.length ?? 0;
  }
}
