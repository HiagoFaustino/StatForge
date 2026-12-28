import type { XpEvent, XpEventSource } from '../entities/history';
import type { DateKey } from '../entities/user';

export interface CreateXpEventInput {
  attributeId: string;
  source: XpEventSource;
  sourceId?: string | null;
  baseXp: number;
  bonusPercent: number;
  deltaXp: number;
  totalXpAfter: number;
  levelBefore: number;
  levelAfter: number;
  eventDate: DateKey;
  note?: string | null;
}

export interface HistoryRepository {
  listXpEvents(
    userId: string,
    options?: { attributeId?: string; limit?: number },
  ): Promise<XpEvent[]>;
  appendXpEvent(userId: string, input: CreateXpEventInput): Promise<XpEvent>;
  purgeFutureEvents(userId: string, afterDateKey: DateKey): Promise<number>;
}
