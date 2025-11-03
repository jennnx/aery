import type { DropPosition } from './question-drag-utils';

type DropIndicatorProps = {
  position: DropPosition;
  isVisible: boolean;
};

export function DropIndicator({ position, isVisible }: DropIndicatorProps) {
  if (!isVisible || !position) {
    return null;
  }

  return (
    <div
      className={`absolute left-0 right-0 z-20 h-px bg-blue-300 ${
        position === 'above' ? '-top-1' : '-bottom-1'
      }`}
      style={{
        boxShadow: '0 0 2px rgba(147, 197, 253, 0.4)',
      }}
    />
  );
}
