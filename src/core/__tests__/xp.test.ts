import { describe, expect, it } from 'vitest';
import {
  applyDisciplineBonus,
  calculateAttributePenaltyXp,
  calculateLevelProgress,
  clampGoalXpReward,
  clampTotalXp,
  GOAL_DIFFICULTY_PRESETS,
  GOAL_XP_MAX,
  GOAL_XP_MIN,
  minTotalXpForLevel,
  xpRequiredForNextLevel,
} from '../rules/xp';

describe('xp, level curve, and hardcore 30% penalty', () => {
  it('matches documented xpRequired and minTotalXp table', () => {
    expect(xpRequiredForNextLevel(1)).toBe(100);
    expect(xpRequiredForNextLevel(2)).toBe(150);
    expect(xpRequiredForNextLevel(3)).toBe(200);
    expect(xpRequiredForNextLevel(4)).toBe(250);
    expect(xpRequiredForNextLevel(5)).toBe(300);

    expect(minTotalXpForLevel(1)).toBe(0);
    expect(minTotalXpForLevel(2)).toBe(100);
    expect(minTotalXpForLevel(3)).toBe(250);
    expect(minTotalXpForLevel(4)).toBe(450);
    expect(minTotalXpForLevel(5)).toBe(700);
    expect(minTotalXpForLevel(6)).toBe(1000);
  });

  it('computes Hardcore 30% penalty in multiples of 5', () => {
    expect(calculateAttributePenaltyXp(1)).toBe(30);
    expect(calculateAttributePenaltyXp(2)).toBe(45);
    expect(calculateAttributePenaltyXp(3)).toBe(60);
    expect(calculateAttributePenaltyXp(4)).toBe(75);
    expect(calculateAttributePenaltyXp(5)).toBe(90);
  });

  it('allows level demotion with absolute floor 0 XP and never drops a full level at once', () => {
    // Nv.2 with 120 XP loses 45 XP -> 75 XP (demotes to Nv.1)
    const afterNv2 = calculateLevelProgress(clampTotalXp(120, -calculateAttributePenaltyXp(2)));
    expect(afterNv2.totalXp).toBe(75);
    expect(afterNv2.level).toBe(1);

    // Nv.3 with 265 XP loses 60 XP -> 205 XP (demotes to Nv.2)
    const afterNv3 = calculateLevelProgress(clampTotalXp(265, -calculateAttributePenaltyXp(3)));
    expect(afterNv3.totalXp).toBe(205);
    expect(afterNv3.level).toBe(2);

    // Nv.1 with 20 XP loses 30 XP -> clamped to floor 0 XP
    const afterNv1 = calculateLevelProgress(clampTotalXp(20, -calculateAttributePenaltyXp(1)));
    expect(afterNv1.totalXp).toBe(0);
    expect(afterNv1.level).toBe(1);
  });

  it('calculates level progress accurately at boundaries', () => {
    expect(calculateLevelProgress(-50).totalXp).toBe(0);
    expect(calculateLevelProgress(99).level).toBe(1);
    expect(calculateLevelProgress(100).level).toBe(2);
    expect(calculateLevelProgress(175).progressPercent).toBe(50);
    expect(calculateLevelProgress(1000).level).toBe(6);
  });

  it('applies discipline bonus capped at +50% and rounded', () => {
    expect(applyDisciplineBonus(20, 0)).toBe(20);
    expect(applyDisciplineBonus(20, 5)).toBe(21);
    expect(applyDisciplineBonus(40, 50)).toBe(60);
    expect(applyDisciplineBonus(40, 80)).toBe(60);
  });

  it('enforces single-source goal XP limits 5..100 and difficulty presets', () => {
    expect(GOAL_XP_MIN).toBe(5);
    expect(GOAL_XP_MAX).toBe(100);
    expect(GOAL_DIFFICULTY_PRESETS.map((p) => p.xp)).toEqual([10, 25, 50, 100]);
    expect(clampGoalXpReward(2)).toBe(5);
    expect(clampGoalXpReward(250)).toBe(100);
    expect(clampGoalXpReward(35.6)).toBe(36);
    expect(clampGoalXpReward(NaN)).toBe(5);
  });
});
