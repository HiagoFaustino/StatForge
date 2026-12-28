import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Attribute,
  CreateAttributeInput,
  StatsRepository,
  UpdateAttributeInput,
} from '../../core';
import { mapAttribute, type AttributeRow } from './mappers';

export class SupabaseStatsRepository implements StatsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listAttributes(userId: string): Promise<Attribute[]> {
    const { data, error } = await this.client
      .from('attributes')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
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

  async createAttribute(userId: string, input: CreateAttributeInput): Promise<Attribute> {
    const { data, error } = await this.client
      .from('attributes')
      .insert({
        user_id: userId,
        slug: input.slug,
        name: input.name,
        kind: 'primary',
        color_hex: input.colorHex,
        icon: input.icon,
        total_xp: 0,
        level: 1,
        sort_order: input.sortOrder,
        is_active: true,
      })
      .select('*')
      .single<AttributeRow>();
    if (error) throw new Error(error.message);
    return mapAttribute(data);
  }

  async updateAttribute(
    userId: string,
    attributeId: string,
    input: UpdateAttributeInput,
  ): Promise<Attribute> {
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.colorHex !== undefined) patch.color_hex = input.colorHex;
    if (input.icon !== undefined) patch.icon = input.icon;

    const { data, error } = await this.client
      .from('attributes')
      .update(patch)
      .eq('user_id', userId)
      .eq('id', attributeId)
      .select('*')
      .single<AttributeRow>();
    if (error) throw new Error(error.message);
    return mapAttribute(data);
  }

  async deleteAttribute(userId: string, attributeId: string): Promise<void> {
    const { error } = await this.client
      .from('attributes')
      .delete()
      .eq('user_id', userId)
      .eq('id', attributeId);
    if (error) throw new Error(error.message);
  }
}
