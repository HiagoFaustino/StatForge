import type { Attribute } from '../entities/attribute';

export interface StatsRepository {
  listAttributes(userId: string): Promise<Attribute[]>;
  getAttributeById(userId: string, attributeId: string): Promise<Attribute | null>;
  getAttributeBySlug(userId: string, slug: string): Promise<Attribute | null>;
  updateAttributeProgress(
    userId: string,
    attributeId: string,
    totalXp: number,
    level: number,
  ): Promise<Attribute>;
}
