'use client';

import { cn } from '@aery/ui/lib/utils';
import { type ComponentProps, memo } from 'react';
import rehypeSanitize from 'rehype-sanitize';
import { Streamdown } from 'streamdown';

type ResponseProps = ComponentProps<typeof Streamdown>;

export const Response = memo(
  ({ className, rehypePlugins, ...props }: ResponseProps) => {
    const plugins = Array.isArray(rehypePlugins)
      ? [rehypeSanitize, ...rehypePlugins]
      : [rehypeSanitize];

    return (
      <Streamdown
        className={cn('size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0', className)}
        rehypePlugins={plugins}
        {...props}
      />
    );
  },
  (prevProps, nextProps) => prevProps.children === nextProps.children
);

Response.displayName = 'Response';
