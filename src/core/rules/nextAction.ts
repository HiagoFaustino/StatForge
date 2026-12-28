import type { Attribute } from '../entities/attribute';
import type { Goal } from '../entities/goal';
import {
  calculateAttributePenaltyXp,
  calculateLevelProgress,
  clampTotalXp,
} from './xp';

export type AttributeRiskStatus = 'neutral' | 'protected' | 'at_risk';

export interface AttributeRiskState {
  attributeId: string;
  status: AttributeRiskStatus;
  scheduledCount: number;
  completedCount: number;
  potentialPenaltyXp: number;
  willDemoteIfFailed: boolean;
  levelIfFailed: number;
}

export interface NextActionRecommendation {
  goal: Goal;
  attribute: Attribute;
  reasonKind: 'close_streak' | 'save_demotion' | 'protect_attribute' | 'progress';
  reasonLabel: string;
  potentialPenaltyXp: number;
}

export function getAttributeRiskState(params: {
  attribute: Attribute;
  todayGoals: readonly Goal[];
  completedGoalIds: ReadonlySet<string>;
}): AttributeRiskState {
  const { attribute, todayGoals, completedGoalIds } = params;
  const attrGoals = todayGoals.filter((g) => g.attributeId === attribute.id);
  const scheduledCount = attrGoals.length;
  const completedCount = attrGoals.filter((g) => completedGoalIds.has(g.id)).length;
  const progress = calculateLevelProgress(attribute.totalXp);
  const potentialPenaltyXp = calculateAttributePenaltyXp(progress.level);
  const xpIfFailed = clampTotalXp(attribute.totalXp, -potentialPenaltyXp);
  const levelIfFailed = calculateLevelProgress(xpIfFailed).level;

  if (scheduledCount === 0) {
    return {
      attributeId: attribute.id,
      status: 'neutral',
      scheduledCount: 0,
      completedCount: 0,
      potentialPenaltyXp: 0,
      willDemoteIfFailed: false,
      levelIfFailed: progress.level,
    };
  }

  if (completedCount >= 1) {
    return {
      attributeId: attribute.id,
      status: 'protected',
      scheduledCount,
      completedCount,
      potentialPenaltyXp: 0,
      willDemoteIfFailed: false,
      levelIfFailed: progress.level,
    };
  }

  return {
    attributeId: attribute.id,
    status: 'at_risk',
    scheduledCount,
    completedCount: 0,
    potentialPenaltyXp,
    willDemoteIfFailed: levelIfFailed < progress.level,
    levelIfFailed,
  };
}

export function pickNextActionGoal(params: {
  primaryAttributes: readonly Attribute[];
  todayGoals: readonly Goal[];
  completedGoalIds: ReadonlySet<string>;
}): NextActionRecommendation | null {
  const { primaryAttributes, todayGoals, completedGoalIds } = params;
  const pendingGoals = todayGoals.filter((g) => !completedGoalIds.has(g.id));
  if (pendingGoals.length === 0) return null;

  const attrMap = new Map(primaryAttributes.map((a) => [a.id, a]));
  const riskMap = new Map<string, AttributeRiskState>();
  for (const attr of primaryAttributes) {
    riskMap.set(
      attr.id,
      getAttributeRiskState({ attribute: attr, todayGoals, completedGoalIds }),
    );
  }

  // Priority 1: last pending goal closes today's streak
  if (pendingGoals.length === 1) {
    const goal = pendingGoals[0];
    const attr = attrMap.get(goal.attributeId);
    if (attr) {
      const risk = riskMap.get(attr.id);
      return {
        goal,
        attribute: attr,
        reasonKind: 'close_streak',
        reasonLabel: 'Fecha streak de hoje (+30 XP Disc.)',
        potentialPenaltyXp: risk?.potentialPenaltyXp ?? 0,
      };
    }
  }

  // Priority 2: at-risk attributes (demotion risk first, then highest penalty, then xpReward)
  const candidates = pendingGoals
    .map((goal) => {
      const attr = attrMap.get(goal.attributeId);
      const risk = attr ? riskMap.get(attr.id) : undefined;
      return { goal, attr, risk };
    })
    .filter((c): c is { goal: Goal; attr: Attribute; risk: AttributeRiskState } => Boolean(c.attr && c.risk));

  candidates.sort((a, b) => {
    const aDemote = a.risk.status === 'at_risk' && a.risk.willDemoteIfFailed ? 1 : 0;
    const bDemote = b.risk.status === 'at_risk' && b.risk.willDemoteIfFailed ? 1 : 0;
    if (aDemote !== bDemote) return bDemote - aDemote;

    const aRisk = a.risk.status === 'at_risk' ? 1 : 0;
    const bRisk = b.risk.status === 'at_risk' ? 1 : 0;
    if (aRisk !== bRisk) return bRisk - aRisk;

    if (a.risk.potentialPenaltyXp !== b.risk.potentialPenaltyXp) {
      return b.risk.potentialPenaltyXp - a.risk.potentialPenaltyXp;
    }

    return b.goal.xpReward - a.goal.xpReward;
  });

  const best = candidates[0];
  if (!best) return null;

  if (best.risk.status === 'at_risk' && best.risk.willDemoteIfFailed) {
    return {
      goal: best.goal,
      attribute: best.attr,
      reasonKind: 'save_demotion',
      reasonLabel: `Evita cair p/ NV ${String(best.risk.levelIfFailed).padStart(2, '0')} (-${best.risk.potentialPenaltyXp} XP)`,
      potentialPenaltyXp: best.risk.potentialPenaltyXp,
    };
  }

  if (best.risk.status === 'at_risk') {
    return {
      goal: best.goal,
      attribute: best.attr,
      reasonKind: 'protect_attribute',
      reasonLabel: `Protege ${best.attr.name} · evita -${best.risk.potentialPenaltyXp} XP`,
      potentialPenaltyXp: best.risk.potentialPenaltyXp,
    };
  }

  return {
    goal: best.goal,
    attribute: best.attr,
    reasonKind: 'progress',
    reasonLabel: `Avança streak de Disciplina`,
    potentialPenaltyXp: 0,
  };
}
