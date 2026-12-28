import { describe, expect, it } from 'vitest';
import {
  addDays,
  compareDateKeys,
  getDayOfWeekFromDateKey,
  getEffectiveDate,
  getIsoWeekKey,
  getWeekBounds,
  isTimeSimulatorAllowed,
  isValidDateKey,
  listDateKeysBetween,
  normalizeScheduledDays,
  resolveEffectiveDate,
} from '../rules/date';

describe('date rules', () => {
  it('validates DateKey format and calendar existence', () => {
    expect(isValidDateKey('2026-12-28')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2025-02-29')).toBe(false);
    expect(isValidDateKey('28/12/2026')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
  });

  it('computes weekday reliably in UTC calendar arithmetic', () => {
    expect(getDayOfWeekFromDateKey('2026-12-27')).toBe(0);
    expect(getDayOfWeekFromDateKey('2026-12-28')).toBe(1);
    expect(getDayOfWeekFromDateKey('2027-01-02')).toBe(6);
  });

  it('adds and subtracts days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
  });

  it('lists date keys inclusively and respects maxDays', () => {
    expect(listDateKeysBetween('2026-12-25', '2026-12-28')).toEqual([
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
    ]);
    expect(listDateKeysBetween('2026-12-29', '2026-12-28')).toEqual([]);
    expect(listDateKeysBetween('2026-01-01', '2026-05-01', 5)).toHaveLength(5);
  });

  it('compares DateKeys and resolves simulator guard cleanly', () => {
    expect(compareDateKeys('2026-12-27', '2026-12-28')).toBe(-1);
    expect(getEffectiveDate({ simulatedDate: '2026-12-30' }, '2026-12-28')).toBe('2026-12-30');
    expect(isTimeSimulatorAllowed({ isDemo: false }, false)).toBe(false);
    expect(isTimeSimulatorAllowed({ isDemo: true }, false)).toBe(true);
    expect(isTimeSimulatorAllowed({ isDemo: false }, true)).toBe(true);

    // Real account ignores any residual simulatedDate
    expect(resolveEffectiveDate({ simulatedDate: '2027-01-07' }, '2026-12-28', false)).toBe(
      '2026-12-28',
    );
    expect(resolveEffectiveDate({ simulatedDate: '2026-12-30' }, '2026-12-28', true)).toBe(
      '2026-12-30',
    );
  });

  it('computes ISO week keys and Monday..Sunday bounds', () => {
    expect(getIsoWeekKey('2026-12-28')).toBe('2026-W53');
    expect(getWeekBounds('2026-12-30')).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
    });
    expect(normalizeScheduledDays([5, 1, 3, 1, 0, 5])).toEqual([0, 1, 3, 5]);
  });
});
