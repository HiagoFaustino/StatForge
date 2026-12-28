import type { DateKey, DayOfWeek, IsoWeekKey, UserProfile } from '../entities/user';
import type { DisciplineState } from '../entities/discipline';

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateKey(dateKey: DateKey): { year: number; month: number; day: number } {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) {
    throw new Error(`Data inválida (esperado YYYY-MM-DD): ${dateKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Data de calendário inexistente: ${dateKey}`);
  }
  return { year, month, day };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatUtcDateKey(date: Date): DateKey {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function isValidDateKey(value: string): boolean {
  try {
    parseDateKey(value);
    return true;
  } catch {
    return false;
  }
}

export function getDayOfWeekFromDateKey(dateKey: DateKey): DayOfWeek {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as DayOfWeek;
}

export function addDays(dateKey: DateKey, days: number): DateKey {
  const { year, month, day } = parseDateKey(dateKey);
  const target = new Date(Date.UTC(year, month - 1, day + Math.trunc(days)));
  return formatUtcDateKey(target);
}

export function compareDateKeys(a: DateKey, b: DateKey): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function listDateKeysBetween(
  startInclusive: DateKey,
  endInclusive: DateKey,
  maxDays = 90,
): DateKey[] {
  if (compareDateKeys(startInclusive, endInclusive) > 0) {
    return [];
  }
  const safeMax = Math.max(1, Math.floor(maxDays));
  const result: DateKey[] = [];
  let cursor = startInclusive;
  while (compareDateKeys(cursor, endInclusive) <= 0 && result.length < safeMax) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

export function getEffectiveDate(
  state: Pick<DisciplineState, 'simulatedDate'>,
  realTodayKey: DateKey,
): DateKey {
  return state.simulatedDate ?? realTodayKey;
}

export function isTimeSimulatorAllowed(
  profile: Pick<UserProfile, 'isDemo'>,
  envFlagEnabled: boolean,
): boolean {
  return profile.isDemo || envFlagEnabled;
}

export function resolveEffectiveDate(
  state: Pick<DisciplineState, 'simulatedDate'>,
  logicalRealToday: DateKey,
  simulatorAllowed: boolean,
): DateKey {
  if (!simulatorAllowed) return logicalRealToday;
  return state.simulatedDate ?? logicalRealToday;
}

export function getIsoWeekKey(dateKey: DateKey): IsoWeekKey {
  const { year, month, day } = parseDateKey(dateKey);
  const target = new Date(Date.UTC(year, month - 1, day));
  const dayNum = target.getUTCDay() || 7; // Mon=1 .. Sun=7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${pad2(weekNo)}`;
}

export function getWeekBounds(dateKey: DateKey): { start: DateKey; end: DateKey } {
  const weekday = getDayOfWeekFromDateKey(dateKey);
  const isoOffset = weekday === 0 ? -6 : 1 - weekday;
  const start = addDays(dateKey, isoOffset);
  const end = addDays(start, 6);
  return { start, end };
}

export function normalizeScheduledDays(days: readonly DayOfWeek[]): DayOfWeek[] {
  const unique = new Set<DayOfWeek>();
  for (const d of days) {
    if (d >= 0 && d <= 6 && Number.isInteger(d)) {
      unique.add(d);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}
