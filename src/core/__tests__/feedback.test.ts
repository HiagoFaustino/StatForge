import { describe, expect, it } from 'vitest';
import type { Attribute } from '../entities';
import {
  getFeedbackEventPriority,
  pickHighestPriorityFeedbackEvent,
  type FeedbackEvent,
} from '../events/feedback';
import { buildDiamondChartData } from '../rules/diamond';

function makeAttr(slug: string, name: string, totalXp: number, level: number): Attribute {
  return {
    id: `id-${slug}`,
    userId: 'u1',
    slug,
    name,
    kind: slug === 'disciplina' ? 'special' : 'primary',
    colorHex:
      slug === 'forca'
        ? '#FF4D5A'
        : slug === 'inteligencia'
          ? '#22D3EE'
          : slug === 'energia'
            ? '#22C55E'
            : '#FACC15',
    icon: 'zap',
    totalXp,
    level,
    sortOrder: 1,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };
}

describe('feedback events & diamond chart normalization', () => {
  it('coalesces simultaneous feedback events by priority', () => {
    const events: FeedbackEvent[] = [
      { type: 'goal_checked', xpDelta: 25 },
      { type: 'attribute_level_up', label: 'Força', level: 2 },
      { type: 'tactical_rank_up', rankLabel: 'Operador' },
    ];
    expect(pickHighestPriorityFeedbackEvent(events)?.type).toBe('tactical_rank_up');
    expect(getFeedbackEventPriority('pr_achieved')).toBeGreaterThan(
      getFeedbackEventPriority('goal_checked'),
    );
    expect(pickHighestPriorityFeedbackEvent([])).toBeNull();
  });

  it('normalizes 4-axis diamond chart with visible core even at level 1', () => {
    const data = buildDiamondChartData([
      makeAttr('forca', 'Força', 0, 1),
      makeAttr('inteligencia', 'Inteligência', 120, 2),
      makeAttr('energia', 'Energia', 60, 1),
      makeAttr('disciplina', 'Disciplina', 250, 3),
    ]);

    expect(data.axes).toHaveLength(4);
    expect(data.maxScaleLevel).toBeGreaterThanOrEqual(5);
    expect(data.axes.map((a) => a.slug)).toEqual([
      'forca',
      'inteligencia',
      'disciplina',
      'energia',
    ]);

    for (const axis of data.axes) {
      expect(axis.normalized).toBeGreaterThanOrEqual(0.16);
      expect(axis.normalized).toBeLessThanOrEqual(1);
    }

    const disc = data.axes.find((a) => a.slug === 'disciplina')!;
    const forca = data.axes.find((a) => a.slug === 'forca')!;
    expect(disc.normalized).toBeGreaterThan(forca.normalized);
    // Top axis points strictly upward (negative y), bottom strictly downward (positive y)
    expect(forca.y).toBeLessThan(0);
    expect(disc.y).toBeGreaterThan(0);
  });
});
