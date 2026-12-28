import { describe, expect, it } from 'vitest';
import type { Attribute, Goal, GoalCompletion } from '../entities';
import { getAttributeRiskState, pickNextActionGoal } from '../rules/nextAction';
import {
  calculateCharacterProgress,
  calculateTacticalRank,
  characterMinTotalXpForLevel,
  characterXpRequiredForNextLevel,
  evaluateWeeklyBalance,
} from '../rules/rank';

function attr(slug: string, level: number, totalXp: number): Attribute {
  return {
    id: `id-${slug}`,
    userId: 'u1',
    slug,
    name: slug,
    kind: slug === 'disciplina' ? 'special' : 'primary',
    colorHex: '#22D3EE',
    icon: 'zap',
    totalXp,
    level,
    sortOrder: 1,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };
}

describe('character level curve, tactical rank, weekly balance & next action', () => {
  it('matches documented character XP curve starting at Nv.1 with 0 XP', () => {
    expect(characterXpRequiredForNextLevel(1)).toBe(250);
    expect(characterXpRequiredForNextLevel(2)).toBe(350);
    expect(characterXpRequiredForNextLevel(3)).toBe(450);

    expect(characterMinTotalXpForLevel(1)).toBe(0);
    expect(characterMinTotalXpForLevel(2)).toBe(250);
    expect(characterMinTotalXpForLevel(3)).toBe(600);
    expect(characterMinTotalXpForLevel(4)).toBe(1050);
    expect(characterMinTotalXpForLevel(10)).toBe(5850);
    expect(characterMinTotalXpForLevel(20)).toBe(21850);

    expect(calculateCharacterProgress(0)).toMatchObject({
      level: 1,
      totalXp: 0,
      xpInCurrentLevel: 0,
      xpRequiredForNextLevel: 250,
    });
    expect(calculateCharacterProgress(249).level).toBe(1);
    expect(calculateCharacterProgress(250).level).toBe(2);
    expect(calculateCharacterProgress(600).level).toBe(3);
  });

  it('computes tactical rank tiers from character total XP level (NOT sum of attr levels)', () => {
    // 4 attrs at level 1, 0 XP -> Character Nv.1 Recruta (NOT Nv.4!)
    expect(
      calculateTacticalRank([attr('a', 1, 0), attr('b', 1, 0), attr('c', 1, 0), attr('d', 1, 0)]),
    ).toMatchObject({
      code: 'recruta',
      label: 'Recruta',
      characterLevel: 1,
      totalLevel: 1,
    });

    // 1050 total XP -> Nv.4 Operador
    expect(
      calculateTacticalRank([attr('a', 3, 500), attr('b', 2, 300), attr('c', 2, 250)]),
    ).toMatchObject({
      code: 'operador',
      label: 'Operador',
      characterLevel: 4,
    });

    // 21850 total XP -> Nv.20 Forjado
    expect(calculateTacticalRank([attr('a', 10, 21850)])).toMatchObject({
      code: 'forjado',
      label: 'Forjado',
      characterLevel: 20,
    });
  });

  it('detects weekly balance bonus dynamically for N primaries and 1 primary', () => {
    const primary = [attr('forca', 1, 0), attr('inteligencia', 1, 0), attr('energia', 1, 0)];
    const completions: GoalCompletion[] = [
      { id: '1', userId: 'u1', goalId: 'g1', attributeId: 'id-forca', completedDate: '2026-12-28', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
      { id: '2', userId: 'u1', goalId: 'g2', attributeId: 'id-inteligencia', completedDate: '2026-12-29', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
      { id: '3', userId: 'u1', goalId: 'g3', attributeId: 'id-energia', completedDate: '2026-12-30', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
    ];
    expect(
      evaluateWeeklyBalance({
        dateKey: '2026-12-30',
        primaryAttributes: primary,
        completions,
        lastWeeklyBalanceAwardWeek: null,
      }).eligibleToAward,
    ).toBe(true);

    // With only 1 primary attribute, requires 3 check-ins in the week
    const single = [attr('forca', 1, 0)];
    expect(
      evaluateWeeklyBalance({
        dateKey: '2026-12-30',
        primaryAttributes: single,
        completions: [completions[0]],
        lastWeeklyBalanceAwardWeek: null,
      }).eligibleToAward,
    ).toBe(false);
  });

  it('flags demotion risk and prioritizes saving attribute from demotion', () => {
    const forca = attr('forca', 2, 120);
    const intel = attr('inteligencia', 2, 200);
    const goals: Goal[] = [
      { id: 'g-f', userId: 'u1', attributeId: forca.id, title: 'Treino', description: null, xpReward: 20, scheduledDays: [1], startDate: '2026-12-28', isActive: true, createdAt: '', updatedAt: '' },
      { id: 'g-i', userId: 'u1', attributeId: intel.id, title: 'Estudo', description: null, xpReward: 30, scheduledDays: [1], startDate: '2026-12-28', isActive: true, createdAt: '', updatedAt: '' },
    ];

    expect(
      getAttributeRiskState({ attribute: forca, todayGoals: goals, completedGoalIds: new Set() }),
    ).toMatchObject({
      status: 'at_risk',
      potentialPenaltyXp: 45,
      willDemoteIfFailed: true,
      levelIfFailed: 1,
    });

    const next = pickNextActionGoal({
      primaryAttributes: [forca, intel],
      todayGoals: goals,
      completedGoalIds: new Set(),
    });
    expect(next?.goal.id).toBe('g-f');
    expect(next?.reasonKind).toBe('save_demotion');
  });
});
