import type {
  CreateGoalInput,
  DateKey,
  Goal,
  GoalCompletion,
  GoalRepository,
  UpdateGoalInput,
} from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalGoalRepository implements GoalRepository {
  async listGoals(userId: string, options?: { includeInactive?: boolean }): Promise<Goal[]> {
    const data = readLocalUserData(userId);
    const items = options?.includeInactive
      ? data.goals
      : data.goals.filter((g) => g.isActive);
    return [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async getGoalById(userId: string, goalId: string): Promise<Goal | null> {
    const data = readLocalUserData(userId);
    return data.goals.find((g) => g.id === goalId) ?? null;
  }

  async createGoal(userId: string, input: CreateGoalInput): Promise<Goal> {
    const data = readLocalUserData(userId);
    const nowIso = new Date().toISOString();
    const goal: Goal = {
      id: generateId(),
      userId,
      attributeId: input.attributeId,
      title: input.title,
      description: input.description ?? null,
      xpReward: input.xpReward,
      scheduledDays: [...input.scheduledDays],
      startDate: input.startDate,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    writeLocalUserData(userId, { ...data, goals: [...data.goals, goal] });
    return goal;
  }

  async updateGoal(userId: string, goalId: string, input: UpdateGoalInput): Promise<Goal> {
    const data = readLocalUserData(userId);
    const idx = data.goals.findIndex((g) => g.id === goalId);
    if (idx === -1) {
      throw new Error('Meta não encontrada.');
    }
    const existing = data.goals[idx];
    const updated: Goal = {
      ...existing,
      attributeId: input.attributeId ?? existing.attributeId,
      title: input.title ?? existing.title,
      description: input.description !== undefined ? input.description : existing.description,
      xpReward: input.xpReward ?? existing.xpReward,
      scheduledDays: input.scheduledDays ? [...input.scheduledDays] : existing.scheduledDays,
      isActive: input.isActive !== undefined ? input.isActive : existing.isActive,
      updatedAt: new Date().toISOString(),
    };
    const nextGoals = [...data.goals];
    nextGoals[idx] = updated;
    writeLocalUserData(userId, { ...data, goals: nextGoals });
    return updated;
  }

  async deleteGoal(userId: string, goalId: string): Promise<void> {
    const data = readLocalUserData(userId);
    writeLocalUserData(userId, {
      ...data,
      goals: data.goals.filter((g) => g.id !== goalId),
      completions: data.completions.filter((c) => c.goalId !== goalId),
    });
  }

  async listCompletionsByDate(userId: string, dateKey: DateKey): Promise<GoalCompletion[]> {
    const data = readLocalUserData(userId);
    return data.completions.filter((c) => c.completedDate === dateKey);
  }

  async listCompletionsInRange(
    userId: string,
    fromDate: DateKey,
    toDate: DateKey,
  ): Promise<GoalCompletion[]> {
    const data = readLocalUserData(userId);
    return data.completions.filter(
      (c) => c.completedDate >= fromDate && c.completedDate <= toDate,
    );
  }

  async createCompletion(
    userId: string,
    input: Omit<GoalCompletion, 'id' | 'userId' | 'completedAt'>,
  ): Promise<GoalCompletion> {
    const data = readLocalUserData(userId);
    const duplicate = data.completions.find(
      (c) => c.goalId === input.goalId && c.completedDate === input.completedDate,
    );
    if (duplicate) return duplicate;

    const completion: GoalCompletion = {
      id: generateId(),
      userId,
      ...input,
      completedAt: new Date().toISOString(),
    };
    writeLocalUserData(userId, {
      ...data,
      completions: [...data.completions, completion],
    });
    return completion;
  }

  async deleteCompletion(
    userId: string,
    goalId: string,
    dateKey: DateKey,
  ): Promise<GoalCompletion | null> {
    const data = readLocalUserData(userId);
    const target = data.completions.find(
      (c) => c.goalId === goalId && c.completedDate === dateKey,
    );
    if (!target) return null;
    writeLocalUserData(userId, {
      ...data,
      completions: data.completions.filter((c) => c.id !== target.id),
    });
    return target;
  }

  async purgeFutureCompletions(userId: string, afterDateKey: DateKey): Promise<number> {
    const data = readLocalUserData(userId);
    const kept = data.completions.filter((c) => c.completedDate <= afterDateKey);
    const removed = data.completions.length - kept.length;
    if (removed > 0) {
      writeLocalUserData(userId, { ...data, completions: kept });
    }
    return removed;
  }
}
