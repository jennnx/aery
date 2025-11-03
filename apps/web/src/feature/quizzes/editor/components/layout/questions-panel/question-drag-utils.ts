import type { DropTargetMonitor } from 'react-dnd';

export type DropPosition = 'above' | 'below' | null;

/**
 * Calculates the drop position (above or below) based on mouse position
 * relative to the item's bounding rectangle.
 */
export function calculateDropPosition(
  element: HTMLElement,
  monitor: DropTargetMonitor
): DropPosition {
  const hoverBoundingRect = element.getBoundingClientRect();
  const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
  const clientOffset = monitor.getClientOffset();

  if (!clientOffset) {
    return null;
  }

  const hoverClientY = clientOffset.y - hoverBoundingRect.top;

  return hoverClientY < hoverMiddleY ? 'above' : 'below';
}

/**
 * Calculates the final drop index accounting for array reordering logic.
 * The reorderQuestions function removes the item first, then inserts,
 * so we need to adjust indices when dragging forward.
 */
export function calculateDropIndex(
  dragIndex: number,
  hoverIndex: number,
  dropPosition: DropPosition
): number {
  let dropIndex = hoverIndex;

  // Calculate target position based on drop indicator
  if (dropPosition === 'above') {
    // Dropping above this item - item will be inserted at this position
    dropIndex = hoverIndex;
  } else if (dropPosition === 'below') {
    // Dropping below this item - item will be inserted after this position
    dropIndex = hoverIndex + 1;
  }

  // reorderQuestions removes the item first, then inserts
  // So if dragging forward (dragIndex < dropIndex), indices shift down by 1
  // If dragging backward (dragIndex > dropIndex), no adjustment needed
  if (dragIndex < dropIndex) {
    dropIndex -= 1;
  }

  return dropIndex;
}
