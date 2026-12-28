import type { RunLog } from '../entities/run';
import type { DateKey } from '../entities/user';

export interface CreateRunLogInput {
  runDate: DateKey;
  distanceKm: number;
  durationMinutes: number;
  minTargetKmSnapshot: number;
  notes?: string | null;
}

export interface RunRepository {
  listRuns(userId: string, limit?: number): Promise<RunLog[]>;
  createRun(userId: string, input: CreateRunLogInput): Promise<RunLog>;
  deleteRun(userId: string, runId: string): Promise<void>;
}
