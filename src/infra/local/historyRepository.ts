import type { CreateXpEventInput, DateKey, HistoryRepository, XpEvent } from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalHistoryRepository implements HistoryRepository {
  async listXpEvents(
    userId: string,
    options?: { attributeId?: string; limit?: number },
  ): Promise<XpEvent[]> {
    const data = readLocalUserData(userId);
    let events = [...data.xpEvents];
    if (options?.attributeId) {
      events = events.filter((e) => e.attributeId === options.attributeId);
    }
    events.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return options?.limit ? events.slice(0, options.limit) : events;
  }

  async appendXpEvent(userId: string, input: CreateXpEventInput): Promise<XpEvent> {
    const data = readLocalUserData(userId);
    const event: XpEvent = {
      id: generateId(),
      userId,
      attributeId: input.attributeId,
      source: input.source,
      sourceId: input.sourceId ?? null,
      baseXp: input.baseXp,
      bonusPercent: input.bonusPercent,
      deltaXp: input.deltaXp,
      totalXpAfter: Math.max(0, input.totalXpAfter),
      levelBefore: input.levelBefore,
      levelAfter: input.levelAfter,
      eventDate: input.eventDate,
      note: input.note ?? null,
      createdAt: new Date().toISOString(),
    };
    writeLocalUserData(userId, {
      ...data,
      xpEvents: [event, ...data.xpEvents],
    });
    return event;
  }

  async purgeFutureEvents(userId: string, afterDateKey: DateKey): Promise<number> {
    const data = readLocalUserData(userId);
    const kept = data.xpEvents.filter((e) => e.eventDate <= afterDateKey);
    const removed = data.xpEvents.length - kept.length;
    if (removed > 0) {
      writeLocalUserData(userId, { ...data, xpEvents: kept });
    }
    return removed;
  }
}
