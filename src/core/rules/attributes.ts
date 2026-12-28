export const MIN_PRIMARY_ATTRIBUTES = 1;
export const MAX_PRIMARY_ATTRIBUTES = 7;

export const ALLOWED_ATTRIBUTE_COLORS: readonly string[] = [
  '#FF4D5A',
  '#22D3EE',
  '#22C55E',
  '#F97316',
  '#EC4899',
  '#818CF8',
  '#14B8A6',
  '#FACC15',
] as const;

export const ALLOWED_ATTRIBUTE_ICONS: readonly string[] = [
  'dumbbell',
  'brain',
  'zap',
  'heart',
  'wallet',
  'palette',
  'book',
  'target',
  'flame',
  'compass',
  'users',
  'sparkles',
] as const;

export function generateUniqueAttributeSlug(
  name: string,
  existingSlugs: readonly string[],
): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);

  const safeBase = base.length >= 2 ? base : 'atributo';
  const taken = new Set(existingSlugs.map((s) => s.toLowerCase()));

  if (!taken.has(safeBase)) return safeBase;
  let counter = 2;
  while (taken.has(`${safeBase}-${counter}`)) {
    counter += 1;
  }
  return `${safeBase}-${counter}`;
}
