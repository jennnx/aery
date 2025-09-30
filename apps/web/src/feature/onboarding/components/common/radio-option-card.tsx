import { Button } from '@aery/ui/components/button';

export type SimpleOption = {
  id: string;
  label: string;
  keyHint?: string;
};

type RadioOptionCardProps = {
  option: SimpleOption;
  selectedId?: string | null;
  onSelect: (id: string) => void;
};

export function RadioOptionCard({
  option,
  selectedId,
  onSelect,
}: RadioOptionCardProps) {
  const isSelected = selectedId === option.id;
  return (
    <Button
      key={option.id}
      onClick={() => onSelect(option.id)}
      variant="outline"
      size="lg"
      className={`group animate-scale-in flex w-full items-center justify-between rounded-lg p-3 text-left transition-all duration-200 hover:border-gray-400 ${
        isSelected
          ? 'border-gray-900 bg-gray-50'
          : 'border-gray-200 hover:bg-gray-50'
      }`}
      aria-checked={isSelected}
      role="radio"
    >
      <span className="text-sm text-gray-900">{option.label}</span>
      <div className="flex items-center gap-2">
        {option.keyHint && (
          <span className="font-mono text-xs text-gray-400">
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
