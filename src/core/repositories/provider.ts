import type { LocalBackupPayload } from '../entities/backup';
import type { DataMode } from '../entities/user';
import type { AuthRepository } from './auth';
import type { DisciplineRepository } from './discipline';
import type { GoalRepository } from './goals';
import type { HistoryRepository } from './history';
import type { RunRepository } from './run';
import type { StatsRepository } from './stats';
import type { WorkoutRepository } from './workout';

export interface BackupRepository {
  exportUserBackup(userId: string): Promise<LocalBackupPayload>;
  importUserBackup(userId: string, payload: unknown): Promise<void>;
}

export interface SyncStatusSnapshot {
  pendingCount: number;
  isOnline: boolean;
  lastSyncedAt: string | null;
}

export interface AppDataProvider {
  readonly mode: DataMode;
  readonly auth: AuthRepository;
  readonly stats: StatsRepository;
  readonly goals: GoalRepository;
  readonly discipline: DisciplineRepository;
  readonly history: HistoryRepository;
  readonly workout: WorkoutRepository;
  readonly run: RunRepository;
  readonly backup?: BackupRepository;
  getSyncStatus?(): SyncStatusSnapshot;
  flushSyncQueue?(): Promise<void>;
}
