import * as React from 'react';
import { Link, useMatches, type UIMatch } from 'react-router';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@aery/ui/components/breadcrumb';
import { extractCrumbs, type BreadcrumbHandle } from '@/lib/breadcrumbs';

export default function AppBreadcrumb() {
  // Pull matches from the data router
  const matches = useMatches() as Array<UIMatch<unknown, BreadcrumbHandle>>;
  const crumbs = extractCrumbs(matches);
  const isEmpty = crumbs.length === 0;

  // Render a single crumb item (kept flat to avoid nested ternaries)
  function renderCrumbItem(
    crumb: { key: string; node: React.ReactNode; href?: string },
    index: number
  ) {
    const isFirst = index === 0;
    const isLast = index === crumbs.length - 1;
    const className = isFirst ? 'hidden md:block' : undefined;

    let content: React.ReactNode;
    if (isLast) {
      content = <BreadcrumbPage>{crumb.node}</BreadcrumbPage>;
    } else if (crumb.href) {
      content = (
        <BreadcrumbLink asChild>
          <Link to={crumb.href}>{crumb.node}</Link>
        </BreadcrumbLink>
      );
    } else {
      const to = matches[index]?.pathname ?? '#';
      content = (
        <BreadcrumbLink asChild>
          <Link to={to}>{crumb.node}</Link>
        </BreadcrumbLink>
      );
    }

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
