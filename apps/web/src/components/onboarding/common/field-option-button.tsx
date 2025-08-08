import { Button } from "@workspace/ui/components/button";
import type { JSX } from "react";
type FieldOptionButtonProps = {
  icon: JSX.Element;
  label: string;
  selected: boolean;
  onClick?: () => void;
  rightBadge?: JSX.Element;
  leftBadge?: JSX.Element;
};

export default function FieldOptionButton({
  icon,
  label,
  selected,
  onClick,
  rightBadge,
  leftBadge,
}: FieldOptionButtonProps) {
  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        onClick={onClick}
        className="h-12 w-full flex flex-col gap-1 text-xs hover:bg-gray-50 animate-scale-in"
      >
        {icon}
        {label}
      </Button>
      {selected && rightBadge}
      {leftBadge}
    </div>
  );
}
