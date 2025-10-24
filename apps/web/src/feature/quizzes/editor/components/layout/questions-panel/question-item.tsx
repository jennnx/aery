import type { QuestionDraft } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { motion } from '@aery/ui/lib/motion';
import { GripVertical, Trash2 } from 'lucide-react';
import {
  coerceToUIValue,
  getUIOptionByValue,
} from '@/feature/quizzes/editor/lib/ui-question-type-options';

type QuestionItemProps = {
  isCollapsed: boolean;
  isBuild: boolean;
  isDesign: boolean;
  selected: boolean;
  question: QuestionDraft;
  questionNumber: number;
  onSelectQuestion: () => void;
  onJumpToBuildQuestion: () => void;
  onDeleteQuestion: () => void;
};

export default function QuestionItem({
  isCollapsed,
  isBuild,
  isDesign,
  selected,
  question,
  questionNumber,
  onSelectQuestion,
  onJumpToBuildQuestion,
  onDeleteQuestion,
}: QuestionItemProps) {
  // Stay on current tab if in build or design mode
  const shouldStayOnCurrentTab = isBuild || isDesign;

  if (isCollapsed) {
    return (
      <motion.div
        className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
          selected ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'
        } ${shouldStayOnCurrentTab ? 'cursor-pointer' : 'cursor-default'}`}
        role={shouldStayOnCurrentTab ? 'button' : undefined}
        tabIndex={shouldStayOnCurrentTab ? 0 : -1}
        aria-current={selected ? 'true' : undefined}
        title={question.prompt?.trim() || 'Untitled question'}
        onClick={() => {
          if (shouldStayOnCurrentTab) {
            onSelectQuestion();
          } else {
            onJumpToBuildQuestion();
          }
        }}
        onKeyDown={e => {
          if (!shouldStayOnCurrentTab) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectQuestion();
          }
        }}
        layout={true}
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
      >
        <span className="text-xs font-medium text-gray-700">{questionNumber}</span>
      </motion.div>
    );
  }

  const opt = getUIOptionByValue(coerceToUIValue(question.type));
  const Icon = opt.icon;

  return (
    <motion.div
      className={`group relative mb-2 flex items-center gap-2 rounded-lg border border-transparent bg-white p-3 transition-colors duration-200 ease-out hover:bg-gray-50 ${
        shouldStayOnCurrentTab ? 'cursor-pointer' : 'cursor-default'
      }`}
      role={shouldStayOnCurrentTab ? 'button' : undefined}
      tabIndex={shouldStayOnCurrentTab ? 0 : -1}
      aria-current={selected ? 'true' : undefined}
      onClick={() => {
        if (shouldStayOnCurrentTab) {
          onSelectQuestion();
        } else {
          onJumpToBuildQuestion();
        }
      }}
      onKeyDown={e => {
        if (!shouldStayOnCurrentTab) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectQuestion();
        }
      }}
      layout={true}
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
    >
      {selected ? (
        <motion.div
          layoutId="question-selected-highlight"
          className="pointer-events-none absolute inset-0 z-0 rounded-lg border border-blue-200 bg-blue-50"
          transition={{
            type: 'spring',
            stiffness: 500,
            damping: 40,
            mass: 0.6,
          }}
        />
      ) : null}
      <GripVertical className="relative z-10 h-4 w-4 text-gray-400" />
      <div className="relative z-10 min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Q{questionNumber}</span>
          {!question.required && (
            <Badge variant="outline" className="text-xs">
              Optional
            </Badge>
          )}
        </div>
        <p className="truncate text-sm">
          {question.prompt?.trim() ? question.prompt : 'Untitled question'}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded border border-gray-200 bg-white text-gray-500">
            <Icon className="h-3 w-3" />
          </div>
          <span className="text-xs text-gray-600">{opt.label}</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="relative z-10 cursor-pointer h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100 group/delete"
        onClick={e => {
          e.stopPropagation();
          onDeleteQuestion();
        }}
        aria-label="Delete question"
        title="Delete question"
      >
        <Trash2 className="h-4 w-4 text-gray-500  group-hover/delete:text-red-500" />
      </Button>
    </motion.div>
  );
}
