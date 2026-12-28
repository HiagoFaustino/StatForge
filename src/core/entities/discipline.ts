import type { DateKey, IsoWeekKey } from './user';

export interface DisciplineState {
  userId: string;
  currentStreak: number;
  bestStreak: number;
  bonusPercent: number;
  streakShields: number;
  lastWeeklyBalanceAwardWeek: IsoWeekKey | null;
  lastEvaluatedDate: DateKey | null;
  simulatedDate: DateKey | null;
  updatedAt: string;
}

export type DailyEvaluationStatus = 'completed' | 'failed' | 'rest' | 'shielded';

export interface AttributePenaltyDetail {
  attributeId: string;
  attributeSlug: string;
  attributeName: string;
  scheduledCount: number;
  completedCount: number;
  deltaXp: number;
  levelBefore: number;
  levelAfter: number;
  demoted: boolean;
  cappedByOfflineLimit: boolean;
}

export interface DailyEvaluation {
  id: string;
  userId: string;
  evaluationDate: DateKey;
  status: DailyEvaluationStatus;
  scheduledGoalsCount: number;
  completedGoalsCount: number;
  streakBefore: number;
  streakAfter: number;
  bonusPercentAfter: number;
  disciplineXpDelta: number;
  shieldUsed: boolean;
  attributePenalties: AttributePenaltyDetail[];
  evaluatedAt: string;
}
