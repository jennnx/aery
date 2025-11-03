import { useEffect, useRef, useState } from 'react';
import type { DropTargetMonitor } from 'react-dnd';
import { useDrag, useDrop } from 'react-dnd';
import {
  calculateDropIndex,
  calculateDropPosition,
  type DropPosition,
} from './question-drag-utils';

type DragItem = {
  id: string;
  index: number;
};

type UseQuestionDragDropOptions = {
  itemType: string;
  questionId: string;
  questionIndex: number;
  moveQuestion: (dragIndex: number, hoverIndex: number) => void;
};

type UseQuestionDragDropReturn = {
  ref: React.RefObject<HTMLDivElement | null>;
  isDragging: boolean;
  isOver: boolean;
  dropPosition: DropPosition;
};

export function useQuestionDragDrop({
  itemType,
  questionId,
  questionIndex,
  moveQuestion,
}: UseQuestionDragDropOptions): UseQuestionDragDropReturn {
  const ref = useRef<HTMLDivElement>(null);
  const [dropPosition, setDropPosition] = useState<DropPosition>(null);

  const [{ isDragging }, drag] = useDrag({
    type: itemType,
    item: { id: questionId, index: questionIndex },
    collect: monitor => ({
      isDragging: monitor.isDragging(),
    }),
    end: () => {
      // Ensure any transforms are cleared after drag ends
      // The element should snap to its natural position in the reordered DOM
      if (ref.current) {
        ref.current.style.transform = '';
      }
      setDropPosition(null);
    },
  });

  const [{ isOver }, drop] = useDrop({
    accept: itemType,
    collect: monitor => ({
      isOver: monitor.isOver(),
    }),
    hover: (draggedItem: DragItem, monitor: DropTargetMonitor) => {
      if (!ref.current) {
        return;
      }

      const dragIndex = draggedItem.index;
      const hoverIndex = questionIndex;

      // Don't show indicator if hovering over the same item
      if (dragIndex === hoverIndex) {
        setDropPosition(null);
        return;
      }

      // Only show indicator if we're actually over this item
      if (!monitor.isOver()) {
        setDropPosition(null);
        return;
      }

      const position = calculateDropPosition(ref.current, monitor);
      setDropPosition(position);
    },
    drop: (draggedItem: DragItem) => {
      // Only commit the reorder when actually dropped
      const dragIndex = draggedItem.index;
      const dropIndex = calculateDropIndex(dragIndex, questionIndex, dropPosition);

      // Don't replace items with themselves
      if (dragIndex !== dropIndex) {
        moveQuestion(dragIndex, dropIndex);
      }
      setDropPosition(null);
    },
  });

  // Combine drag and drop refs
  drag(drop(ref));

  // Clear drop position when no longer hovering over this item
  useEffect(() => {
    if (!isOver) {
      setDropPosition(null);
    }
  }, [isOver]);

  return {
    ref,
    isDragging,
    isOver,
    dropPosition,
  };
}
