import type { Attribute } from '../entities/attribute';
import type {
  AttributePenaltyDetail,
  DailyEvaluationStatus,
} from '../entities/discipline';
import type { Goal, GoalCompletion } from '../entities/goal';
import type { DateKey } from '../entities/user';
import { getDayOfWeekFromDateKey } from './date';
import {
  calculateAttributePenaltyXp,
  calculateLevelProgress,
  clampTotalXp,
  DISCIPLINE_BONUS_MAX_PERCENT,
} from './xp';

export const DISCIPLINE_BONUS_STEP_DAYS = 3;
export const DISCIPLINE_BONUS_STEP_PERCENT = 5;
export const DISCIPLINE_SUCCESS_XP = 30;
export const DISCIPLINE_PENALTY_XP = 40;
export const DISCIPLINE_SHIELD_INTERVAL_DAYS = 14;
export const DISCIPLINE_SHIELD_MAX = 2;
export const MAX_AUTO_SHIELDS_PER_SYNC = 1;
export const MAX_OFFLINE_ATTRIBUTE_PENALTIES = 3;

export interface BonusTierInfo {
  currentBonusPercent: number;
  nextBonusPercent: number | null;
  daysUntilNextTier: number;
}

export interface DayEvaluationResult {
  evaluationDate: DateKey;
  status: DailyEvaluationStatus;
  scheduledGoalsCount: number;
  completedGoalsCount: number;
  streakBefore: number;
  streakAfter: number;
  bestStreakAfter: number;
  bonusPercentAfter: number;
  streakShieldsAfter: number;
  shieldUsed: boolean;
  disciplineXpDelta: number;
  disciplineTotalXpAfter: number;
  attributePenalties: AttributePenaltyDetail[];
}

export function calculateDisciplineBonusPercent(streak: number): number {
  const safeStreak = Math.max(0, Math.floor(streak));
  const steps = Math.floor(safeStreak / DISCIPLINE_BONUS_STEP_DAYS);
  return Math.min(DISCIPLINE_BONUS_MAX_PERCENT, steps * DISCIPLINE_BONUS_STEP_PERCENT);
}

export function getNextBonusTierInfo(streak: number): BonusTierInfo {
  const safeStreak = Math.max(0, Math.floor(streak));
  const currentBonusPercent = calculateDisciplineBonusPercent(safeStreak);
  if (currentBonusPercent >= DISCIPLINE_BONUS_MAX_PERCENT) {
    return {
      currentBonusPercent,
      nextBonusPercent: null,
      daysUntilNextTier: 0,
    };
  }
  const remainder = safeStreak % DISCIPLINE_BONUS_STEP_DAYS;
  return {
    currentBonusPercent,
    nextBonusPercent: currentBonusPercent + DISCIPLINE_BONUS_STEP_PERCENT,
    daysUntilNextTier: DISCIPLINE_BONUS_STEP_DAYS - remainder,
  };
}

export function getDaysUntilNextShield(streak: number, currentShields: number): number | null {
  if (currentShields >= DISCIPLINE_SHIELD_MAX) return null;
  const safeStreak = Math.max(0, Math.floor(streak));
  const rem = safeStreak % DISCIPLINE_SHIELD_INTERVAL_DAYS;
  return DISCIPLINE_SHIELD_INTERVAL_DAYS - rem;
}

export function getScheduledGoalsForDate(
  goals: readonly Goal[],
  dateKey: DateKey,
): Goal[] {
  const weekday = getDayOfWeekFromDateKey(dateKey);
  return goals.filter(
    (g) => g.isActive && g.startDate <= dateKey && g.scheduledDays.includes(weekday),
  );
}

export function evaluateAttributePenalties(params: {
  primaryAttributes: readonly Attribute[];
  scheduledGoals: readonly Goal[];
  completedGoalIds: ReadonlySet<string>;
  shieldProtected: boolean;
  offlinePenaltyCounts?: Readonly<Record<string, number>>;
  maxOfflinePenalties?: number;
}): AttributePenaltyDetail[] {
  const {
    primaryAttributes,
    scheduledGoals,
    completedGoalIds,
    shieldProtected,
    offlinePenaltyCounts,
    maxOfflinePenalties = MAX_OFFLINE_ATTRIBUTE_PENALTIES,
  } = params;

  const penalties: AttributePenaltyDetail[] = [];

  for (const attr of primaryAttributes) {
    const attrGoals = scheduledGoals.filter((g) => g.attributeId === attr.id);
    if (attrGoals.length === 0) continue;

    const completedCount = attrGoals.filter((g) => completedGoalIds.has(g.id)).length;
    if (completedCount >= 1) continue; // >=1 meta protege o atributo

    const levelBefore = calculateLevelProgress(attr.totalXp).level;

    if (shieldProtected) {
      penalties.push({
        attributeId: attr.id,
        attributeSlug: attr.slug,
        attributeName: attr.name,
        scheduledCount: attrGoals.length,
        completedCount: 0,
        deltaXp: 0,
        levelBefore,
        levelAfter: levelBefore,
        demoted: false,
        cappedByOfflineLimit: false,
      });
      continue;
    }

    const alreadyApplied = offlinePenaltyCounts?.[attr.id] ?? 0;
    if (offlinePenaltyCounts && alreadyApplied >= maxOfflinePenalties) {
      penalties.push({
        attributeId: attr.id,
        attributeSlug: attr.slug,
        attributeName: attr.name,
        scheduledCount: attrGoals.length,
        completedCount: 0,
        deltaXp: 0,
        levelBefore,
        levelAfter: levelBefore,
        demoted: false,
        cappedByOfflineLimit: true,
      });
      continue;
    }

    const rawPenalty = calculateAttributePenaltyXp(levelBefore);
    const totalXpAfter = clampTotalXp(attr.totalXp, -rawPenalty);
    const deltaXp = totalXpAfter - attr.totalXp; // <= 0
    const levelAfter = calculateLevelProgress(totalXpAfter).level;

    penalties.push({
      attributeId: attr.id,
      attributeSlug: attr.slug,
      attributeName: attr.name,
      scheduledCount: attrGoals.length,
      completedCount: 0,
      deltaXp,
      levelBefore,
      levelAfter,
      demoted: levelAfter < levelBefore,
      cappedByOfflineLimit: false,
    });
  }

  return penalties;
}

export function evaluateDisciplineDay(params: {
  evaluationDate: DateKey;
  goals: readonly Goal[];
  completions: readonly GoalCompletion[];
  currentStreak: number;
  bestStreak: number;
  disciplineTotalXp: number;
  streakShields?: number;
  allowShieldConsumption?: boolean;
  primaryAttributes?: readonly Attribute[];
  offlinePenaltyCounts?: Readonly<Record<string, number>>;
  maxOfflinePenalties?: number;
}): DayEvaluationResult {
  const {
    evaluationDate,
    goals,
    completions,
    primaryAttributes = [],
    offlinePenaltyCounts,
    maxOfflinePenalties = MAX_OFFLINE_ATTRIBUTE_PENALTIES,
    allowShieldConsumption = true,
  } = params;

  const streakBefore = Math.max(0, Math.floor(params.currentStreak));
  const bestStreakBefore = Math.max(streakBefore, Math.floor(params.bestStreak));
  const xpBefore = Math.max(0, Math.floor(params.disciplineTotalXp));
  const shieldsBefore = Math.min(
    DISCIPLINE_SHIELD_MAX,
    Math.max(0, Math.floor(params.streakShields ?? 0)),
  );

  const scheduledGoals = getScheduledGoalsForDate(goals, evaluationDate);
  const completedGoalIds = new Set(
    completions
      .filter((c) => c.completedDate === evaluationDate)
      .map((c) => c.goalId),
  );
  const completedGoalsCount = scheduledGoals.filter((g) => completedGoalIds.has(g.id)).length;

  let status: DailyEvaluationStatus;
  let streakAfter: number;
  let disciplineTotalXpAfter: number;
  let streakShieldsAfter = shieldsBefore;
  let shieldUsed = false;
  let attributePenalties: AttributePenaltyDetail[] = [];

  if (scheduledGoals.length === 0) {
    status = 'rest';
    streakAfter = streakBefore;
    disciplineTotalXpAfter = xpBefore;
  } else if (completedGoalsCount === scheduledGoals.length) {
    status = 'completed';
    streakAfter = streakBefore + 1;
    disciplineTotalXpAfter = clampTotalXp(xpBefore, DISCIPLINE_SUCCESS_XP);
    if (streakAfter > 0 && streakAfter % DISCIPLINE_SHIELD_INTERVAL_DAYS === 0) {
      streakShieldsAfter = Math.min(DISCIPLINE_SHIELD_MAX, shieldsBefore + 1);
    }
  } else if (shieldsBefore > 0 && allowShieldConsumption) {
    status = 'shielded';
    shieldUsed = true;
    streakShieldsAfter = shieldsBefore - 1;
    streakAfter = streakBefore;
    disciplineTotalXpAfter = xpBefore;
    attributePenalties = evaluateAttributePenalties({
      primaryAttributes,
      scheduledGoals,
      completedGoalIds,
      shieldProtected: true,
    });
  } else {
    status = 'failed';
    streakAfter = 0;
    disciplineTotalXpAfter = clampTotalXp(xpBefore, -DISCIPLINE_PENALTY_XP);
    attributePenalties = evaluateAttributePenalties({
      primaryAttributes,
      scheduledGoals,
      completedGoalIds,
      shieldProtected: false,
      offlinePenaltyCounts,
      maxOfflinePenalties,
    });
  }

  const bonusPercentAfter = calculateDisciplineBonusPercent(streakAfter);
  const bestStreakAfter = Math.max(bestStreakBefore, streakAfter);
  const disciplineXpDelta = disciplineTotalXpAfter - xpBefore;

  return {
    evaluationDate,
    status,
    scheduledGoalsCount: scheduledGoals.length,
    completedGoalsCount,
    streakBefore,
    streakAfter,
    bestStreakAfter,
    bonusPercentAfter,
    streakShieldsAfter,
    shieldUsed,
    disciplineXpDelta,
    disciplineTotalXpAfter,
    attributePenalties,
  };
}
