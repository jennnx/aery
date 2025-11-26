import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@aery/ui/components/breadcrumb';
import * as React from 'react';
import { Link, type UIMatch, useMatches } from 'react-router';
import { type BreadcrumbHandle, extractCrumbs } from '@/lib/breadcrumbs';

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
    const className = isFirst ? 'hidden md:flex' : undefined;
    const defaultHref = matches[index]?.pathname ?? '#';
    const href = crumb.href ?? defaultHref;

    const content = isLast ? (
      <BreadcrumbPage className="font-medium text-foreground">{crumb.node}</BreadcrumbPage>
    ) : (
      <BreadcrumbLink asChild={true}>
        <Link
          to={href}
          className="rounded-md px-1.5 py-0.5 text-muted-foreground/70 transition-colors duration-150 hover:text-foreground"
        >
          {crumb.node}
        </Link>
      </BreadcrumbLink>
    );

    return (
      <React.Fragment key={crumb.key}>
        <BreadcrumbItem className={className}>{content}</BreadcrumbItem>
        {!isLast && (
          <BreadcrumbSeparator
            className={`text-muted-foreground/40 ${isFirst ? 'hidden md:flex' : ''}`}
          />
        )}
      </React.Fragment>
    );
  }

  return (
    <Breadcrumb>
      <BreadcrumbList className="gap-1 sm:gap-1.5">
        {isEmpty ? (
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium text-foreground">Home</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          crumbs.map(renderCrumbItem)
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
