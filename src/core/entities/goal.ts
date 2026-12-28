import type { DateKey, DayOfWeek } from './user';

export interface Goal {
  id: string;
  userId: string;
  attributeId: string;
  title: string;
  description: string | null;
  xpReward: number;
  scheduledDays: DayOfWeek[];
  startDate: DateKey;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GoalCompletion {
  id: string;
  userId: string;
  goalId: string;
  attributeId: string;
  completedDate: DateKey;
  baseXp: number;
  bonusPercentApplied: number;
  awardedXp: number;
  completedAt: string;
}

export interface CreateGoalInput {
  attributeId: string;
  title: string;
  description?: string | null;
  xpReward: number;
  scheduledDays: DayOfWeek[];
  startDate: DateKey;
}

export interface UpdateGoalInput {
  attributeId?: string;
  title?: string;
  description?: string | null;
  xpReward?: number;
  scheduledDays?: DayOfWeek[];
  isActive?: boolean;
}
