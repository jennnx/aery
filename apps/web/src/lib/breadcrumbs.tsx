import type * as React from 'react';
import type { UIMatch } from 'react-router';

// Breadcrumb contract
// -------------------
// Routes can export a `handle` object containing a `breadcrumb` field that is
// either: a string, a React node, or a function that receives the route match
// and returns a React node. Optional `crumbHref` or `crumbPath` can override
// the link destination for non-terminal crumbs.
export type BreadcrumbHandle = {
  breadcrumb?:
    | string
    | React.ReactNode
    | ((match: UIMatch<unknown, unknown>) => React.ReactNode);
  crumbHref?: string;
  crumbPath?: string;
};

// Render-ready crumb structure
export type Crumb = { key: string; node: React.ReactNode; href?: string };

type AnyMatch = UIMatch<unknown, BreadcrumbHandle> & {
  handle?: unknown;
  pathname: string;
  id?: string;
};

// Type guard for unknown `handle` objects. Keeps us safe without using `any`.
function isBreadcrumbHandle(value: unknown): value is BreadcrumbHandle {
  if (!value || typeof value !== 'object') return false;
  const h = value as Record<string, unknown>;
  const b = h.breadcrumb;
  return (
    typeof b === 'string' ||
    typeof b === 'function' ||
    (!!b && typeof b === 'object')
  );
}

// Convert router matches into displayable crumbs.
export function extractCrumbs(matches: Array<AnyMatch>): Array<Crumb> {
  const crumbs: Array<Crumb | null> = matches.map(m => {
    if (!isBreadcrumbHandle(m.handle)) return null;
    const handle = m.handle;
    const node =
      typeof handle.breadcrumb === 'function'
        ? handle.breadcrumb(m)
        : handle.breadcrumb;
    if (!node) return null;
    const href = handle.crumbHref || handle.crumbPath;
    return {
      key: m.id ?? String(m.pathname),
      node,
      href,
    };
  });
  return crumbs.filter(Boolean) as Array<Crumb>;
}
