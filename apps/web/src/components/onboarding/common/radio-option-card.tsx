import { Button } from "@workspace/ui/components/button";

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
      className={`w-full p-3 text-left rounded-lg transition-all duration-200 flex items-center justify-between group hover:border-gray-400 animate-scale-in ${
        isSelected
          ? "border-gray-900 bg-gray-50"
          : "border-gray-200 hover:bg-gray-50"
      }`}
      aria-pressed={isSelected}
      role="radio"
    >
      <span className="text-sm text-gray-900">{option.label}</span>
      <div className="flex items-center gap-2">
        {option.keyHint && (
          <span className="text-xs text-gray-400 font-mono">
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
