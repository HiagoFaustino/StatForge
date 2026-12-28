import { describe, expect, it } from 'vitest';
import type { Attribute } from '../entities';
import {
  generateUniqueAttributeSlug,
  MAX_PRIMARY_ATTRIBUTES,
  MIN_PRIMARY_ATTRIBUTES,
} from '../rules/attributes';
import { buildDiamondChartData } from '../rules/diamond';

function mkAttr(
  slug: string,
  name: string,
  kind: 'primary' | 'special',
  sortOrder: number,
  totalXp = 0,
): Attribute {
  return {
    id: `id-${slug}`,
    userId: 'u1',
    slug,
    name,
    kind,
    colorHex: '#22D3EE',
    icon: 'sparkles',
    totalXp,
    level: 1,
    sortOrder,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };
}

describe('custom attributes & dynamic N-axis radar', () => {
  it('generates normalized unique slugs removing accents', () => {
    expect(generateUniqueAttributeSlug('Finanças', ['forca'])).toBe('financas');
    expect(generateUniqueAttributeSlug('Finanças', ['financas'])).toBe('financas-2');
    expect(generateUniqueAttributeSlug('Foco & Mente', [])).toBe('foco-mente');
    expect(MIN_PRIMARY_ATTRIBUTES).toBe(1);
    expect(MAX_PRIMARY_ATTRIBUTES).toBe(7);
  });

  it('builds dynamic N-axis geometry (3=triangle, 4=diamond, 5=pentagon, 6=hexagon)', () => {
    const disc = mkAttr('disciplina', 'Disciplina', 'special', 99, 100);
    const p1 = mkAttr('forca', 'Força', 'primary', 1, 50);
    const p2 = mkAttr('foco', 'Foco', 'primary', 2, 120);
    const p3 = mkAttr('energia', 'Energia', 'primary', 3, 20);
    const p4 = mkAttr('carisma', 'Carisma', 'primary', 4, 80);
    const p5 = mkAttr('financas', 'Finanças', 'primary', 5, 10);

    expect(buildDiamondChartData([p1, p2, disc]).axisCount).toBe(3);
    expect(buildDiamondChartData([p1, p2, p3, disc]).axisCount).toBe(4);
    expect(buildDiamondChartData([p1, p2, p3, p4, disc]).axisCount).toBe(5);
    expect(buildDiamondChartData([p1, p2, p3, p4, p5, disc]).axisCount).toBe(6);
  });
});
