import { addDays, type DateKey, type DayCutoffHour, type DayOfWeek } from '../../core';

export const WEEKDAY_OPTIONS: readonly {
  value: DayOfWeek;
  short: string;
  label: string;
  chip: string;
}[] = [
  { value: 0, short: 'D', label: 'Domingo', chip: 'Dom' },
  { value: 1, short: 'S', label: 'Segunda-feira', chip: 'Seg' },
  { value: 2, short: 'T', label: 'Terça-feira', chip: 'Ter' },
  { value: 3, short: 'Q', label: 'Quarta-feira', chip: 'Qua' },
  { value: 4, short: 'Q', label: 'Quinta-feira', chip: 'Qui' },
  { value: 5, short: 'S', label: 'Sexta-feira', chip: 'Sex' },
  { value: 6, short: 'S', label: 'Sábado', chip: 'Sáb' },
] as const;

const MONTH_SHORT_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const;

const WEEKDAY_LONG_PT = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
] as const;

export function getLocalTodayDateKey(now: Date = new Date()): DateKey {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLogicalTodayDateKey(
  now: Date = new Date(),
  dayCutoffHour: DayCutoffHour = 0,
): DateKey {
  const localKey = getLocalTodayDateKey(now);
  return now.getHours() < dayCutoffHour ? addDays(localKey, -1) : localKey;
}

export function getTimeUntilDayCutoff(
  now: Date = new Date(),
  dayCutoffHour: DayCutoffHour = 0,
): { hours: number; minutes: number; totalMinutes: number; isUrgent: boolean; label: string } {
  const nextCutoff = new Date(now);
  nextCutoff.setHours(dayCutoffHour, 0, 0, 0);
  if (nextCutoff.getTime() <= now.getTime()) {
    nextCutoff.setDate(nextCutoff.getDate() + 1);
  }
  const diffMs = Math.max(0, nextCutoff.getTime() - now.getTime());
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return {
    hours,
    minutes,
    totalMinutes,
    isUrgent: totalMinutes <= 120,
    label: `${hours}h${String(minutes).padStart(2, '0')}m`,
  };
}

function parseDateParts(dateKey: DateKey): {
  year: number;
  month: number;
  day: number;
  weekday: number;
} {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return { year: y, month: m, day: d, weekday: utc.getUTCDay() };
}

export function formatDateShortPtBr(dateKey: DateKey): string {
  const { day, month } = parseDateParts(dateKey);
  return `${String(day).padStart(2, '0')} ${MONTH_SHORT_PT[month - 1] ?? ''}`;
}

export function formatDateFullPtBr(dateKey: DateKey): string {
  const { day, month, weekday } = parseDateParts(dateKey);
  const wd = WEEKDAY_LONG_PT[weekday] ?? '';
  return `${wd}, ${String(day).padStart(2, '0')} ${MONTH_SHORT_PT[month - 1] ?? ''}`;
}

export function formatScheduledDaysSummary(days: readonly DayOfWeek[]): string {
  if (days.length === 7) return 'Todos os dias';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) {
    return 'Seg–Sex';
  }
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return 'Fim de semana';
  }
  return sorted
    .map((d) => WEEKDAY_OPTIONS[d]?.chip ?? '')
    .filter(Boolean)
    .join(' • ');
}

export function formatRelativeGroupLabel(
  dateKey: DateKey,
  effectiveToday: DateKey,
  yesterday: DateKey,
): string {
  if (dateKey === effectiveToday) return `Hoje (${formatDateShortPtBr(dateKey)})`;
  if (dateKey === yesterday) return `Ontem (${formatDateShortPtBr(dateKey)})`;
  return formatDateFullPtBr(dateKey);
}
