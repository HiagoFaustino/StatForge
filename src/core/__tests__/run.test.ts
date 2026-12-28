import { describe, expect, it } from 'vitest';
import type { RunLog } from '../entities';
import {
  buildEnergyRecentStat,
  buildRunStatsSummary,
  calculatePaceSecPerKm,
  formatPace,
} from '../rules/run';

describe('run evolution rules (independent module)', () => {
  it('calculates and formats pace accurately', () => {
    expect(calculatePaceSecPerKm(5, 25)).toBe(300);
    expect(formatPace(300)).toBe('5:00 /km');
    expect(formatPace(325)).toBe('5:25 /km');
    expect(formatPace(null)).toBe('--:-- /km');
  });

  it('builds weekly/monthly summary, PRs, deltas and energy recentStat', () => {
    const logs: RunLog[] = [
      {
        id: 'r2',
        userId: 'u1',
        runDate: '2026-12-28',
        distanceKm: 6,
        durationMinutes: 30,
        paceSecPerKm: 300,
        minTargetKmSnapshot: 3,
        metMinTarget: true,
        notes: null,
        createdAt: '2026-12-28T07:00:00Z',
        updatedAt: '2026-12-28T07:00:00Z',
      },
      {
        id: 'r1',
        userId: 'u1',
        runDate: '2026-12-25',
        distanceKm: 4,
        durationMinutes: 22,
        paceSecPerKm: 330,
        minTargetKmSnapshot: 3,
        metMinTarget: true,
        notes: null,
        createdAt: '2026-12-25T07:00:00Z',
        updatedAt: '2026-12-25T07:00:00Z',
      },
    ];

    const summary = buildRunStatsSummary(logs, '2026-12-28');
    expect(summary.totalRuns).toBe(2);
    expect(summary.weeklyDistanceKm).toBe(10);
    expect(summary.monthlyDistanceKm).toBe(10);
    expect(summary.bestDistanceKm).toBe(6);
    expect(summary.bestPaceSecPerKm).toBe(300);
    expect(summary.targetHitRatePercent).toBe(100);
    expect(summary.rows[0].deltaDistanceKm).toBe(2);
    expect(summary.rows[0].deltaPaceSec).toBe(-30);

    expect(buildEnergyRecentStat(logs, '2026-12-28')).toBe('10,0 km/sem · 5:00/km');
  });
});
