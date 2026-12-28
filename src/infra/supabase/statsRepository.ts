import type { SupabaseClient } from '@supabase/supabase-js';
import type { Attribute, StatsRepository } from '../../core';
import { mapAttribute, type AttributeRow } from './mappers';

export class SupabaseStatsRepository implements StatsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listAttributes(userId: string): Promise<Attribute[]> {
    const { data, error } = await this.client
      .from('attributes')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as AttributeRow[]).map(mapAttribute);
  }

  async getAttributeById(userId: string, attributeId: string): Promise<Attribute | null> {
    const { data, error } = await this.client
      .from('attributes')
      .select('*')
      .eq('user_id', userId)
      .eq('id', attributeId)
      .maybeSingle<AttributeRow>();
    if (error) throw new Error(error.message);
    return data ? mapAttribute(data) : null;
  }

  async getAttributeBySlug(userId: string, slug: string): Promise<Attribute | null> {
    const { data, error } = await this.client
      .from('attributes')
      .select('*')
      .eq('user_id', userId)
      .eq('slug', slug)
      .maybeSingle<AttributeRow>();
    if (error) throw new Error(error.message);
    return data ? mapAttribute(data) : null;
  }

  async updateAttributeProgress(
    userId: string,
    attributeId: string,
    totalXp: number,
    level: number,
  ): Promise<Attribute> {
    const { data, error } = await this.client
      .from('attributes')
      .update({
        total_xp: Math.max(0, Math.floor(totalXp)),
        level: Math.max(1, Math.floor(level)),
      })
      .eq('user_id', userId)
      .eq('id', attributeId)
      .select('*')
      .single<AttributeRow>();
    if (error) throw new Error(error.message);
    return mapAttribute(data);
  }
}
