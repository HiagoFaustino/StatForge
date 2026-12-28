import type { RunLog } from '../entities/run';
import type { DateKey } from '../entities/user';
import { addDays } from './date';

// Módulo 100% independente — ZERO acoplamento com XP, Metas ou Disciplina.

export interface RunEvolutionRow {
  log: RunLog;
  deltaDistanceKm: number | null;
  deltaPaceSec: number | null; // negativo = mais rápido (melhor!)
}

export interface RunStatsSummary {
  totalRuns: number;
  weeklyDistanceKm: number;
  monthlyDistanceKm: number;
  bestDistanceKm: number;
  bestPaceSecPerKm: number | null;
  targetHitRatePercent: number;
  rows: RunEvolutionRow[];
}

export function calculatePaceSecPerKm(distanceKm: number, durationMinutes: number): number {
  if (distanceKm <= 0 || durationMinutes <= 0) {
    throw new Error('Distância e duração devem ser maiores que zero.');
  }
  return Math.round((durationMinutes * 60) / distanceKm);
}

export function formatPace(paceSecPerKm: number | null): string {
  if (paceSecPerKm === null || !Number.isFinite(paceSecPerKm) || paceSecPerKm <= 0) {
    return '--:-- /km';
  }
  const rounded = Math.round(paceSecPerKm);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function buildRunStatsSummary(
  logs: readonly RunLog[],
  effectiveToday: DateKey,
): RunStatsSummary {
  const sorted = [...logs].sort((a, b) => {
    if (b.runDate !== a.runDate) return b.runDate.localeCompare(a.runDate);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const weekStart = addDays(effectiveToday, -6);
  const monthStart = addDays(effectiveToday, -29);

  let weeklyDistanceKm = 0;
  let monthlyDistanceKm = 0;
  let bestDistanceKm = 0;
  let bestPaceSecPerKm: number | null = null;
  let targetHits = 0;

  for (const log of sorted) {
    if (log.runDate >= weekStart && log.runDate <= effectiveToday) {
      weeklyDistanceKm += log.distanceKm;
    }
    if (log.runDate >= monthStart && log.runDate <= effectiveToday) {
      monthlyDistanceKm += log.distanceKm;
    }
    if (log.distanceKm > bestDistanceKm) {
      bestDistanceKm = log.distanceKm;
    }
    if (bestPaceSecPerKm === null || log.paceSecPerKm < bestPaceSecPerKm) {
      bestPaceSecPerKm = log.paceSecPerKm;
    }
    if (log.metMinTarget) {
      targetHits += 1;
    }
  }

  const rows: RunEvolutionRow[] = sorted.map((log, idx) => {
    const prev = sorted[idx + 1] ?? null;
    return {
      log,
      deltaDistanceKm:
        prev !== null ? Math.round((log.distanceKm - prev.distanceKm) * 100) / 100 : null,
      deltaPaceSec: prev !== null ? log.paceSecPerKm - prev.paceSecPerKm : null,
    };
  });

  return {
    totalRuns: sorted.length,
    weeklyDistanceKm: Math.round(weeklyDistanceKm * 100) / 100,
    monthlyDistanceKm: Math.round(monthlyDistanceKm * 100) / 100,
    bestDistanceKm: Math.round(bestDistanceKm * 100) / 100,
    bestPaceSecPerKm,
    targetHitRatePercent:
      sorted.length > 0 ? Math.round((targetHits / sorted.length) * 100) : 0,
    rows,
  };
}

export function buildEnergyRecentStat(
  logs: readonly RunLog[],
  effectiveToday: DateKey,
): string | null {
  if (logs.length === 0) return null;
  const summary = buildRunStatsSummary(logs, effectiveToday);
  const kmText = summary.weeklyDistanceKm.toFixed(1).replace('.', ',');
  const latest = summary.rows[0]?.log;
  const paceText = latest ? formatPace(latest.paceSecPerKm).replace(' /km', '/km') : '';
  return paceText ? `${kmText} km/sem · ${paceText}` : `${kmText} km/sem`;
}
