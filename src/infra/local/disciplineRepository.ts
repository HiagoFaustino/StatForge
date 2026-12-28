import type {
  DailyEvaluation,
  DateKey,
  DisciplineRepository,
  DisciplineState,
} from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalDisciplineRepository implements DisciplineRepository {
  async getState(userId: string): Promise<DisciplineState> {
    const data = readLocalUserData(userId);
    return { ...data.disciplineState };
  }

  async saveState(
    userId: string,
    state: Omit<DisciplineState, 'userId' | 'updatedAt'>,
  ): Promise<DisciplineState> {
    const data = readLocalUserData(userId);
    const updated: DisciplineState = {
      userId,
      currentStreak: Math.max(0, state.currentStreak),
      bestStreak: Math.max(state.currentStreak, state.bestStreak),
      bonusPercent: Math.min(50, Math.max(0, state.bonusPercent)),
      streakShields: Math.min(2, Math.max(0, state.streakShields)),
      lastWeeklyBalanceAwardWeek: state.lastWeeklyBalanceAwardWeek,
      lastEvaluatedDate: state.lastEvaluatedDate,
      simulatedDate: state.simulatedDate,
      updatedAt: new Date().toISOString(),
    };
    writeLocalUserData(userId, { ...data, disciplineState: updated });
    return updated;
  }

  async getEvaluationByDate(userId: string, dateKey: DateKey): Promise<DailyEvaluation | null> {
    const data = readLocalUserData(userId);
    return data.evaluations.find((e) => e.evaluationDate === dateKey) ?? null;
  }

  async listEvaluations(userId: string, limit?: number): Promise<DailyEvaluation[]> {
    const data = readLocalUserData(userId);
    const sorted = [...data.evaluations].sort((a, b) =>
      b.evaluationDate.localeCompare(a.evaluationDate),
    );
    return limit ? sorted.slice(0, limit) : sorted;
  }

  async createEvaluation(
    userId: string,
    input: Omit<DailyEvaluation, 'id' | 'userId' | 'evaluatedAt'>,
  ): Promise<DailyEvaluation> {
    const data = readLocalUserData(userId);
    const existing = data.evaluations.find(
      (e) => e.evaluationDate === input.evaluationDate,
    );
    if (existing) return existing;

    const evaluation: DailyEvaluation = {
      id: generateId(),
      userId,
      ...input,
      evaluatedAt: new Date().toISOString(),
    };
    writeLocalUserData(userId, {
      ...data,
      evaluations: [evaluation, ...data.evaluations],
    });
    return evaluation;
  }

  async purgeFutureEvaluations(userId: string, afterDateKey: DateKey): Promise<number> {
    const data = readLocalUserData(userId);
    const kept = data.evaluations.filter((e) => e.evaluationDate <= afterDateKey);
    const removed = data.evaluations.length - kept.length;
    if (removed > 0) {
      writeLocalUserData(userId, { ...data, evaluations: kept });
    }
    return removed;
  }
}
