import type { AppDataProvider } from '../../core';
import { SupabaseAuthRepository } from './authRepository';
import { createSupabaseClient } from './client';
import { SupabaseDisciplineRepository } from './disciplineRepository';
import { SupabaseGoalRepository } from './goalRepository';
import { SupabaseHistoryRepository } from './historyRepository';
import { SupabaseRunRepository } from './runRepository';
import { SupabaseStatsRepository } from './statsRepository';
import { SupabaseSyncQueue } from './syncQueue';
import { SupabaseWorkoutRepository } from './workoutRepository';

export function createSupabaseDataProvider(url: string, anonKey: string): AppDataProvider {
  const client = createSupabaseClient(url, anonKey);
  const syncQueue = new SupabaseSyncQueue();

  return {
    mode: 'supabase',
    auth: new SupabaseAuthRepository(client),
    stats: new SupabaseStatsRepository(client),
    goals: new SupabaseGoalRepository(client),
    discipline: new SupabaseDisciplineRepository(client),
    history: new SupabaseHistoryRepository(client),
    workout: new SupabaseWorkoutRepository(client),
    run: new SupabaseRunRepository(client),
    getSyncStatus: () => syncQueue.getStatus(),
    flushSyncQueue: async () => {
      await syncQueue.flush();
    },
  };
}
