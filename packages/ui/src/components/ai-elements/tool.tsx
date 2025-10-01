'use client';

import { cn } from '@aery/ui/lib/utils';
import { CheckCircle, Loader2, Settings, XCircle } from 'lucide-react';

export type ToolPart = {
  type: string;
  state:
    | 'input-streaming'
    | 'input-available'
    | 'output-available'
    | 'output-error';
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  toolCallId?: string;
  errorText?: string;
};

export type ToolProps = {
  toolPart: ToolPart;
  className?: string;
};

const Tool = ({ toolPart, className }: ToolProps) => {
  const {
    state,
    input: _input,
    output: _output,
    toolCallId: _toolCallId,
  } = toolPart;

  const getStateIcon = () => {
    switch (state) {
      case 'input-streaming':
      case 'input-available':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      // return <Settings className="h-4 w-4 text-orange-500" />;
      case 'output-available':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'output-error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Settings className="text-muted-foreground h-4 w-4" />;
    }
  };

  const getStateBadge = () => {
    const baseClasses = 'px-2 py-1 rounded-full text-xs font-medium';
    switch (state) {
      case 'input-streaming':
      case 'input-available':
        return (
          <span
            className={cn(
              baseClasses,
              'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
            )}
          >
            Processing
          </span>
        );
      // case 'input-available':
      //   return (
      //     <span
      //       className={cn(
      //         baseClasses,
      //         'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
      //       )}
      //     >
      //       Ready
      //     </span>
      //   );
      case 'output-available':
        return (
          <span
            className={cn(
              baseClasses,
              'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
            )}
          >
            Completed
          </span>
        );
      case 'output-error':
        return (
          <span
            className={cn(
              baseClasses,
              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            )}
          >
            Error
          </span>
        );
      default:
        return (
          <span
            className={cn(
              baseClasses,
              'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
            )}
          >
            Pending
          </span>
        );
    }
  };

  const _formatValue = (value: unknown): string => {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  };

  return (
    <div
      className={cn(
        'border-muted-foreground/10 overflow-hidden rounded-lg border',
        className
      )}
    >
      <div className="bg-background flex h-auto w-full items-center gap-2 px-4 py-2 font-normal">
        {getStateIcon()}
        <span className="text-muted-foreground text-sm font-medium">
          {toolPart.type}
        </span>
        {getStateBadge()}
      </div>
    </div>
  );
};

export { Tool };
