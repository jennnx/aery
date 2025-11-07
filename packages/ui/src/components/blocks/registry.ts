import React, { type PropsWithChildren } from 'react';
import type { z } from 'zod';
import { BulletSummaryModule } from './bullet-summary';
import { CtaModule } from './cta';
import { FigureModule } from './figure';
import { HighlightModule } from './highlight';
import { KpiModule } from './kpi-card';
import { KpiGroupModule } from './kpi-group';
import { toPascalFromKebab } from './names';
import { ParagraphSummaryModule } from './paragraph-summary';
import { PreambleModule } from './preamble';
import { ProductPickModule } from './product-pick';
import { ResourceModule } from './resources';
import { ScoreModule } from './score';
import { ScoreGroupModule } from './score-group';

export interface BlockModule<Props extends z.AnyZodObject> {
  name: string;
  PropSchema: Props;
  // Accept the schema's input type at the component boundary so callers
  // can omit properties that have schema defaults applied at parse time.
  Component: React.ComponentType<React.PropsWithChildren<z.input<Props>>>;
  manual: BlockManual;
  acceptsChildren: boolean; // explicit signal for guide usage
}

export type PropType = 'string' | 'number' | 'boolean' | 'url' | 'enum' | 'array';

export interface PropSpec {
  type: PropType;
  required: boolean;
  description: string;
  /** For enum types: exact valid values (case-sensitive) */
  enumValues?: string[];
  /** Default value if optional */
  default?: string | number | boolean;
  /** For number types: valid range */
  range?: string;
  /** Additional constraints or notes */
  notes?: string;
}

export interface BlockManual {
  /** Block name in kebab-case (e.g., 'score-group') - single source of truth */
  name: string;
  /** Brief one-line description (6-10 words) */
  oneLiner: string;
  /** What it is and when to use it (2-3 sentences) */
  description: string;
  /** Structured prop specifications */
  props: Record<string, PropSpec>;
  /** Visual appearance description */
  visual: string;
  /** Complete MDX usage example */
  example: string;
  /** Whether this component accepts children */
  acceptsChildren: boolean;
}

export const registry = {
  [PreambleModule.name]: PreambleModule,
  [BulletSummaryModule.name]: BulletSummaryModule,
  [ParagraphSummaryModule.name]: ParagraphSummaryModule,
  [HighlightModule.name]: HighlightModule,
  [CtaModule.name]: CtaModule,
  [FigureModule.name]: FigureModule,
  [ProductPickModule.name]: ProductPickModule,
  [KpiGroupModule.name]: KpiGroupModule,
  [ResourceModule.name]: ResourceModule,
  [ScoreModule.name]: ScoreModule,
  [ScoreGroupModule.name]: ScoreGroupModule,
  [KpiModule.name]: KpiModule,
} as const;

export const getModuleOrNull = (name: string): (typeof registry)[keyof typeof registry] | null => {
  // biome-ignore lint/suspicious/noPrototypeBuiltins: Convex does not support Object.hasOwn; using fallback prototype method unfortunately
  if (!Object.prototype.hasOwnProperty.call(registry, name)) {
    return null;
  }

  // Help typescript out
  return registry[name as keyof typeof registry];
};

export const getAttributesForBlock = (name: string) => {
  const module = getModuleOrNull(name);
  if (!module) {
    return null;
  }

  return Object.keys(module.PropSchema.shape);
};

// Runtime-safe renderer that preserves strict typing without casts at call site.
// Each case parses props with the module's Zod schema before rendering.
export function renderBlock(
  name: string,
  rawProps: unknown,
  children: React.ReactNode
): React.ReactNode | null {
  switch (name) {
    case PreambleModule.name: {
      const props = PreambleModule.PropSchema.parse(rawProps);
      return React.createElement(PreambleModule.Component, props, children);
    }
    case BulletSummaryModule.name: {
      const props = BulletSummaryModule.PropSchema.parse(rawProps);
      return React.createElement(BulletSummaryModule.Component, props, children);
    }
    case ParagraphSummaryModule.name: {
      const props = ParagraphSummaryModule.PropSchema.parse(rawProps);
      return React.createElement(ParagraphSummaryModule.Component, props, children);
    }
    case HighlightModule.name: {
      const props = HighlightModule.PropSchema.parse(rawProps);
      return React.createElement(HighlightModule.Component, props, children);
    }
    case CtaModule.name: {
      const props = CtaModule.PropSchema.parse(rawProps);
      return React.createElement(CtaModule.Component, props, children);
    }
    case FigureModule.name: {
      const props = FigureModule.PropSchema.parse(rawProps);
      return React.createElement(FigureModule.Component, props, children);
    }
    case ProductPickModule.name: {
      const props = ProductPickModule.PropSchema.parse(rawProps);
      return React.createElement(ProductPickModule.Component, props, children);
    }
    case KpiGroupModule.name: {
      const props = KpiGroupModule.PropSchema.parse(rawProps);
      return React.createElement(KpiGroupModule.Component, props, children);
    }
    case ResourceModule.name: {
      const props = ResourceModule.PropSchema.parse(rawProps);
      return React.createElement(ResourceModule.Component, props, children);
    }
    case ScoreModule.name: {
      const props = ScoreModule.PropSchema.parse(rawProps);
      return React.createElement(ScoreModule.Component, props, children);
    }
    case ScoreGroupModule.name: {
      const props = ScoreGroupModule.PropSchema.parse(rawProps);
      return React.createElement(ScoreGroupModule.Component, props, children);
    }
    case KpiModule.name: {
      const props = KpiModule.PropSchema.parse(rawProps);
      return React.createElement(KpiModule.Component, props, children);
    }
    default:
      return null;
  }
}

export const getMDXComponents = (): Record<string, React.FunctionComponent<PropsWithChildren>> => {
  // Auto-generate componentName from name (kebab-case) using centralized mapping
  // This ensures PascalCase names for MDX/JSX while keeping kebab-case as single source of truth
  const components: Record<string, React.FunctionComponent<PropsWithChildren>> = {};
  Object.entries(registry).forEach(([name]) => {
    const componentName = toPascalFromKebab(name);
    components[componentName] = ({ children, ...props }) => renderBlock(name, props, children);
  });
  return components;
};
