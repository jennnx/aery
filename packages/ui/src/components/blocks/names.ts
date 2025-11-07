import type { registry } from './registry';

export type KebabBlockName = keyof typeof registry;

type KebabMap = { [K in KebabBlockName]: string };

// Centralized, strongly-typed mapping from kebab-case to the rendered PascalCase tag
export const kebabToPascal: KebabMap = {
  preamble: 'Preamble',
  'bullet-summary': 'BulletSummary',
  'paragraph-summary': 'ParagraphSummary',
  highlight: 'Highlight',
  cta: 'Cta',
  figure: 'Figure',
  'product-pick': 'ProductPick',
  'kpi-group': 'KpiGroup',
  resources: 'Resources',
  score: 'Score',
  'score-group': 'ScoreGroup',
  kpi: 'Kpi',
} satisfies KebabMap;

// Runtime lookup without type assertions
const kebabLookup: Record<string, string> = kebabToPascal;

export function toPascalFromKebab(name: string): string {
  const found = kebabLookup[name];
  if (found) return found;
  throw new Error(
    `Unknown component name "${name}". Expected one of: ${Object.keys(kebabLookup).join(', ')}`
  );
}

export type PascalBlockName = (typeof kebabToPascal)[KebabBlockName];
