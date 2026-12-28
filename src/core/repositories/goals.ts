import type {
  CreateGoalInput,
  Goal,
  GoalCompletion,
  UpdateGoalInput,
} from '../entities/goal';
import type { DateKey } from '../entities/user';

export interface GoalRepository {
  listGoals(userId: string, options?: { includeInactive?: boolean }): Promise<Goal[]>;
  getGoalById(userId: string, goalId: string): Promise<Goal | null>;
  createGoal(userId: string, input: CreateGoalInput): Promise<Goal>;
  updateGoal(userId: string, goalId: string, input: UpdateGoalInput): Promise<Goal>;
  deleteGoal(userId: string, goalId: string): Promise<void>;

  listCompletionsByDate(userId: string, dateKey: DateKey): Promise<GoalCompletion[]>;
  listCompletionsInRange(
    userId: string,
    fromDate: DateKey,
    toDate: DateKey,
  ): Promise<GoalCompletion[]>;
  createCompletion(
    userId: string,
    input: Omit<GoalCompletion, 'id' | 'userId' | 'completedAt'>,
  ): Promise<GoalCompletion>;
  deleteCompletion(
    userId: string,
    goalId: string,
    dateKey: DateKey,
  ): Promise<GoalCompletion | null>;
  purgeFutureCompletions(userId: string, afterDateKey: DateKey): Promise<number>;
}
