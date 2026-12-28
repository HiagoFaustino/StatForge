import type { Attribute } from '../entities/attribute';
import { calculateLevelProgress } from './xp';

export interface DiamondAxisPoint {
  id: string;
  slug: string;
  name: string;
  colorHex: string;
  level: number;
  totalXp: number;
  progressScore: number;
  normalized: number;
  angleRad: number;
  x: number;
  y: number;
}

export interface DiamondChartData {
  maxScaleLevel: number;
  axisCount: number;
  axes: DiamondAxisPoint[];
}

export function buildDiamondChartData(
  attributes: readonly Attribute[],
): DiamondChartData {
  const active = [...attributes]
    .filter((a) => a.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Order primary attributes first, then Disciplina (keeps classic diamond for 3 primaries + 1 special)
  const primaries = active.filter((a) => a.kind === 'primary');
  const specials = active.filter((a) => a.kind === 'special');

  let ordered: Attribute[];
  if (primaries.length === 3 && specials.length === 1) {
    // Classic 4-axis order: Força(top), Intel.(right), Disciplina(bottom), Energia(left)
    ordered = [primaries[0], primaries[1], specials[0], primaries[2]];
  } else {
    ordered = [...primaries, ...specials];
  }

  if (ordered.length === 0) {
    return { maxScaleLevel: 5, axisCount: 0, axes: [] };
  }

  const scores = ordered.map((attr) => {
    const totalXp = Math.max(0, attr.totalXp);
    const prog = calculateLevelProgress(totalXp);
    const progressScore = prog.level + prog.progressPercent / 100;
    return { attr, totalXp, level: prog.level, progressScore };
  });

  const highest = Math.max(...scores.map((s) => s.progressScore), 1);
  const maxScaleLevel = Math.max(5, Math.ceil(highest));
  const n = ordered.length;

  const axes: DiamondAxisPoint[] = scores.map(({ attr, totalXp, level, progressScore }, idx) => {
    const rawRatio = Math.min(1, progressScore / maxScaleLevel);
    const normalized = Math.max(0.16, Math.min(1, rawRatio));
    const angleRad = -Math.PI / 2 + (2 * Math.PI * idx) / n;
    return {
      id: attr.id,
      slug: attr.slug,
      name: attr.name,
      colorHex: attr.colorHex,
      level,
      totalXp,
      progressScore: Math.round(progressScore * 100) / 100,
      normalized: Math.round(normalized * 1000) / 1000,
      angleRad,
      x: Math.round(Math.cos(angleRad) * normalized * 1000) / 1000,
      y: Math.round(Math.sin(angleRad) * normalized * 1000) / 1000,
    };
  });

  return { maxScaleLevel, axisCount: n, axes };
}
