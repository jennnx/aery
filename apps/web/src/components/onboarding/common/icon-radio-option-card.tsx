import React from "react";
import { Button } from "@workspace/ui/components/button";
import type { LucideIcon } from "lucide-react";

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
      className={`w-full h-auto p-3 text-left rounded-lg transition-all duration-200 flex items-start justify-between group hover:border-gray-400 whitespace-normal animate-scale-in ${
        isSelected
          ? "border-gray-900 bg-gray-50"
          : "border-gray-200 hover:bg-gray-50"
      }`}
      aria-pressed={isSelected}
      role="radio"
    >
      <div className="flex items-start gap-3 flex-1 min-w-0 whitespace-normal">
        <div
          className={`h-8 w-8 rounded-md border flex items-center justify-center transition-colors ${
            isSelected
              ? "border-gray-900 text-gray-900 bg-white"
              : "border-gray-300 text-gray-500 group-hover:border-gray-400"
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </div>
        <div className="flex flex-col min-w-0 break-words">
          <span className="text-sm text-gray-900">{option.label}</span>
          {option.description && (
            <span className="text-xs text-gray-500 leading-snug mt-0.5">
              {option.description}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {option.keyHint && (
          <span className="text-[10px] text-gray-400 font-mono">
            {option.keyHint}
          </span>
        )}
        <div
          className={`w-3 h-3 rounded-full border transition-all ${
            isSelected
              ? "border-gray-900 bg-gray-900"
              : "border-gray-300 group-hover:border-gray-400"
          }`}
        >
          {isSelected && (
            <div className="w-full h-full rounded-full bg-white scale-50 animate-badge-pop" />
          )}
        </div>
      </div>
    </Button>
  );
}
