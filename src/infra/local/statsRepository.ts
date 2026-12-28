import type {
  Attribute,
  CreateAttributeInput,
  StatsRepository,
  UpdateAttributeInput,
} from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalStatsRepository implements StatsRepository {
  async listAttributes(userId: string): Promise<Attribute[]> {
    const data = readLocalUserData(userId);
    return [...data.attributes]
      .filter((a) => a.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getAttributeById(userId: string, attributeId: string): Promise<Attribute | null> {
    const data = readLocalUserData(userId);
    return data.attributes.find((a) => a.id === attributeId && a.isActive) ?? null;
  }

  async getAttributeBySlug(userId: string, slug: string): Promise<Attribute | null> {
    const data = readLocalUserData(userId);
    return data.attributes.find((a) => a.slug === slug && a.isActive) ?? null;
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

  async createAttribute(userId: string, input: CreateAttributeInput): Promise<Attribute> {
    const data = readLocalUserData(userId);
    const nowIso = new Date().toISOString();
    const created: Attribute = {
      id: generateId(),
      userId,
      slug: input.slug,
      name: input.name,
      kind: 'primary',
      colorHex: input.colorHex,
      icon: input.icon,
      totalXp: 0,
      level: 1,
      sortOrder: input.sortOrder,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    writeLocalUserData(userId, {
      ...data,
      attributes: [...data.attributes, created],
    });
    return created;
  }

  async updateAttribute(
    userId: string,
    attributeId: string,
    input: UpdateAttributeInput,
  ): Promise<Attribute> {
    const data = readLocalUserData(userId);
    const idx = data.attributes.findIndex((a) => a.id === attributeId);
    if (idx === -1) {
      throw new Error('Atributo não encontrado.');
    }
    const existing = data.attributes[idx];
    const updated: Attribute = {
      ...existing,
      name: input.name ?? existing.name,
      colorHex: input.colorHex ?? existing.colorHex,
      icon: input.icon ?? existing.icon,
      updatedAt: new Date().toISOString(),
    };
    const nextAttributes = [...data.attributes];
    nextAttributes[idx] = updated;
    writeLocalUserData(userId, { ...data, attributes: nextAttributes });
    return updated;
  }

  async deleteAttribute(userId: string, attributeId: string): Promise<void> {
    const data = readLocalUserData(userId);
    const removedGoalIds = new Set(
      data.goals.filter((g) => g.attributeId === attributeId).map((g) => g.id),
    );
    writeLocalUserData(userId, {
      ...data,
      attributes: data.attributes.filter((a) => a.id !== attributeId),
      goals: data.goals.filter((g) => g.attributeId !== attributeId),
      completions: data.completions.filter(
        (c) => c.attributeId !== attributeId && !removedGoalIds.has(c.goalId),
      ),
      xpEvents: data.xpEvents.filter((e) => e.attributeId !== attributeId),
    });
  }
}
