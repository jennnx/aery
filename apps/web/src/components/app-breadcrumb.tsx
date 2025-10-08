import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@aery/ui/components/breadcrumb';
import { Button } from '@aery/ui/components/button';
import * as React from 'react';
import { Link, type UIMatch, useMatches } from 'react-router';
import { type BreadcrumbHandle, extractCrumbs } from '@/lib/breadcrumbs';

export default function AppBreadcrumb() {
  // Pull matches from the data router
  const matches = useMatches() as Array<UIMatch<unknown, BreadcrumbHandle>>;
  const crumbs = extractCrumbs(matches);
  const isEmpty = crumbs.length === 0;

  const renderLink = React.useCallback(
    (to: string, node: React.ReactNode) => (
      <BreadcrumbLink asChild>
        <Button variant="ghost" asChild>
          <Link to={to}>{node}</Link>
        </Button>
      </BreadcrumbLink>
    ),
    []
  );

  // Render a single crumb item (kept flat to avoid nested ternaries)
  function renderCrumbItem(
    crumb: { key: string; node: React.ReactNode; href?: string },
    index: number
  ) {
    const isFirst = index === 0;
    const isLast = index === crumbs.length - 1;
    const className = isFirst ? 'hidden md:block' : undefined;
    const defaultHref = matches[index]?.pathname ?? '#';
    const href = crumb.href ?? defaultHref;

    const content = isLast ? (
      <BreadcrumbPage>{crumb.node}</BreadcrumbPage>
    ) : (
      renderLink(href, crumb.node)
    );

    return (
      <React.Fragment key={crumb.key}>
        <BreadcrumbItem className={className}>{content}</BreadcrumbItem>
        {!isLast && (
          <BreadcrumbSeparator
            className={isFirst ? 'hidden md:block' : undefined}
          />
        )}
      </React.Fragment>
    );
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {isEmpty ? (
          <BreadcrumbItem>
            <BreadcrumbPage>Home</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          crumbs.map(renderCrumbItem)
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
