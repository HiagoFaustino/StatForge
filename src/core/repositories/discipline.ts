import type { DailyEvaluation, DisciplineState } from '../entities/discipline';
import type { DateKey } from '../entities/user';

export interface DisciplineRepository {
  getState(userId: string): Promise<DisciplineState>;
  saveState(
    userId: string,
    state: Omit<DisciplineState, 'userId' | 'updatedAt'>,
  ): Promise<DisciplineState>;
  getEvaluationByDate(userId: string, dateKey: DateKey): Promise<DailyEvaluation | null>;
  listEvaluations(userId: string, limit?: number): Promise<DailyEvaluation[]>;
  createEvaluation(
    userId: string,
    input: Omit<DailyEvaluation, 'id' | 'userId' | 'evaluatedAt'>,
  ): Promise<DailyEvaluation>;
  purgeFutureEvaluations(userId: string, afterDateKey: DateKey): Promise<number>;
}
