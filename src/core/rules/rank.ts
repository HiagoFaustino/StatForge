import type { Attribute } from '../entities/attribute';
import type { GoalCompletion } from '../entities/goal';
import type { DateKey, IsoWeekKey } from '../entities/user';
import { getIsoWeekKey } from './date';

export const WEEKLY_BALANCE_BONUS_XP = 50;

export type TacticalRankCode = 'recruta' | 'operador' | 'veterano' | 'elite' | 'forjado';

export interface TacticalRankInfo {
  code: TacticalRankCode;
  label: string;
  totalLevel: number;
  minLevel: number;
  nextRankLabel: string | null;
  nextRankMinLevel: number | null;
  levelsUntilNext: number;
  progressPercent: number;
}

const RANK_TIERS: readonly { code: TacticalRankCode; label: string; minLevel: number }[] = [
  { code: 'recruta', label: 'Recruta', minLevel: 4 },
  { code: 'operador', label: 'Operador', minLevel: 8 },
  { code: 'veterano', label: 'Veterano', minLevel: 14 },
  { code: 'elite', label: 'Elite', minLevel: 22 },
  { code: 'forjado', label: 'Forjado', minLevel: 32 },
];

export function calculateTacticalRank(attributes: readonly Pick<Attribute, 'level'>[]): TacticalRankInfo {
  const totalLevel = Math.max(
    4,
    attributes.reduce((sum, a) => sum + Math.max(1, Math.floor(a.level)), 0),
  );

  let currentIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (totalLevel >= RANK_TIERS[i].minLevel) {
      currentIdx = i;
    }
  }

  const current = RANK_TIERS[currentIdx];
  const next = RANK_TIERS[currentIdx + 1] ?? null;

  if (!next) {
    return {
      code: current.code,
      label: current.label,
      totalLevel,
      minLevel: current.minLevel,
      nextRankLabel: null,
      nextRankMinLevel: null,
      levelsUntilNext: 0,
      progressPercent: 100,
    };
  }

  const span = next.minLevel - current.minLevel;
  const done = totalLevel - current.minLevel;
  return {
    code: current.code,
    label: current.label,
    totalLevel,
    minLevel: current.minLevel,
    nextRankLabel: next.label,
    nextRankMinLevel: next.minLevel,
    levelsUntilNext: Math.max(0, next.minLevel - totalLevel),
    progressPercent: Math.min(100, Math.max(0, Math.floor((done / span) * 100))),
  };
}

export interface WeeklyBalanceStatus {
  weekKey: IsoWeekKey;
  activePrimaryCount: number;
  totalPrimaryCount: number;
  activeSlugs: string[];
  alreadyAwarded: boolean;
  eligibleToAward: boolean;
}

export function evaluateWeeklyBalance(params: {
  dateKey: DateKey;
  primaryAttributes: readonly Attribute[];
  completions: readonly GoalCompletion[];
  lastWeeklyBalanceAwardWeek: IsoWeekKey | null;
}): WeeklyBalanceStatus {
  const weekKey = getIsoWeekKey(params.dateKey);
  const attrById = new Map(params.primaryAttributes.map((a) => [a.id, a]));
  const activeSlugSet = new Set<string>();

  for (const comp of params.completions) {
    if (getIsoWeekKey(comp.completedDate) !== weekKey) continue;
    const attr = attrById.get(comp.attributeId);
    if (attr && attr.kind === 'primary') {
      activeSlugSet.add(attr.slug);
    }
  }

  const requiredCount = Math.min(3, params.primaryAttributes.length);
  const activeSlugs = Array.from(activeSlugSet);
  const alreadyAwarded = params.lastWeeklyBalanceAwardWeek === weekKey;
  const eligibleToAward =
    !alreadyAwarded && requiredCount > 0 && activeSlugs.length >= requiredCount;

  return {
    weekKey,
    activePrimaryCount: activeSlugs.length,
    totalPrimaryCount: requiredCount,
    activeSlugs,
    alreadyAwarded,
    eligibleToAward,
  };
}
