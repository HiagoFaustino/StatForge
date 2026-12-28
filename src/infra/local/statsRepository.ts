import type { Attribute, StatsRepository } from '../../core';
import { readLocalUserData, writeLocalUserData } from './storage';

export class LocalStatsRepository implements StatsRepository {
  async listAttributes(userId: string): Promise<Attribute[]> {
    const data = readLocalUserData(userId);
    return [...data.attributes].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getAttributeById(userId: string, attributeId: string): Promise<Attribute | null> {
    const data = readLocalUserData(userId);
    return data.attributes.find((a) => a.id === attributeId) ?? null;
  }

  async getAttributeBySlug(userId: string, slug: string): Promise<Attribute | null> {
    const data = readLocalUserData(userId);
    return data.attributes.find((a) => a.slug === slug) ?? null;
  }

  async updateAttributeProgress(
    userId: string,
    attributeId: string,
    totalXp: number,
    level: number,
  ): Promise<Attribute> {
    const data = readLocalUserData(userId);
    const idx = data.attributes.findIndex((a) => a.id === attributeId);
    if (idx === -1) {
      throw new Error('Atributo não encontrado.');
    }
    const updated: Attribute = {
      ...data.attributes[idx],
      totalXp: Math.max(0, Math.floor(totalXp)),
      level: Math.max(1, Math.floor(level)),
      updatedAt: new Date().toISOString(),
    };
    const nextAttributes = [...data.attributes];
    nextAttributes[idx] = updated;
    writeLocalUserData(userId, { ...data, attributes: nextAttributes });
    return updated;
  }
}
