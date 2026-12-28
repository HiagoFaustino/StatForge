import type { DateKey } from '../entities/user';
import type {
  ExerciseMode,
  ExercisePersonalRecord,
  PrSource,
  WorkoutEntry,
  WorkoutSessionWithEntries,
} from '../entities/workout';

// Módulo 100% independente — ZERO acoplamento com XP, Metas ou Disciplina.

export interface ExerciseEvolutionRow {
  key: string; // `${exerciseKey}:${mode}`
  exerciseKey: string;
  exerciseName: string;
  mode: ExerciseMode;
  lastDate: DateKey;
  lastSets: number;
  lastReps: number;
  lastWeightKg: number | null;
  lastValue: number; // weightKg (mode=weight) ou reps (mode=reps)
  previousValue: number | null;
  deltaValue: number | null;
  personalRecord: number;
  personalRecordReps: number | null;
  prSource: PrSource;
  manualPR: ExercisePersonalRecord | null;
  isLatestPR: boolean;
  lastVolume: number;
  occurrences: number;
}

export function normalizeExerciseKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function calculateWorkoutEntryVolume(
  entry: Pick<WorkoutEntry, 'mode' | 'sets' | 'reps' | 'weightKg'>,
): number {
  if (entry.mode === 'weight') {
    return Math.round(entry.sets * entry.reps * (entry.weightKg ?? 0) * 100) / 100;
  }
  return entry.sets * entry.reps;
}

export function getEntryMetricValue(
  entry: Pick<WorkoutEntry, 'mode' | 'reps' | 'weightKg'>,
): number {
  return entry.mode === 'weight' ? entry.weightKg ?? 0 : entry.reps;
}

export function buildExerciseEvolutionTable(
  sessions: readonly WorkoutSessionWithEntries[],
  manualPRs: readonly ExercisePersonalRecord[] = [],
): ExerciseEvolutionRow[] {
  interface RecordPoint {
    date: DateKey;
    createdAt: string;
    entry: WorkoutEntry;
    value: number;
    volume: number;
  }

  const groups = new Map<string, RecordPoint[]>();
  const manualByKey = new Map<string, ExercisePersonalRecord>();

  for (const pr of manualPRs) {
    manualByKey.set(`${pr.exerciseKey}:${pr.mode}`, pr);
  }

  for (const session of sessions) {
    for (const entry of session.entries) {
      const exKey = normalizeExerciseKey(entry.exerciseName);
      const groupKey = `${exKey}:${entry.mode}`;
      const list = groups.get(groupKey) ?? [];
      list.push({
        date: session.sessionDate,
        createdAt: entry.createdAt,
        entry,
        value: getEntryMetricValue(entry),
        volume: calculateWorkoutEntryVolume(entry),
      });
      groups.set(groupKey, list);
    }
  }

  const rows: ExerciseEvolutionRow[] = [];

  for (const [key, points] of groups.entries()) {
    points.sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });

    const latest = points[0];
    const previous = points[1] ?? null;
    const sessionMaxPoint = points.reduce((best, p) => (p.value > best.value ? p : best), points[0]);
    const sessionMax = sessionMaxPoint.value;
    const manualPR = manualByKey.get(key) ?? null;

    const useManual = manualPR !== null && manualPR.prValue >= sessionMax;
    const personalRecord = useManual ? manualPR.prValue : sessionMax;
    const prSource: PrSource = useManual ? 'manual' : 'session';
    const personalRecordReps = useManual
      ? manualPR.mode === 'weight'
        ? manualPR.prReps
        : null
      : sessionMaxPoint.entry.mode === 'weight'
        ? sessionMaxPoint.entry.reps
        : null;

    const deltaValue =
      previous !== null
        ? Math.round((latest.value - previous.value) * 100) / 100
        : null;

    rows.push({
      key,
      exerciseKey: normalizeExerciseKey(latest.entry.exerciseName),
      exerciseName: latest.entry.exerciseName,
      mode: latest.entry.mode,
      lastDate: latest.date,
      lastSets: latest.entry.sets,
      lastReps: latest.entry.reps,
      lastWeightKg: latest.entry.weightKg,
      lastValue: latest.value,
      previousValue: previous?.value ?? null,
      deltaValue,
      personalRecord,
      personalRecordReps,
      prSource,
      manualPR,
      isLatestPR: latest.value >= personalRecord,
      lastVolume: latest.volume,
      occurrences: points.length,
    });
  }

  rows.sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  return rows;
}

export function buildStrengthRecentStat(
  sessions: readonly WorkoutSessionWithEntries[],
  manualPRs: readonly ExercisePersonalRecord[] = [],
): string | null {
  const table = buildExerciseEvolutionTable(sessions, manualPRs);
  if (table.length === 0) return null;

  const top = table[0];
  if (top.mode === 'weight' && top.lastWeightKg !== null) {
    if (top.prSource === 'manual' && top.personalRecord > top.lastWeightKg) {
      return `${top.exerciseName} PR ${top.personalRecord} kg`;
    }
    const suffix = top.isLatestPR ? ' · PR' : '';
    return `${top.exerciseName} ${top.lastWeightKg} kg${suffix}`;
  }
  if (top.prSource === 'manual' && top.personalRecord > top.lastReps) {
    return `${top.exerciseName} PR ${top.personalRecord} reps`;
  }
  return `${top.exerciseName} ${top.lastSets}×${top.lastReps} reps`;
}

export function countSessionsInLastDays(
  sessions: readonly WorkoutSessionWithEntries[],
  referenceDate: DateKey,
  days: number,
): number {
  const [y, m, d] = referenceDate.split('-').map(Number);
  const cutoffDate = new Date(Date.UTC(y, m - 1, d - (days - 1)));
  const cutoffKey = `${cutoffDate.getUTCFullYear()}-${String(cutoffDate.getUTCMonth() + 1).padStart(2, '0')}-${String(cutoffDate.getUTCDate()).padStart(2, '0')}`;
  return sessions.filter((s) => s.sessionDate >= cutoffKey && s.sessionDate <= referenceDate).length;
}
