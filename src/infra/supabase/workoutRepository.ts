import type { SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeExerciseKey,
  type CreateWorkoutEntryInput,
  type CreateWorkoutSessionInput,
  type ExerciseMode,
  type ExercisePersonalRecord,
  type UpdateWorkoutSessionInput,
  type UpsertExercisePRInput,
  type WorkoutEntry,
  type WorkoutRepository,
  type WorkoutSessionWithEntries,
} from '../../core';
import {
  mapExercisePR,
  mapWorkoutEntry,
  mapWorkoutSession,
  type ExercisePRRow,
  type WorkoutEntryRow,
  type WorkoutSessionRow,
} from './mappers';

export class SupabaseWorkoutRepository implements WorkoutRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listSessions(userId: string, limit?: number): Promise<WorkoutSessionWithEntries[]> {
    let query = this.client
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (limit) query = query.limit(limit);

    const { data: sessionRows, error } = await query;
    if (error) throw new Error(error.message);

    const sessions = (sessionRows as WorkoutSessionRow[]).map(mapWorkoutSession);
    if (sessions.length === 0) return [];

    const sessionIds = sessions.map((s) => s.id);
    const { data: entryRows, error: entriesError } = await this.client
      .from('workout_entries')
      .select('*')
      .eq('user_id', userId)
      .in('session_id', sessionIds)
      .order('sort_order', { ascending: true });
    if (entriesError) throw new Error(entriesError.message);

    const entries = (entryRows as WorkoutEntryRow[]).map(mapWorkoutEntry);
    return sessions.map((s) => ({
      ...s,
      entries: entries.filter((e) => e.sessionId === s.id),
    }));
  }

  async createSession(
    userId: string,
    input: CreateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const { data: sessionRow, error } = await this.client
      .from('workout_sessions')
      .insert({
        user_id: userId,
        session_date: input.sessionDate,
        title: input.title,
        notes: input.notes ?? null,
      })
      .select('*')
      .single<WorkoutSessionRow>();
    if (error) throw new Error(error.message);

    const session = mapWorkoutSession(sessionRow);
    const payload = input.entries.map((e, idx) => ({
      user_id: userId,
      session_id: session.id,
      exercise_name: e.exerciseName,
      mode: e.mode,
      sets: e.sets,
      reps: e.reps,
      weight_kg: e.mode === 'weight' ? e.weightKg ?? null : null,
      notes: e.notes ?? null,
      sort_order: e.sortOrder ?? idx,
    }));

    const { data: entryRows, error: entryError } = await this.client
      .from('workout_entries')
      .insert(payload)
      .select('*');
    if (entryError) throw new Error(entryError.message);

    return {
      ...session,
      entries: (entryRows as WorkoutEntryRow[]).map(mapWorkoutEntry),
    };
  }

  async updateSession(
    userId: string,
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const { data: sessionRow, error } = await this.client
      .from('workout_sessions')
      .update({
        session_date: input.sessionDate,
        title: input.title,
        notes: input.notes ?? null,
      })
      .eq('user_id', userId)
      .eq('id', sessionId)
      .select('*')
      .single<WorkoutSessionRow>();
    if (error) throw new Error(error.message);

    const { error: deleteErr } = await this.client
      .from('workout_entries')
      .delete()
      .eq('user_id', userId)
      .eq('session_id', sessionId);
    if (deleteErr) throw new Error(deleteErr.message);

    const payload = input.entries.map((e, idx) => ({
      user_id: userId,
      session_id: sessionId,
      exercise_name: e.exerciseName,
      mode: e.mode,
      sets: e.sets,
      reps: e.reps,
      weight_kg: e.mode === 'weight' ? e.weightKg ?? null : null,
      notes: e.notes ?? null,
      sort_order: e.sortOrder ?? idx,
    }));

    const { data: entryRows, error: entryError } = await this.client
      .from('workout_entries')
      .insert(payload)
      .select('*');
    if (entryError) throw new Error(entryError.message);

    return {
      ...mapWorkoutSession(sessionRow),
      entries: (entryRows as WorkoutEntryRow[]).map(mapWorkoutEntry),
    };
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const { error } = await this.client
      .from('workout_sessions')
      .delete()
      .eq('user_id', userId)
      .eq('id', sessionId);
    if (error) throw new Error(error.message);
  }

  async addEntry(
    userId: string,
    sessionId: string,
    input: CreateWorkoutEntryInput,
  ): Promise<WorkoutEntry> {
    const { data, error } = await this.client
      .from('workout_entries')
      .insert({
        user_id: userId,
        session_id: sessionId,
        exercise_name: input.exerciseName,
        mode: input.mode,
        sets: input.sets,
        reps: input.reps,
        weight_kg: input.mode === 'weight' ? input.weightKg ?? null : null,
        notes: input.notes ?? null,
        sort_order: input.sortOrder ?? 0,
      })
      .select('*')
      .single<WorkoutEntryRow>();
    if (error) throw new Error(error.message);
    return mapWorkoutEntry(data);
  }

  async deleteEntry(userId: string, entryId: string): Promise<void> {
    const { error } = await this.client
      .from('workout_entries')
      .delete()
      .eq('user_id', userId)
      .eq('id', entryId);
    if (error) throw new Error(error.message);
  }

  async listExercisePRs(userId: string): Promise<ExercisePersonalRecord[]> {
    const { data, error } = await this.client
      .from('exercise_prs')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as ExercisePRRow[]).map(mapExercisePR);
  }

  async upsertExercisePR(
    userId: string,
    input: UpsertExercisePRInput,
  ): Promise<ExercisePersonalRecord> {
    const exerciseKey = normalizeExerciseKey(input.exerciseName);
    const { data, error } = await this.client
      .from('exercise_prs')
      .upsert(
        {
          user_id: userId,
          exercise_key: exerciseKey,
          exercise_name: input.exerciseName,
          mode: input.mode,
          pr_value: input.prValue,
          pr_reps: input.mode === 'weight' ? input.prReps ?? null : null,
          achieved_date: input.achievedDate ?? null,
          notes: input.notes ?? null,
        },
        { onConflict: 'user_id,exercise_key,mode' },
      )
      .select('*')
      .single<ExercisePRRow>();
    if (error) throw new Error(error.message);
    return mapExercisePR(data);
  }

  async deleteExercisePR(
    userId: string,
    exerciseKey: string,
    mode: ExerciseMode,
  ): Promise<void> {
    const { error } = await this.client
      .from('exercise_prs')
      .delete()
      .eq('user_id', userId)
      .eq('exercise_key', exerciseKey)
      .eq('mode', mode);
    if (error) throw new Error(error.message);
  }
}
