import type { Id } from '@aery/backend/_generated/dataModel';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@aery/ui/components/item.tsx';
import { cn } from '@aery/ui/lib/utils';
import type { ComponentType, ReactNode } from 'react';
import { PageMagicEditButton } from './page-magic-edit.tsx';

type IconComponent = ComponentType<{ className?: string }>;

interface SectionHeaderProps {
  icon: IconComponent;
  pillLabel: string;
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  wrapTitleInHeading?: boolean;
  titleClassName?: string;
  cta?: {
    label: string;
    tooltip: string;
    businessProfileId: Id<'businessProfiles'>;
    quizId: Id<'quizzes'>;
    questionId: string;
    questionTitle: string;
  };
}

export function SectionHeader({
  icon: Icon,
  pillLabel,
  title,
  subtitle,
  className,
  wrapTitleInHeading = true,
  titleClassName,
  cta,
}: SectionHeaderProps) {
  return (
    <header className={cn('space-y-2', className)}>
      <div className="inline-flex mb-2 max-w-fit items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
        <Icon className="h-3 w-3" /> {pillLabel}
      </div>
      <Item variant="muted">
        <ItemContent>
          {wrapTitleInHeading ? (
            <ItemTitle className={cn('text-xl font-semibold text-slate-900', titleClassName)}>
              {title}
            </ItemTitle>
          ) : (
            <ItemTitle className={cn('text-xl font-semibold text-slate-900', titleClassName)}>
              {title}
            </ItemTitle>
          )}
          {subtitle && <ItemDescription className="text-slate-600">{subtitle}</ItemDescription>}
        </ItemContent>
        {cta && (
          <ItemActions className="flex-shrink-0">
            <PageMagicEditButton
              label={cta.label}
              tooltip={cta.tooltip}
              businessProfileId={cta.businessProfileId}
              quizId={cta.quizId}
              questionId={cta.questionId}
              questionTitle={cta.questionTitle}
            />
          </ItemActions>
        )}
      </Item>
    </header>
  );
}
