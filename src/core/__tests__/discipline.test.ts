import { describe, expect, it } from 'vitest';
import type { Attribute, Goal, GoalCompletion } from '../entities';
import {
  calculateDisciplineBonusPercent,
  DISCIPLINE_PENALTY_XP,
  DISCIPLINE_SHIELD_MAX,
  DISCIPLINE_SUCCESS_XP,
  evaluateDisciplineDay,
  getDaysUntilNextShield,
  getNextBonusTierInfo,
} from '../rules/discipline';

function makeAttr(slug: string, id: string, totalXp: number, level = 1): Attribute {
  return {
    id,
    userId: 'user-1',
    slug,
    name: slug,
    kind: slug === 'disciplina' ? 'special' : 'primary',
    colorHex: '#FF4D5A',
    icon: 'dumbbell',
    totalXp,
    level,
    sortOrder: 1,
    isActive: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    userId: 'user-1',
    attributeId: 'attr-forca',
    title: 'Treinar',
    description: null,
    xpReward: 25,
    scheduledDays: [1, 3, 5],
    startDate: '2026-12-21',
    isActive: true,
    createdAt: '2026-12-21T10:00:00Z',
    updatedAt: '2026-12-21T10:00:00Z',
    ...overrides,
  };
}

function makeCompletion(goalId: string, dateKey: string, attributeId = 'attr-forca'): GoalCompletion {
  return {
    id: `comp-${goalId}-${dateKey}`,
    userId: 'user-1',
    goalId,
    attributeId,
    completedDate: dateKey,
    baseXp: 25,
    bonusPercentApplied: 0,
    awardedXp: 25,
    completedAt: `${dateKey}T12:00:00Z`,
  };
}

describe('discipline rules, shields & hardcore 30% attribute penalties', () => {
  it('computes +5% bonus every 3 days up to +50% cap', () => {
    expect(calculateDisciplineBonusPercent(0)).toBe(0);
    expect(calculateDisciplineBonusPercent(2)).toBe(0);
    expect(calculateDisciplineBonusPercent(3)).toBe(5);
    expect(calculateDisciplineBonusPercent(6)).toBe(10);
    expect(calculateDisciplineBonusPercent(30)).toBe(50);
    expect(calculateDisciplineBonusPercent(60)).toBe(50);
  });

  it('returns next bonus tier and shield countdown', () => {
    expect(getNextBonusTierInfo(2)).toEqual({
      currentBonusPercent: 0,
      nextBonusPercent: 5,
      daysUntilNextTier: 1,
    });
    expect(getDaysUntilNextShield(13, 0)).toBe(1);
    expect(getDaysUntilNextShield(14, 2)).toBeNull();
  });

  it('grants +1 shield at 14-day streak milestone up to max 2', () => {
    const goals = [makeGoal({ id: 'g1', scheduledDays: [1] })];
    const completions = [makeCompletion('g1', '2026-12-28')];

    const res = evaluateDisciplineDay({
      evaluationDate: '2026-12-28',
      goals,
      completions,
      currentStreak: 13,
      bestStreak: 13,
      disciplineTotalXp: 200,
      streakShields: 0,
    });
    expect(res.status).toBe('completed');
    expect(res.streakAfter).toBe(14);
    expect(res.streakShieldsAfter).toBe(1);
    expect(res.disciplineXpDelta).toBe(DISCIPLINE_SUCCESS_XP);

    const capped = evaluateDisciplineDay({
      evaluationDate: '2026-12-28',
      goals,
      completions,
      currentStreak: 27,
      bestStreak: 27,
      disciplineTotalXp: 300,
      streakShields: DISCIPLINE_SHIELD_MAX,
    });
    expect(capped.streakShieldsAfter).toBe(DISCIPLINE_SHIELD_MAX);
  });

  it('consumes shield on failure: protects streak, Discipline XP and -30% attribute penalties', () => {
    const primary = [makeAttr('forca', 'attr-forca', 120, 2)];
    const goals = [makeGoal({ id: 'g1', scheduledDays: [1], attributeId: 'attr-forca' })];

    const res = evaluateDisciplineDay({
      evaluationDate: '2026-12-28',
      goals,
      completions: [],
      currentStreak: 14,
      bestStreak: 14,
      disciplineTotalXp: 300,
      streakShields: 1,
      allowShieldConsumption: true,
      primaryAttributes: primary,
    });

    expect(res.status).toBe('shielded');
    expect(res.shieldUsed).toBe(true);
    expect(res.streakShieldsAfter).toBe(0);
    expect(res.streakAfter).toBe(14);
    expect(res.disciplineXpDelta).toBe(0);
    expect(res.attributePenalties[0]?.deltaXp).toBe(0);
  });

  it('protects attribute when >=1 of N goals done while Discipline still fails', () => {
    const primary = [
      makeAttr('forca', 'attr-forca', 120, 2), // 1/2 done -> PROTECTED
      makeAttr('inteligencia', 'attr-int', 120, 2), // 0/1 done -> -45 XP, DEMOTED to Nv.1!
      makeAttr('energia', 'attr-ene', 50, 1), // 0 scheduled -> NEUTRAL
    ];
    const goals = [
      makeGoal({ id: 'f1', scheduledDays: [1], attributeId: 'attr-forca' }),
      makeGoal({ id: 'f2', scheduledDays: [1], attributeId: 'attr-forca' }),
      makeGoal({ id: 'i1', scheduledDays: [1], attributeId: 'attr-int' }),
    ];
    const completions = [makeCompletion('f1', '2026-12-28', 'attr-forca')];

    const res = evaluateDisciplineDay({
      evaluationDate: '2026-12-28',
      goals,
      completions,
      currentStreak: 6,
      bestStreak: 6,
      disciplineTotalXp: 180,
      streakShields: 0,
      primaryAttributes: primary,
    });

    expect(res.status).toBe('failed');
    expect(res.streakAfter).toBe(0);
    expect(res.bonusPercentAfter).toBe(0);
    expect(res.disciplineXpDelta).toBe(-DISCIPLINE_PENALTY_XP);

    // Only Inteligencia was penalized (Forca protected, Energia neutral)
    expect(res.attributePenalties).toHaveLength(1);
    expect(res.attributePenalties[0]).toMatchObject({
      attributeSlug: 'inteligencia',
      deltaXp: -45,
      levelBefore: 2,
      levelAfter: 1,
      demoted: true,
      cappedByOfflineLimit: false,
    });
  });

  it('caps offline penalties at MAX_OFFLINE_ATTRIBUTE_PENALTIES (3)', () => {
    const primary = [makeAttr('forca', 'attr-forca', 200, 2)];
    const goals = [makeGoal({ id: 'f1', scheduledDays: [1], attributeId: 'attr-forca' })];

    const res = evaluateDisciplineDay({
      evaluationDate: '2026-12-28',
      goals,
      completions: [],
      currentStreak: 0,
      bestStreak: 3,
      disciplineTotalXp: 0,
      primaryAttributes: primary,
      offlinePenaltyCounts: { 'attr-forca': 3 },
      maxOfflinePenalties: 3,
    });

    expect(res.attributePenalties[0]).toMatchObject({
      attributeSlug: 'forca',
      deltaXp: 0,
      cappedByOfflineLimit: true,
    });
  });

  it('treats day with no scheduled goals as neutral rest', () => {
    const goals = [makeGoal({ id: 'g1', scheduledDays: [1, 3, 5] })];
    const res = evaluateDisciplineDay({
      evaluationDate: '2026-12-27', // Sunday
      goals,
      completions: [],
      currentStreak: 6,
      bestStreak: 6,
      disciplineTotalXp: 180,
    });
    expect(res.status).toBe('rest');
    expect(res.streakAfter).toBe(6);
    expect(res.disciplineXpDelta).toBe(0);
  });
});
