import type { SupabaseClient } from '@supabase/supabase-js';
import {
  calculatePaceSecPerKm,
  type CreateRunLogInput,
  type RunLog,
  type RunRepository,
} from '../../core';
import { mapRunLog, type RunLogRow } from './mappers';

export class SupabaseRunRepository implements RunRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listRuns(userId: string, limit?: number): Promise<RunLog[]> {
    let query = this.client
      .from('run_logs')
      .select('*')
      .eq('user_id', userId)
      .order('run_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as RunLogRow[]).map(mapRunLog);
  }

  async createRun(userId: string, input: CreateRunLogInput): Promise<RunLog> {
    const paceSecPerKm = calculatePaceSecPerKm(input.distanceKm, input.durationMinutes);
    const { data, error } = await this.client
      .from('run_logs')
      .insert({
        user_id: userId,
        run_date: input.runDate,
        distance_km: input.distanceKm,
        duration_minutes: input.durationMinutes,
        pace_sec_per_km: paceSecPerKm,
        min_target_km_snapshot: input.minTargetKmSnapshot,
        met_min_target: input.distanceKm >= input.minTargetKmSnapshot,
        notes: input.notes ?? null,
      })
      .select('*')
      .single<RunLogRow>();
    if (error) throw new Error(error.message);
    return mapRunLog(data);
  }

  async deleteRun(userId: string, runId: string): Promise<void> {
    const { error } = await this.client
      .from('run_logs')
      .delete()
      .eq('user_id', userId)
      .eq('id', runId);
    if (error) throw new Error(error.message);
  }
}
