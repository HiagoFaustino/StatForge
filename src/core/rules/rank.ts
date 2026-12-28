import type { Attribute } from '../entities/attribute';
import type { GoalCompletion } from '../entities/goal';
import type { DateKey, IsoWeekKey } from '../entities/user';
import { getIsoWeekKey } from './date';

export const WEEKLY_BALANCE_BONUS_XP = 50;

export type TacticalRankCode = 'recruta' | 'operador' | 'veterano' | 'elite' | 'forjado';

export interface CharacterLevelProgress {
  level: number;
  totalXp: number;
  currentLevelMinXp: number;
  nextLevelMinXp: number;
  xpInCurrentLevel: number;
  xpRequiredForNextLevel: number;
  progressPercent: number;
}

export interface TacticalRankInfo {
  code: TacticalRankCode;
  label: string;
  characterLevel: number;
  totalLevel: number; // alias of characterLevel for UI compatibility
  totalXp: number;
  minLevel: number;
  nextRankLabel: string | null;
  nextRankMinLevel: number | null;
  levelsUntilNext: number;
  progressPercent: number;
  xpProgress: CharacterLevelProgress;
}

export function characterXpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 250 + (safeLevel - 1) * 100;
}

export function characterMinTotalXpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 * (safeLevel - 1) * (safeLevel + 3);
}

export function calculateCharacterProgress(
  totalXpOrAttributes: number | readonly Pick<Attribute, 'totalXp'>[],
): CharacterLevelProgress {
  const rawXp =
    typeof totalXpOrAttributes === 'number'
      ? totalXpOrAttributes
      : totalXpOrAttributes.reduce((sum, a) => sum + Math.max(0, Math.floor(a.totalXp)), 0);
  const safeXp = Math.max(0, Math.floor(rawXp));

  let level = 1;
  while (safeXp >= characterMinTotalXpForLevel(level + 1)) {
    level += 1;
  }
  const currentLevelMinXp = characterMinTotalXpForLevel(level);
  const nextLevelMinXp = characterMinTotalXpForLevel(level + 1);
  const xpRequired = nextLevelMinXp - currentLevelMinXp;
  const xpInCurrentLevel = safeXp - currentLevelMinXp;
  const progressPercent = Math.min(100, Math.floor((xpInCurrentLevel / xpRequired) * 100));

  return {
    level,
    totalXp: safeXp,
    currentLevelMinXp,
    nextLevelMinXp,
    xpInCurrentLevel,
    xpRequiredForNextLevel: xpRequired,
    progressPercent,
  };
}

const RANK_TIERS: readonly { code: TacticalRankCode; label: string; minLevel: number }[] = [
  { code: 'recruta', label: 'Recruta', minLevel: 1 },
  { code: 'operador', label: 'Operador', minLevel: 4 },
  { code: 'veterano', label: 'Veterano', minLevel: 8 },
  { code: 'elite', label: 'Elite', minLevel: 14 },
  { code: 'forjado', label: 'Forjado', minLevel: 20 },
];

export function calculateTacticalRank(
  attributes: readonly Pick<Attribute, 'totalXp' | 'level'>[],
): TacticalRankInfo {
  const xpProgress = calculateCharacterProgress(attributes);
  const characterLevel = xpProgress.level;

  let currentIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (characterLevel >= RANK_TIERS[i].minLevel) {
      currentIdx = i;
    }
  }

  const current = RANK_TIERS[currentIdx];
  const next = RANK_TIERS[currentIdx + 1] ?? null;

  if (!next) {
    return {
      code: current.code,
      label: current.label,
      characterLevel,
      totalLevel: characterLevel,
      totalXp: xpProgress.totalXp,
      minLevel: current.minLevel,
      nextRankLabel: null,
      nextRankMinLevel: null,
      levelsUntilNext: 0,
      progressPercent: 100,
      xpProgress,
    };
  }

  const span = next.minLevel - current.minLevel;
  const done = characterLevel - current.minLevel;
  return {
    code: current.code,
    label: current.label,
    characterLevel,
    totalLevel: characterLevel,
    totalXp: xpProgress.totalXp,
    minLevel: current.minLevel,
    nextRankLabel: next.label,
    nextRankMinLevel: next.minLevel,
    levelsUntilNext: Math.max(0, next.minLevel - characterLevel),
    progressPercent: Math.min(100, Math.max(0, Math.floor((done / span) * 100))),
    xpProgress,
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
  const weekComps = params.completions.filter((c) => getIsoWeekKey(c.completedDate) === weekKey);
  const activeSlugSet = new Set<string>();

  for (const comp of weekComps) {
    const attr = attrById.get(comp.attributeId);
    if (attr && attr.kind === 'primary') {
      activeSlugSet.add(attr.slug);
    }
  }

  const primaryCount = params.primaryAttributes.length;
  const alreadyAwarded = params.lastWeeklyBalanceAwardWeek === weekKey;

  // Dynamic rule: >=1 check-in in each primary if >=2 primaries; >=3 check-ins if only 1 primary
  if (primaryCount === 1) {
    const primaryId = params.primaryAttributes[0].id;
    const count = weekComps.filter((c) => c.attributeId === primaryId).length;
    return {
      weekKey,
      activePrimaryCount: Math.min(3, count),
      totalPrimaryCount: 3,
      activeSlugs: Array.from(activeSlugSet),
      alreadyAwarded,
      eligibleToAward: !alreadyAwarded && count >= 3,
    };
  }

  const activeSlugs = Array.from(activeSlugSet);
  const eligibleToAward =
    !alreadyAwarded && primaryCount > 0 && activeSlugs.length >= primaryCount;

  return {
    weekKey,
    activePrimaryCount: activeSlugs.length,
    totalPrimaryCount: primaryCount,
    activeSlugs,
    alreadyAwarded,
    eligibleToAward,
  };
}
