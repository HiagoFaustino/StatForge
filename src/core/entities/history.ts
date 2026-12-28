import type { DateKey } from './user';

export type XpEventSource =
  | 'goal_completion'
  | 'goal_undo'
  | 'discipline_daily_success'
  | 'discipline_daily_penalty'
  | 'attribute_daily_penalty'
  | 'weekly_balance_bonus';

export interface XpEvent {
  id: string;
  userId: string;
  attributeId: string;
  source: XpEventSource;
  sourceId: string | null;
  baseXp: number;
  bonusPercent: number;
  deltaXp: number;
  totalXpAfter: number;
  levelBefore: number;
  levelAfter: number;
  eventDate: DateKey;
  note: string | null;
  createdAt: string;
}
