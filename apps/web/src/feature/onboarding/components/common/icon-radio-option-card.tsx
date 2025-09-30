import React from 'react';
import { Button } from '@aery/ui/components/button';
import type { LucideIcon } from 'lucide-react';

export type IconOption = {
  id: string;
  label: string;
  description?: string;
  keyHint?: string;
  icon: LucideIcon;
};

type IconRadioOptionCardProps = {
  option: IconOption;
  selectedId?: string | null;
  onSelect: (id: string) => void;
};

export function IconRadioOptionCard({
  option,
  selectedId,
  onSelect,
}: IconRadioOptionCardProps) {
  const isSelected = selectedId === option.id;
  const Icon = option.icon;

  return (
    <Button
      key={option.id}
      onClick={() => onSelect(option.id)}
      variant="outline"
      className={`group animate-scale-in flex h-auto w-full items-start justify-between rounded-lg p-3 text-left whitespace-normal transition-all duration-200 hover:border-gray-400 ${
        isSelected
          ? 'border-gray-900 bg-gray-50'
          : 'border-gray-200 hover:bg-gray-50'
      }`}
      aria-pressed={isSelected}
      role="radio"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 whitespace-normal">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
            isSelected
              ? 'border-gray-900 bg-white text-gray-900'
              : 'border-gray-300 text-gray-500 group-hover:border-gray-400'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </div>
        <div className="flex min-w-0 flex-col break-words">
          <span className="text-sm text-gray-900">{option.label}</span>
          {option.description && (
            <span className="mt-0.5 text-xs leading-snug text-gray-500">
              {option.description}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {option.keyHint && (
          <span className="font-mono text-[10px] text-gray-400">
            {option.keyHint}
          </span>
        )}
        <div
          className={`h-3 w-3 rounded-full border transition-all ${
            isSelected
              ? 'border-gray-900 bg-gray-900'
              : 'border-gray-300 group-hover:border-gray-400'
          }`}
        >
          {isSelected && (
            <div className="animate-badge-pop h-full w-full scale-50 rounded-full bg-white" />
          )}
        </div>
      </div>
    </Button>
  );
}
