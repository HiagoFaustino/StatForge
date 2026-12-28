import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateXpEventInput, DateKey, HistoryRepository, XpEvent } from '../../core';
import { mapXpEvent, type XpEventRow } from './mappers';

export class SupabaseHistoryRepository implements HistoryRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listXpEvents(
    userId: string,
    options?: { attributeId?: string; limit?: number },
  ): Promise<XpEvent[]> {
    let query = this.client
      .from('xp_events')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (options?.attributeId) query = query.eq('attribute_id', options.attributeId);
    if (options?.limit) query = query.limit(options.limit);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as XpEventRow[]).map(mapXpEvent);
  }

  async appendXpEvent(userId: string, input: CreateXpEventInput): Promise<XpEvent> {
    const { data, error } = await this.client
      .from('xp_events')
      .insert({
        user_id: userId,
        attribute_id: input.attributeId,
        source: input.source,
        source_id: input.sourceId ?? null,
        base_xp: input.baseXp,
        bonus_percent: input.bonusPercent,
        delta_xp: input.deltaXp,
        total_xp_after: Math.max(0, input.totalXpAfter),
        level_before: input.levelBefore,
        level_after: input.levelAfter,
        event_date: input.eventDate,
        note: input.note ?? null,
      })
      .select('*')
      .single<XpEventRow>();
    if (error) throw new Error(error.message);
    return mapXpEvent(data);
  }

  async purgeFutureEvents(userId: string, afterDateKey: DateKey): Promise<number> {
    const { data, error } = await this.client
      .from('xp_events')
      .delete()
      .eq('user_id', userId)
      .gt('event_date', afterDateKey)
      .select('id');
    if (error) throw new Error(error.message);
    return data?.length ?? 0;
  }
}
