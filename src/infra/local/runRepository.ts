import {
  calculatePaceSecPerKm,
  type CreateRunLogInput,
  type RunLog,
  type RunRepository,
} from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalRunRepository implements RunRepository {
  async listRuns(userId: string, limit?: number): Promise<RunLog[]> {
    const data = readLocalUserData(userId);
    const sorted = [...data.runLogs].sort((a, b) => {
      if (b.runDate !== a.runDate) return b.runDate.localeCompare(a.runDate);
      return b.createdAt.localeCompare(a.createdAt);
    });
    return limit ? sorted.slice(0, limit) : sorted;
  }

  async createRun(userId: string, input: CreateRunLogInput): Promise<RunLog> {
    const data = readLocalUserData(userId);
    const nowIso = new Date().toISOString();
    const paceSecPerKm = calculatePaceSecPerKm(input.distanceKm, input.durationMinutes);
    const log: RunLog = {
      id: generateId(),
      userId,
      runDate: input.runDate,
      distanceKm: input.distanceKm,
      durationMinutes: input.durationMinutes,
      paceSecPerKm,
      minTargetKmSnapshot: input.minTargetKmSnapshot,
      metMinTarget: input.distanceKm >= input.minTargetKmSnapshot,
      notes: input.notes ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    writeLocalUserData(userId, {
      ...data,
      runLogs: [log, ...data.runLogs],
    });
    return log;
  }

  async deleteRun(userId: string, runId: string): Promise<void> {
    const data = readLocalUserData(userId);
    writeLocalUserData(userId, {
      ...data,
      runLogs: data.runLogs.filter((r) => r.id !== runId),
    });
  }
}
