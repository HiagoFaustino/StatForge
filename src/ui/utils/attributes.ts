import {
  BookOpen,
  Brain,
  Compass,
  Dumbbell,
  Flame,
  Heart,
  Palette,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Attribute } from '../../core';

export interface AttributeTheme {
  color: string;
  textColor: string;
  softBg: string;
  borderColor: string;
  glow: string;
  shadowBar: string;
  icon: LucideIcon;
}

export const ATTRIBUTE_ICON_MAP: Record<string, LucideIcon> = {
  dumbbell: Dumbbell,
  brain: Brain,
  zap: Zap,
  shield: ShieldCheck,
  heart: Heart,
  wallet: Wallet,
  palette: Palette,
  book: BookOpen,
  target: Target,
  flame: Flame,
  compass: Compass,
  users: Users,
  sparkles: Sparkles,
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(34, 211, 238, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildThemeFromColorAndIcon(colorHex: string, iconName: string): AttributeTheme {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(colorHex) ? colorHex : '#22D3EE';
  return {
    color: safeHex,
    textColor: safeHex,
    softBg: hexToRgba(safeHex, 0.14),
    borderColor: hexToRgba(safeHex, 0.44),
    glow: `0 0 18px ${hexToRgba(safeHex, 0.25)}`,
    shadowBar: `0 0 10px ${hexToRgba(safeHex, 0.52)}`,
    icon: ATTRIBUTE_ICON_MAP[iconName] ?? Sparkles,
  };
}

export const ATTRIBUTE_THEMES: Record<string, AttributeTheme> = {
  forca: buildThemeFromColorAndIcon('#FF4D5A', 'dumbbell'),
  inteligencia: buildThemeFromColorAndIcon('#22D3EE', 'brain'),
  energia: buildThemeFromColorAndIcon('#22C55E', 'zap'),
  disciplina: {
    color: '#FACC15',
    textColor: '#FACC15',
    softBg: 'rgba(250, 204, 21, 0.12)',
    borderColor: 'rgba(168, 85, 247, 0.5)',
    glow: '0 0 22px rgba(250, 204, 21, 0.24)',
    shadowBar: '0 0 12px rgba(250, 204, 21, 0.55)',
    icon: ShieldCheck,
  },
};

export function getAttributeTheme(
  slugOrAttr: string | Pick<Attribute, 'slug' | 'colorHex' | 'icon'>,
): AttributeTheme {
  if (typeof slugOrAttr === 'string') {
    return ATTRIBUTE_THEMES[slugOrAttr] ?? buildThemeFromColorAndIcon('#22D3EE', 'sparkles');
  }
  if (slugOrAttr.slug === 'disciplina') {
    return ATTRIBUTE_THEMES.disciplina;
  }
  return buildThemeFromColorAndIcon(slugOrAttr.colorHex, slugOrAttr.icon);
}

export function getAttributeIconComponent(iconName: string): LucideIcon {
  return ATTRIBUTE_ICON_MAP[iconName] ?? Sparkles;
}
