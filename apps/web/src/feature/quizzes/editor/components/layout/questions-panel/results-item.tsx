import { motion } from '@aery/ui/lib/motion';
import { Award, GripVertical } from 'lucide-react';

type ResultsItemProps = {
  isCollapsed: boolean;
  isResults: boolean;
  onSelectResults: () => void;
};

export default function ResultsItem({
  isCollapsed,
  isResults,
  onSelectResults,
}: ResultsItemProps) {
  if (isCollapsed) {
    return (
      <motion.div
        className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
          isResults
            ? 'border-indigo-200 bg-indigo-50'
            : 'border-gray-200 bg-white hover:bg-gray-50'
        }`}
        role="button"
        tabIndex={0}
        title="Results"
        onClick={() => {
          if (!isResults) onSelectResults();
        }}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!isResults) onSelectResults();
          }
        }}
        layout
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
      >
        <Award className="h-4 w-4 text-indigo-500" />
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`group relative mb-2 flex items-center gap-2 rounded-lg border border-transparent bg-white p-3 transition-colors duration-200 ease-out hover:bg-gray-50`}
      role="button"
      tabIndex={0}
      onClick={() => {
        if (!isResults) onSelectResults();
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!isResults) onSelectResults();
        }
      }}
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
    >
      {isResults ? (
        <motion.div
          layoutId="question-selected-highlight"
          className="pointer-events-none absolute inset-0 z-0 rounded-lg border border-indigo-200 bg-indigo-50"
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
          <span className="text-xs font-medium text-gray-500">Results</span>
        </div>
        <p className="truncate text-sm text-gray-700">
          Craft the AI prompt that powers personalized results
        </p>
      </div>
      <Award className="relative z-10 h-4 w-4 text-indigo-500" />
    </motion.div>
  );
}
