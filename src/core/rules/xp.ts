export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelMinXp: number;
  nextLevelMinXp: number;
  xpInCurrentLevel: number;
  xpRequiredForNextLevel: number;
  progressPercent: number;
}

export const DISCIPLINE_BONUS_MAX_PERCENT = 50;
export const ATTRIBUTE_PENALTY_RATIO = 0.3;
export const ATTRIBUTE_PENALTY_MIN_XP = 30;
export const GOAL_XP_MIN = 5;
export const GOAL_XP_MAX = 100;

export interface GoalDifficultyPreset {
  id: 'leve' | 'media' | 'dificil' | 'epica';
  label: string;
  xp: number;
  hint: string;
}

export const GOAL_DIFFICULTY_PRESETS: readonly GoalDifficultyPreset[] = [
  { id: 'leve', label: 'Leve', xp: 10, hint: 'Hábito rápido' },
  { id: 'media', label: 'Média', xp: 25, hint: 'Rotina padrão' },
  { id: 'dificil', label: 'Difícil', xp: 50, hint: 'Esforço intenso' },
  { id: 'epica', label: 'Épica', xp: 100, hint: 'Marco pesado' },
] as const;

export function clampGoalXpReward(xp: number): number {
  const safe = Math.round(Number.isFinite(xp) ? xp : GOAL_XP_MIN);
  return Math.min(GOAL_XP_MAX, Math.max(GOAL_XP_MIN, safe));
}

export function xpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 50;
}

export function minTotalXpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 25 * (safeLevel - 1) * (safeLevel + 2);
}

export function calculateAttributePenaltyXp(level: number): number {
  const xpReq = xpRequiredForNextLevel(level);
  const raw = xpReq * ATTRIBUTE_PENALTY_RATIO;
  return Math.max(ATTRIBUTE_PENALTY_MIN_XP, Math.round(raw / 5) * 5);
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (safeXp >= minTotalXpForLevel(level + 1)) {
    level += 1;
  }
  const currentLevelMinXp = minTotalXpForLevel(level);
  const nextLevelMinXp = minTotalXpForLevel(level + 1);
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

export function applyDisciplineBonus(baseXp: number, bonusPercent: number): number {
  const safeBase = Math.max(0, Math.floor(baseXp));
  const safeBonus = Math.min(DISCIPLINE_BONUS_MAX_PERCENT, Math.max(0, Math.floor(bonusPercent)));
  return Math.round(safeBase * (1 + safeBonus / 100));
}

export function clampTotalXp(currentXp: number, deltaXp: number): number {
  return Math.max(0, Math.floor(currentXp) + Math.trunc(deltaXp));
}
