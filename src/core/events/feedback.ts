export type FeedbackEventType =
  | 'goal_checked'
  | 'goal_unchecked'
  | 'discipline_day_completed'
  | 'weekly_balance_bonus'
  | 'discipline_or_attr_penalty'
  | 'pr_achieved'
  | 'discipline_shield_earned'
  | 'discipline_shield_used'
  | 'attribute_level_up'
  | 'tactical_rank_up';

export interface FeedbackEvent {
  type: FeedbackEventType;
  label?: string;
  detail?: string;
  accentHex?: string;
  xpDelta?: number;
  level?: number;
  rankLabel?: string;
}

export interface FeedbackEffectSink {
  emit(event: FeedbackEvent): void;
  unlock?(): void;
}

export const noopFeedbackSink: FeedbackEffectSink = {
  emit() {
    // no-op
  },
};

const PRIORITY_RANK: Record<FeedbackEventType, number> = {
  tactical_rank_up: 100,
  attribute_level_up: 90,
  discipline_shield_used: 85,
  discipline_shield_earned: 82,
  pr_achieved: 80,
  discipline_or_attr_penalty: 70,
  weekly_balance_bonus: 65,
  discipline_day_completed: 60,
  goal_checked: 30,
  goal_unchecked: 20,
};

export function getFeedbackEventPriority(type: FeedbackEventType): number {
  return PRIORITY_RANK[type] ?? 0;
}

export function pickHighestPriorityFeedbackEvent(
  events: readonly FeedbackEvent[],
): FeedbackEvent | null {
  if (events.length === 0) return null;
  let best = events[0];
  let bestScore = getFeedbackEventPriority(best.type);
  for (let i = 1; i < events.length; i += 1) {
    const score = getFeedbackEventPriority(events[i].type);
    if (score > bestScore) {
      best = events[i];
      bestScore = score;
    }
  }
  return best;
}
