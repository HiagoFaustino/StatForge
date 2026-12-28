import type { Attribute } from '../entities/attribute';

export interface CreateAttributeInput {
  slug: string;
  name: string;
  colorHex: string;
  icon: string;
  sortOrder: number;
}

export interface UpdateAttributeInput {
  name?: string;
  colorHex?: string;
  icon?: string;
}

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
  createAttribute(userId: string, input: CreateAttributeInput): Promise<Attribute>;
  updateAttribute(
    userId: string,
    attributeId: string,
    input: UpdateAttributeInput,
  ): Promise<Attribute>;
  deleteAttribute(userId: string, attributeId: string): Promise<void>;
}
