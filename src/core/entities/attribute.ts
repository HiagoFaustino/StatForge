export type AttributeKind = 'primary' | 'special';

export type DefaultAttributeSlug = 'forca' | 'inteligencia' | 'energia' | 'disciplina';

export interface Attribute {
  id: string;
  userId: string;
  slug: string;
  name: string;
  kind: AttributeKind;
  colorHex: string;
  icon: string;
  totalXp: number;
  level: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DefaultAttributeDefinition {
  slug: DefaultAttributeSlug;
  name: string;
  kind: AttributeKind;
  colorHex: string;
  icon: string;
  sortOrder: number;
}

export const DEFAULT_ATTRIBUTES: readonly DefaultAttributeDefinition[] = [
  {
    slug: 'forca',
    name: 'Força',
    kind: 'primary',
    colorHex: '#FF4D5A',
    icon: 'dumbbell',
    sortOrder: 1,
  },
  {
    slug: 'inteligencia',
    name: 'Inteligência',
    kind: 'primary',
    colorHex: '#22D3EE',
    icon: 'brain',
    sortOrder: 2,
  },
  {
    slug: 'energia',
    name: 'Energia',
    kind: 'primary',
    colorHex: '#22C55E',
    icon: 'zap',
    sortOrder: 3,
  },
  {
    slug: 'disciplina',
    name: 'Disciplina',
    kind: 'special',
    colorHex: '#FACC15',
    icon: 'shield',
    sortOrder: 4,
  },
] as const;
