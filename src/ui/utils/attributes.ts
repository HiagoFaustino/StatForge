import { Brain, Dumbbell, ShieldCheck, Sparkles, Zap, type LucideIcon } from 'lucide-react';

export interface AttributeTheme {
  color: string;
  textColor: string;
  softBg: string;
  borderColor: string;
  glow: string;
  shadowBar: string;
  icon: LucideIcon;
}

const DEFAULT_THEME: AttributeTheme = {
  color: '#22D3EE',
  textColor: '#22D3EE',
  softBg: 'rgba(34, 211, 238, 0.12)',
  borderColor: 'rgba(34, 211, 238, 0.42)',
  glow: '0 0 18px rgba(34, 211, 238, 0.25)',
  shadowBar: '0 0 10px rgba(34, 211, 238, 0.5)',
  icon: Sparkles,
};

export const ATTRIBUTE_THEMES: Record<string, AttributeTheme> = {
  forca: {
    color: '#FF4D5A',
    textColor: '#FF4D5A',
    softBg: 'rgba(255, 77, 90, 0.12)',
    borderColor: 'rgba(255, 77, 90, 0.44)',
    glow: '0 0 18px rgba(255, 77, 90, 0.25)',
    shadowBar: '0 0 10px rgba(255, 77, 90, 0.55)',
    icon: Dumbbell,
  },
  inteligencia: {
    color: '#22D3EE',
    textColor: '#22D3EE',
    softBg: 'rgba(34, 211, 238, 0.12)',
    borderColor: 'rgba(34, 211, 238, 0.44)',
    glow: '0 0 18px rgba(34, 211, 238, 0.25)',
    shadowBar: '0 0 10px rgba(34, 211, 238, 0.55)',
    icon: Brain,
  },
  energia: {
    color: '#22C55E',
    textColor: '#22C55E',
    softBg: 'rgba(34, 197, 94, 0.12)',
    borderColor: 'rgba(34, 197, 94, 0.44)',
    glow: '0 0 18px rgba(34, 197, 94, 0.25)',
    shadowBar: '0 0 10px rgba(34, 197, 94, 0.55)',
    icon: Zap,
  },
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

export function getAttributeTheme(slug: string): AttributeTheme {
  return ATTRIBUTE_THEMES[slug] ?? DEFAULT_THEME;
}
