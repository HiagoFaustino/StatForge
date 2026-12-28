import { describe, expect, it } from 'vitest';
import type { Attribute, Goal, GoalCompletion } from '../entities';
import { getAttributeRiskState, pickNextActionGoal } from '../rules/nextAction';
import { calculateTacticalRank, evaluateWeeklyBalance } from '../rules/rank';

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

describe('tactical rank, weekly balance, and next action', () => {
  it('computes tactical rank tiers from total levels', () => {
    expect(calculateTacticalRank([attr('a', 1, 0), attr('b', 1, 0), attr('c', 1, 0), attr('d', 1, 0)]).label).toBe('Recruta');
    expect(calculateTacticalRank([attr('a', 2, 0), attr('b', 2, 0), attr('c', 2, 0), attr('d', 2, 0)]).label).toBe('Operador');
    expect(calculateTacticalRank([attr('a', 4, 0), attr('b', 4, 0), attr('c', 3, 0), attr('d', 3, 0)]).label).toBe('Veterano');
    expect(calculateTacticalRank([attr('a', 6, 0), attr('b', 6, 0), attr('c', 5, 0), attr('d', 5, 0)]).label).toBe('Elite');
    expect(calculateTacticalRank([attr('a', 8, 0), attr('b', 8, 0), attr('c', 8, 0), attr('d', 8, 0)]).label).toBe('Forjado');
  });

  it('detects weekly balance bonus eligibility idempotently', () => {
    const primary = [attr('forca', 1, 0), attr('inteligencia', 1, 0), attr('energia', 1, 0)];
    const completions: GoalCompletion[] = [
      { id: '1', userId: 'u1', goalId: 'g1', attributeId: 'id-forca', completedDate: '2026-12-28', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
      { id: '2', userId: 'u1', goalId: 'g2', attributeId: 'id-inteligencia', completedDate: '2026-12-29', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
      { id: '3', userId: 'u1', goalId: 'g3', attributeId: 'id-energia', completedDate: '2026-12-30', baseXp: 20, bonusPercentApplied: 0, awardedXp: 20, completedAt: '' },
    ];
    const eligible = evaluateWeeklyBalance({
      dateKey: '2026-12-30',
      primaryAttributes: primary,
      completions,
      lastWeeklyBalanceAwardWeek: null,
    });
    expect(eligible.eligibleToAward).toBe(true);

    const already = evaluateWeeklyBalance({
      dateKey: '2026-12-30',
      primaryAttributes: primary,
      completions,
      lastWeeklyBalanceAwardWeek: eligible.weekKey,
    });
    expect(already.eligibleToAward).toBe(false);
    expect(already.alreadyAwarded).toBe(true);
  });

  it('flags demotion risk and prioritizes saving attribute from demotion', () => {
    const forca = attr('forca', 2, 120); // -45 XP -> 75 XP (demotes to Nv.1!)
    const intel = attr('inteligencia', 2, 200); // -45 XP -> 155 XP (stays Nv.2)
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
