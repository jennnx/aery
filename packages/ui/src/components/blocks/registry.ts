import React, { type PropsWithChildren } from 'react';
import type { z } from 'zod';
import { ColumnsModule } from './columns';
import { CtaModule } from './cta';
import { DetailsModule } from './details';
import { FigureModule } from './figure';
import { HighlightModule } from './highlight';
import { KpiModule } from './kpi-card';
import { MetricsModule } from './metrics';
import { PreambleModule } from './preamble';
import { ProductPickModule } from './product-pick';
import { ProsConsModule } from './proscons';
import { ResourceModule } from './resources';
import { ScoreModule } from './score';
import { ScoreGroupModule } from './score-group';
import { SnapshotModule } from './snapshot';

export interface BlockModule<Props extends z.AnyZodObject> {
  name: string;
  PropSchema: Props;
  // Accept the schema's input type at the component boundary so callers
  // can omit properties that have schema defaults applied at parse time.
  Component: React.ComponentType<React.PropsWithChildren<z.input<Props>>>;
  manual: BlockManual;
  acceptsChildren: boolean; // explicit signal for guide usage
}

export type PropType = 'string' | 'number' | 'boolean' | 'url' | 'enum';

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
  /** Block name in kebab-case (e.g., 'score-group') */
  name: string;
  /** Component name in PascalCase for MDX usage (e.g., 'ScoreGroup') */
  componentName: string;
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
  [SnapshotModule.name]: SnapshotModule,
  [HighlightModule.name]: HighlightModule,
  [CtaModule.name]: CtaModule,
  [FigureModule.name]: FigureModule,
  [ProsConsModule.name]: ProsConsModule,
  [ProductPickModule.name]: ProductPickModule,
  [MetricsModule.name]: MetricsModule,
  [ResourceModule.name]: ResourceModule,
  [ScoreModule.name]: ScoreModule,
  [ScoreGroupModule.name]: ScoreGroupModule,
  [ColumnsModule.name]: ColumnsModule,
  [DetailsModule.name]: DetailsModule,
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
    case SnapshotModule.name: {
      const props = SnapshotModule.PropSchema.parse(rawProps);
      return React.createElement(SnapshotModule.Component, props, children);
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
    case ProsConsModule.name: {
      const props = ProsConsModule.PropSchema.parse(rawProps);
      return React.createElement(ProsConsModule.Component, props, children);
    }
    case ProductPickModule.name: {
      const props = ProductPickModule.PropSchema.parse(rawProps);
      return React.createElement(ProductPickModule.Component, props, children);
    }
    case MetricsModule.name: {
      const props = MetricsModule.PropSchema.parse(rawProps);
      return React.createElement(MetricsModule.Component, props, children);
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
    case ColumnsModule.name: {
      const props = ColumnsModule.PropSchema.parse(rawProps);
      return React.createElement(ColumnsModule.Component, props, children);
    }
    case DetailsModule.name: {
      const props = DetailsModule.PropSchema.parse(rawProps);
      return React.createElement(DetailsModule.Component, props, children);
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
  // Use componentName from manual for accurate JSX component names
  // This ensures the names match what the LLM is instructed to use
  const components: Record<string, React.FunctionComponent<PropsWithChildren>> = {};
  Object.entries(registry).forEach(([name, module]) => {
    const componentName = module.manual.componentName;
    components[componentName] = ({ children, ...props }) => renderBlock(name, props, children);
  });
  return components;
};
