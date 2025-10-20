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

export interface BlockManual {
  name: string;
  oneLiner: string; // 6-10 words
  description: string; // what it is and when to use it
  api: string; // fields/attrs description
  visual: string; // how it looks + variants
  example: string; // MDX usage example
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
  // Convert kebab-case to PascalCase for JSX usage (e.g., 'score-group' → 'ScoreGroup')
  const capitalize = (name: string) =>
    name
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');

  const components: Record<string, React.FunctionComponent<PropsWithChildren>> = {};
  Object.entries(registry).forEach(([name, _module]) => {
    const capitalizedName = capitalize(name);
    components[capitalizedName] = ({ children, ...props }) => renderBlock(name, props, children);
  });
  return components;
};
